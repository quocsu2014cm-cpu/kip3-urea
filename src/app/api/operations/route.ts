import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  activity_date: z.string().min(1, "Vui lòng chọn ngày thực hiện"),
  member_id: z.string().min(1, "Vui lòng nhập tên/mã thành viên"),
  type_id: z.string().min(1, "Vui lòng chọn nhóm hoạt động"),
  title: z.string().min(3, "Tiêu đề tối thiểu 3 ký tự"),
  detail: z.string().optional().default(""),
  result: z.string().optional().default(""),
  raw_score: z.number().min(0).max(100).optional().default(0),
});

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
      range: "ACTIVITIES!A2:T",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[1] === "OPS" && r[19] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        module: r[1] || "",
        activity_date: r[2] || "",
        member_id: r[3] || "",
        type_id: r[4] || "",
        title: r[5] || "",
        detail: r[6] || "",
        result: r[7] || "",
        raw_score: Number(r[8] || 0),
        weight_factor: Number(r[9] || 1),
        comment: r[10] || "",
        evidence_file_ids: r[11] || "",
        reviewer_id: r[12] || "",
        approval_status: r[13] || "PENDING",
        created_by: r[16] || "",
        created_at: r[17] || "",
        updated_at: r[18] || "",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/operations error:", err);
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
      "OPS",
      d.activity_date,
      d.member_id,
      d.type_id,
      d.title,
      d.detail,
      d.result,
      d.raw_score,
      1, // weight_factor mặc định
      "", // comment
      "", // evidence_file_ids
      "", // reviewer_id
      "PENDING", // trạng thái duyệt
      "FALSE", // is_violation
      "", // severity
      session.user.email || "",
      now,
      now,
      "ACTIVE",
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "ACTIVITIES!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/operations error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi lưu dữ liệu" },
      { status: 500 }
    );
  }
}
const reviewSchema = z.object({
  id: z.string().min(1),
  raw_score: z.number().min(0).max(100),
  comment: z.string().optional().default(""),
  approval_status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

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

    const { id, raw_score, comment, approval_status } = parsed.data;
    const sheets = getSheetsClient(accessToken);

    // Tìm đúng số dòng theo id ở cột A
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "ACTIVITIES!A2:A",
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
          { range: `ACTIVITIES!I${sheetRow}`, values: [[raw_score]] },
          { range: `ACTIVITIES!K${sheetRow}`, values: [[comment]] },
          { range: `ACTIVITIES!M${sheetRow}`, values: [[session.user.email || ""]] },
          { range: `ACTIVITIES!N${sheetRow}`, values: [[approval_status]] },
          { range: `ACTIVITIES!S${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/operations error:", err);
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
      range: "ACTIVITIES!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy bản ghi" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    // Soft-delete: đổi status thành DELETED
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `ACTIVITIES!S${sheetRow}`, values: [[now]] },
          { range: `ACTIVITIES!T${sheetRow}`, values: [["DELETED"]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/operations error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}