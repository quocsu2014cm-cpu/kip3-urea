import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { v4 as uuidv4 } from "uuid";

// Cột sheet GOALS:
// A:id | B:level | C:title | D:description | E:owner | F:target
// G:start_date | H:due_date | I:progress | J:status | K:note | L:parent_id | M:sort_order

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const sheets = getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "GOALS!A2:M",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[0] && r[9] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        level: r[1] || "Kíp 3",
        title: r[2] || "",
        description: r[3] || "",
        owner: r[4] || "",
        target: r[5] || "",
        start_date: r[6] || "",
        due_date: r[7] || "",
        progress: Number(r[8]) || 0,
        status: r[9] || "NOT_STARTED",
        note: r[10] || "",
        parent_id: r[11] || "",
        sort_order: r[12] || "",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/goals error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đọc dữ liệu mục tiêu" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const id = uuidv4();
    const progress = Number(body.progress) || 0;
    const status =
      progress >= 100
        ? "COMPLETED"
        : body.status || (progress > 0 ? "IN_PROGRESS" : "NOT_STARTED");

    const newRow = [
      id,
      body.level || "Kíp 3",
      body.title || "",
      body.description || "",
      body.owner || "",
      body.target || "",
      body.start_date || new Date().toISOString().slice(0, 10),
      body.due_date || "",
      String(progress),
      status,
      body.note || "",
      body.parent_id || "",
      body.sort_order !== undefined && body.sort_order !== ""
        ? String(body.sort_order)
        : "",
    ];

    const sheets = getSheetsClient();
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "GOALS!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/goals error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu mục tiêu" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (!body.id) {
      return NextResponse.json({ error: "Thiếu ID mục tiêu" }, { status: 400 });
    }

    const sheets = getSheetsClient();
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "GOALS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === body.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy mục tiêu" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;

    const progress = Number(body.progress) ?? 0;
    const status =
      body.status ||
      (progress >= 100
        ? "COMPLETED"
        : progress > 0
        ? "IN_PROGRESS"
        : "NOT_STARTED");

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `GOALS!I${sheetRow}:K${sheetRow}`,
      valueInputOption: "RAW",
      requestBody: {
        values: [[String(progress), status, body.note ?? ""]],
      },
    });

    if (body.sort_order !== undefined) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `GOALS!M${sheetRow}`,
        valueInputOption: "RAW",
        requestBody: {
          values: [[body.sort_order === "" ? "" : String(body.sort_order)]],
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/goals error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật tiến độ" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const role = (session as unknown as Record<string, unknown>)?.role as string;
  if (!session?.user || role !== "ADMIN") {
    return NextResponse.json({ error: "Chỉ Admin mới được xóa" }, { status: 403 });
  }

  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Thiếu ID" }, { status: 400 });
    }

    const sheets = getSheetsClient();
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "GOALS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy mục tiêu" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `GOALS!J${sheetRow}`,
      valueInputOption: "RAW",
      requestBody: { values: [["DELETED"]] },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/goals error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa mục tiêu" },
      { status: 500 }
    );
  }
}