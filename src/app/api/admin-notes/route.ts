import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  title: z.string().min(2, "Tiêu đề tối thiểu 2 ký tự"),
  category: z.string().optional().default("Điều hành"),
  content: z.string().min(1, "Vui lòng nhập nội dung ghi chú"),
  is_pinned: z.boolean().optional().default(false),
});

const updateSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  category: z.string().optional(),
  content: z.string().optional(),
  is_pinned: z.boolean().optional(),
});

// Cột sheet ADMIN_NOTES:
// A:id | B:title | C:category | D:content | E:is_pinned | F:status | G:created_at | H:updated_at

async function requireAdmin() {
  const session = await auth();
  const role = (session as unknown as Record<string, unknown>)?.role as string;
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return { error: "Chưa đăng nhập", status: 401 as const };
  }
  if (role !== "ADMIN") {
    return { error: "Chỉ Admin mới được truy cập ghi chú nội bộ", status: 403 as const };
  }
  return { session, accessToken };
}

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const sheets = getSheetsClient(guard.accessToken);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "ADMIN_NOTES!A2:H",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[5] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        title: r[1] || "",
        category: r[2] || "Điều hành",
        content: r[3] || "",
        is_pinned: r[4] === "TRUE",
        status: r[5] || "ACTIVE",
        created_at: r[6] || "",
        updated_at: r[7] || "",
      }))
      // Ghi chú ghim luôn nổi lên đầu, sau đó mới nhất lên trước
      .sort((a, b) => {
        if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
        return a.updated_at < b.updated_at ? 1 : -1;
      });

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/admin-notes error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đọc dữ liệu" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const id = uuidv4();
    const d = parsed.data;

    const newRow = [
      id,
      d.title,
      d.category,
      d.content,
      d.is_pinned ? "TRUE" : "FALSE",
      "ACTIVE",
      now.slice(0, 10),
      now,
    ];

    const sheets = getSheetsClient(guard.accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "ADMIN_NOTES!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/admin-notes error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu dữ liệu" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const { id, title, category, content, is_pinned } = parsed.data;
    const sheets = getSheetsClient(guard.accessToken);

    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "ADMIN_NOTES!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy ghi chú" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    const data: { range: string; values: string[][] }[] = [
      { range: `ADMIN_NOTES!H${sheetRow}`, values: [[now]] },
    ];
    if (title !== undefined) data.push({ range: `ADMIN_NOTES!B${sheetRow}`, values: [[title]] });
    if (category !== undefined) data.push({ range: `ADMIN_NOTES!C${sheetRow}`, values: [[category]] });
    if (content !== undefined) data.push({ range: `ADMIN_NOTES!D${sheetRow}`, values: [[content]] });
    if (is_pinned !== undefined) {
      data.push({ range: `ADMIN_NOTES!E${sheetRow}`, values: [[is_pinned ? "TRUE" : "FALSE"]] });
    }

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: { valueInputOption: "RAW", data },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/admin-notes error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const guard = await requireAdmin();
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Thiếu ID ghi chú" }, { status: 400 });
    }

    const sheets = getSheetsClient(guard.accessToken);
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "ADMIN_NOTES!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy ghi chú" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `ADMIN_NOTES!F${sheetRow}`, values: [["DELETED"]] },
          { range: `ADMIN_NOTES!H${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin-notes error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}