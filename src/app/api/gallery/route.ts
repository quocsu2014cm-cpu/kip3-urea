import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  album: z.string().min(1, "Vui lòng chọn album"),
  title: z.string().min(2, "Tiêu đề tối thiểu 2 ký tự"),
  drive_file_id: z.string().min(3, "Vui lòng nhập Link Google Drive hoặc ID ảnh"),
  taken_date: z.string().min(1, "Vui lòng chọn ngày chụp"),
  mime_type: z.string().optional().default("image/jpeg"),
});

// Tự động trích xuất File ID nếu người dùng dán nguyên link Google Drive
function extractDriveId(input: string): string {
  const trimmed = input.trim();
  const matchFile = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (matchFile?.[1]) return matchFile[1];
  const matchOpen = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (matchOpen?.[1]) return matchOpen[1];
  return trimmed;
}

// Cột sheet PHOTOS:
// A:id | B:album | C:title | D:drive_file_id | E:mime_type
// F:size_bytes | G:folder_id | H:uploaded_by | I:taken_date | J:status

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
      range: "PHOTOS!A2:J",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[9] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        album: r[1] || "Hoạt động Kíp 3",
        title: r[2] || "",
        drive_file_id: r[3] || "",
        mime_type: r[4] || "image/jpeg",
        size_bytes: r[5] || "",
        folder_id: r[6] || "",
        uploaded_by: r[7] || "",
        taken_date: r[8] || "",
        status: r[9] || "ACTIVE",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/gallery error:", err);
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

    const id = uuidv4();
    const d = parsed.data;
    const cleanId = d.drive_file_id.startsWith("http") && !d.drive_file_id.includes("drive.google.com")
      ? d.drive_file_id.trim()
      : extractDriveId(d.drive_file_id);

    const newRow = [
      id,
      d.album,
      d.title,
      cleanId,
      d.mime_type,
      "", // size_bytes
      "", // folder_id
      session.user.name || session.user.email || "",
      d.taken_date,
      "ACTIVE",
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "PHOTOS!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/gallery error:", err);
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
      return NextResponse.json({ error: "Thiếu ID hình ảnh" }, { status: 400 });
    }

    const sheets = getSheetsClient(accessToken);
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "PHOTOS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy hình ảnh" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `PHOTOS!J${sheetRow}`,
      valueInputOption: "RAW",
      requestBody: { values: [["DELETED"]] },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/gallery error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}