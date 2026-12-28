import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  training_date: z.string().min(1, "Vui lòng chọn ngày đào tạo"),
  category: z.string().min(1, "Vui lòng chọn phân loại"),
  trainer_id: z.string().min(1, "Vui lòng nhập người hướng dẫn"),
  trainee_ids: z.string().min(1, "Vui lòng nhập học viên / thành viên"),
  topic: z.string().min(3, "Chủ đề tối thiểu 3 ký tự"),
  duration_hours: z.number().min(0).max(100).optional().default(1),
  result: z.string().optional().default(""),
  score: z.number().min(0).max(100).optional().default(0),
});

const reviewSchema = z.object({
  id: z.string().min(1),
  score: z.number().min(0).max(100),
  result: z.string().optional().default(""),
  approval_status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

// Cột sheet TRAINING:
// A:id | B:training_date | C:category | D:trainer_id | E:trainee_ids | F:topic
// G:duration_hours | H:result | I:score | J:doc_file_ids | K:approval_status
// L:created_at | M:updated_at | N:status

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
      range: "TRAINING!A2:N",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[13] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        training_date: r[1] || "",
        category: r[2] || "",
        trainer_id: r[3] || "",
        trainee_ids: r[4] || "",
        topic: r[5] || "",
        duration_hours: Number(r[6] || 0),
        result: r[7] || "",
        score: Number(r[8] || 0),
        doc_file_ids: r[9] || "",
        approval_status: r[10] || "PENDING",
        created_at: r[11] || "",
        updated_at: r[12] || "",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/training error:", err);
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
      d.training_date,
      d.category,
      d.trainer_id,
      d.trainee_ids,
      d.topic,
      d.duration_hours,
      d.result,
      d.score,
      "", // doc_file_ids
      "PENDING",
      now,
      now,
      "ACTIVE",
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "TRAINING!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/training error:", err);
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

    const { id, score, result, approval_status } = parsed.data;
    const sheets = getSheetsClient(accessToken);

    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "TRAINING!A2:A",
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
          { range: `TRAINING!H${sheetRow}`, values: [[result]] },
          { range: `TRAINING!I${sheetRow}`, values: [[score]] },
          { range: `TRAINING!K${sheetRow}`, values: [[approval_status]] },
          { range: `TRAINING!M${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/training error:", err);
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
      range: "TRAINING!A2:A",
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
          { range: `TRAINING!M${sheetRow}`, values: [[now]] },
          { range: `TRAINING!N${sheetRow}`, values: [["DELETED"]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/training error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}