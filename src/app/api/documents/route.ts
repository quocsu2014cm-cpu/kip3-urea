import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  category: z.string().min(1, "Vui lòng chọn nhóm tài liệu"),
  title: z.string().min(2, "Tên tài liệu tối thiểu 2 ký tự"),
  version: z.string().optional().default("v1.0"),
  drive_file_id: z.string().min(3, "Vui lòng nhập Link Google Drive hoặc URL tài liệu"),
  note: z.string().optional().default(""),
});

function extractDriveId(input: string): string {
  const trimmed = input.trim();
  const matchFile = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (matchFile?.[1]) return matchFile[1];
  const matchDoc = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (matchDoc?.[1]) return matchDoc[1];
  const matchOpen = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (matchOpen?.[1]) return matchOpen[1];
  return trimmed;
}

// Cột sheet DOCUMENTS:
// A:id | B:category | C:title | D:version | E:drive_file_id | F:mime_type
// G:size_bytes | H:folder_id | I:note | J:uploaded_by | K:updated_at | L:status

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
      range: "DOCUMENTS!A2:L",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[11] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        category: r[1] || "Tài liệu kỹ thuật",
        title: r[2] || "",
        version: r[3] || "v1.0",
        drive_file_id: r[4] || "",
        mime_type: r[5] || "",
        note: r[8] || "",
        uploaded_by: r[9] || "",
        updated_at: r[10] || "",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/documents error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đọc dữ liệu" },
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
    const isExternal = d.drive_file_id.startsWith("http") && !d.drive_file_id.includes("google.com");
    const cleanId = isExternal ? d.drive_file_id.trim() : extractDriveId(d.drive_file_id);

    const newRow = [
      id,
      d.category,
      d.title,
      d.version,
      cleanId,
      "application/pdf", // mime_type mặc định
      "", // size_bytes
      "", // folder_id
      d.note,
      session.user.name || session.user.email || "",
      now.slice(0, 10),
      "ACTIVE",
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "DOCUMENTS!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/documents error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu dữ liệu" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  const role = (session as unknown as Record<string, unknown>)?.role as string;
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;

  if (!session?.user || !accessToken || role !== "ADMIN") {
    return NextResponse.json({ error: "Chỉ Admin mới được xóa" }, { status: 403 });
  }

  try {
    const id = new URL(req.url).searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Thiếu ID tài liệu" }, { status: 400 });
    }

    const sheets = getSheetsClient(accessToken);
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "DOCUMENTS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy tài liệu" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `DOCUMENTS!L${sheetRow}`,
      valueInputOption: "RAW",
      requestBody: { values: [["DELETED"]] },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/documents error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}