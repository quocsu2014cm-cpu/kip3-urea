import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { v4 as uuidv4 } from "uuid";

// Cột sheet BACKLOG:
// A:id | B:code | C:title | D:category | E:priority
// F:owner | G:reported_date | H:due_date | I:status | J:note | K:maintenance_type

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const sheets = getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "BACKLOG!A2:K",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[0] && r[8] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        code: r[1] || "",
        title: r[2] || "",
        category: r[3] || "Thiết bị",
        priority: r[4] || "Trung bình",
        owner: r[5] || "",
        reported_date: r[6] || "",
        due_date: r[7] || "",
        status: r[8] || "OPEN",
        note: r[9] || "",
        maintenance_type: r[10] || "",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/backlog error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đọc dữ liệu tồn đọng" },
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
    const newRow = [
      id,
      body.code || "",
      body.title || "",
      body.category || "Thiết bị",
      body.priority || "Trung bình",
      body.owner || "",
      body.reported_date || new Date().toISOString().slice(0, 10),
      body.due_date || "",
      body.status || "OPEN",
      body.note || "",
      body.maintenance_type || "Online",
    ];

    const sheets = getSheetsClient();
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "BACKLOG!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/backlog error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu tồn đọng" },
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
      return NextResponse.json({ error: "Thiếu ID tồn đọng" }, { status: 400 });
    }

    const sheets = getSheetsClient();
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "BACKLOG!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === body.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy tồn đọng" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;

    const data: Array<{ range: string; values: string[][] }> = [
      { range: `BACKLOG!I${sheetRow}:J${sheetRow}`, values: [[body.status || "OPEN", body.note ?? ""]] },
    ];
    if (body.maintenance_type !== undefined) {
      data.push({
        range: `BACKLOG!K${sheetRow}`,
        values: [[body.maintenance_type]],
      });
    }

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/backlog error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật tồn đọng" },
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
      range: "BACKLOG!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy tồn đọng" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `BACKLOG!I${sheetRow}`,
      valueInputOption: "RAW",
      requestBody: { values: [["DELETED"]] },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/backlog error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa tồn đọng" },
      { status: 500 }
    );
  }
}