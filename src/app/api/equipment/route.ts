import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  check_date: z.string().min(1, "Vui lòng chọn ngày kiểm tra"),
  tag_no: z.string().min(1, "Vui lòng nhập mã thiết bị / Tag"),
  equipment_name: z.string().min(1, "Vui lòng nhập tên thiết bị"),
  location: z.string().optional().default(""),
  member_id: z.string().min(1, "Vui lòng chọn thành viên"),
  check_content: z.string().min(1, "Vui lòng nhập nội dung kiểm tra"),
  condition: z.string().optional().default("Bình thường"),
  abnormality: z.string().optional().default(""),
  action_taken: z.string().optional().default(""),
  recommendation: z.string().optional().default(""),
  score: z.number().min(0).max(100).optional().default(0),
});

const reviewSchema = z.object({
  id: z.string().min(1),
  score: z.number().min(0).max(100),
  recommendation: z.string().optional().default(""),
  approval_status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

// Cột sheet EQUIPMENT:
// A:id | B:check_date | C:tag_no | D:equipment_name | E:location | F:member_id
// G:check_content | H:condition | I:abnormality | J:action_taken | K:recommendation
// L:before_file_ids | M:after_file_ids | N:score | O:approval_status
// P:created_at | Q:updated_at | R:status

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
      range: "EQUIPMENT!A2:R",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[17] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        check_date: r[1] || "",
        tag_no: r[2] || "",
        equipment_name: r[3] || "",
        location: r[4] || "",
        member_id: r[5] || "",
        check_content: r[6] || "",
        condition: r[7] || "",
        abnormality: r[8] || "",
        action_taken: r[9] || "",
        recommendation: r[10] || "",
        score: Number(r[13] || 0),
        approval_status: r[14] || "PENDING",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/equipment error:", err);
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
      d.check_date,
      d.tag_no,
      d.equipment_name,
      d.location,
      d.member_id,
      d.check_content,
      d.condition,
      d.abnormality,
      d.action_taken,
      d.recommendation,
      "", // before_file_ids
      "", // after_file_ids
      d.score,
      "PENDING",
      now,
      now,
      "ACTIVE",
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "EQUIPMENT!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/equipment error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu dữ liệu" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  const role = (session as unknown as Record<string, unknown>)?.role as string;
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;

  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }
  if (role !== "ADMIN" && role !== "MANAGER") {
    return NextResponse.json({ error: "Không có quyền duyệt/chấm điểm" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const { id, score, recommendation, approval_status } = parsed.data;
    const sheets = getSheetsClient(accessToken);

    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "EQUIPMENT!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy bản ghi" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `EQUIPMENT!K${sheetRow}`, values: [[recommendation]] },
          { range: `EQUIPMENT!N${sheetRow}`, values: [[score]] },
          { range: `EQUIPMENT!O${sheetRow}`, values: [[approval_status]] },
          { range: `EQUIPMENT!Q${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/equipment error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật" },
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
      return NextResponse.json({ error: "Thiếu ID bản ghi" }, { status: 400 });
    }

    const sheets = getSheetsClient(accessToken);
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "EQUIPMENT!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy bản ghi" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `EQUIPMENT!Q${sheetRow}`, values: [[now]] },
          { range: `EQUIPMENT!R${sheetRow}`, values: [["DELETED"]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/equipment error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}