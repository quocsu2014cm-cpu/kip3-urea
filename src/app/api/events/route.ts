import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  title: z.string().min(2, "Tên sự kiện tối thiểu 2 ký tự"),
  event_type: z.string().min(1, "Vui lòng chọn loại sự kiện"),
  event_date: z.string().min(1, "Vui lòng chọn ngày diễn ra"),
  start_time: z.string().optional().default("07:00"),
  end_time: z.string().optional().default("08:00"),
  location: z.string().optional().default(""),
  description: z.string().optional().default(""),
  organizer: z.string().optional().default("Kíp 3 – Urea"),
});

// Cột sheet EVENTS:
// A:id | B:title | C:event_type | D:event_date | E:start_time | F:end_time
// G:location | H:description | I:organizer | J:status | K:created_at | L:updated_at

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
      range: "EVENTS!A2:L",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[9] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        title: r[1] || "",
        event_type: r[2] || "Họp / Giao ban",
        event_date: r[3] || "",
        start_time: r[4] || "",
        end_time: r[5] || "",
        location: r[6] || "",
        description: r[7] || "",
        organizer: r[8] || "",
        status: r[9] || "ACTIVE",
      }))
      .sort((a, b) => (a.event_date > b.event_date ? 1 : -1));

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/events error:", err);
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

    const newRow = [
      id,
      d.title,
      d.event_type,
      d.event_date,
      d.start_time,
      d.end_time,
      d.location,
      d.description,
      d.organizer,
      "ACTIVE",
      now,
      now,
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "EVENTS!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/events error:", err);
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
      return NextResponse.json({ error: "Thiếu ID sự kiện" }, { status: 400 });
    }

    const sheets = getSheetsClient(accessToken);
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "EVENTS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `EVENTS!J${sheetRow}`, values: [["DELETED"]] },
          { range: `EVENTS!L${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/events error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}