import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";

export async function GET() {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const sheets = getSheetsClient(accessToken);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "LINKS!A2:G",
    });

    const rows = res.data.values || [];
    const items = rows
      .map((r) => ({
        id: r[0] || "",
        title: r[1] || "",
        url: r[2] || "",
        category: r[3] || "Khác",
        description: r[4] || "",
        created_by: r[5] || "",
        status: r[6] || "ACTIVE",
      }))
      .filter((it) => it.id && it.status !== "DELETED");

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/links error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tải danh sách link" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    let url = String(body.url || "").trim();
    const category = String(body.category || "Khác").trim();
    const description = String(body.description || "").trim();

    if (!title || !url) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ Tên và Đường link" },
        { status: 400 }
      );
    }

    if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }

    const id = `LNK-${Date.now()}`;
    const createdBy = session.user.name || session.user.email || "";

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "LINKS!A:G",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[id, title, url, category, description, createdBy, "ACTIVE"]],
      },
    });

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("POST /api/links error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu link" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Thiếu id" }, { status: 400 });
  }

  try {
    const sheets = getSheetsClient(accessToken);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "LINKS!A2:G",
    });

    const rows = res.data.values || [];
    const idx = rows.findIndex((r) => r[0] === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Không tìm thấy link" }, { status: 404 });
    }

    const rowNumber = idx + 2;
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `LINKS!G${rowNumber}`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [["DELETED"]] },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/links error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa link" },
      { status: 500 }
    );
  }
}