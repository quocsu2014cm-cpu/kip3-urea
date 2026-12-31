import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createPositionSchema = z.object({
  type: z.literal("POSITION"),
  member_name: z.string().min(1, "Vui lòng chọn nhân viên"),
  position: z.string().min(2, "Vui lòng nhập cương vị đào tạo"),
  year: z.string().min(4, "Vui lòng nhập năm").default("2027"),
  note: z.string().optional().default(""),
  sort_order: z.string().optional().default(""),
});

const createItemSchema = z.object({
  type: z.literal("ITEM").optional(),
  position_id: z.string().optional().default(""),
  training_date: z.string().optional().default(""),
  due_date: z.string().optional().default(""),
  category: z.string().min(1, "Vui lòng chọn phân loại").default("Trắc nghiệm"),
  trainer_id: z.string().min(1, "Vui lòng nhập người hướng dẫn").default("Nguyễn Quốc Sự"),
  trainee_ids: z.string().min(1, "Vui lòng chọn thành viên"),
  topic: z.string().min(2, "Nội dung tối thiểu 2 ký tự"),
  duration_hours: z.number().min(0).max(200).optional().default(0),
  result: z.string().optional().default(""),
  score: z.number().min(0).max(100).optional().default(0),
  approval_status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional().default("PENDING"),
});

const reviewSchema = z.object({
  id: z.string().min(1),
  training_date: z.string().optional(),
  due_date: z.string().optional(),
  score: z.number().min(0).max(100),
  result: z.string().optional().default(""),
  approval_status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

// Cột sheet TRAINING:
// A:id | B:training_date (Ngày hoàn thành) | C:category | D:trainer_id | E:trainee_ids | F:topic
// G:duration_hours | H:result (Nhận xét) | I:score | J:doc_file_ids | K:approval_status
// L:created_at | M:updated_at | N:status | O:position_id | P:due_date

// Cột sheet TRAINING_POSITIONS:
// A:id | B:member_name | C:position | D:year | E:status | F:note | G:sort_order

export async function GET() {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const sheets = getSheetsClient(accessToken);

    const [posRes, itemRes] = await Promise.all([
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "TRAINING_POSITIONS!A2:G",
      }),
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "TRAINING!A2:P",
      }),
    ]);

    const posRows = posRes.data.values || [];
    const positions = posRows
      .filter((r) => r[0] && r[4] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        member_name: r[1] || "",
        position: r[2] || "",
        year: r[3] || "",
        status: r[4] || "ACTIVE",
        note: r[5] || "",
        sort_order: r[6] || "",
      }));

    const itemRows = itemRes.data.values || [];
    const items = itemRows
      .filter((r) => r[0] && r[13] !== "DELETED")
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
        position_id: r[14] || "",
        due_date: r[15] || "",
      }))
      .reverse();

    return NextResponse.json({ positions, items });
  } catch (err) {
    console.error("GET /api/training error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đọc dữ liệu đào tạo" },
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
    const sheets = getSheetsClient(accessToken);

    if (body.type === "POSITION") {
      const parsed = createPositionSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Dữ liệu không hợp lệ" },
          { status: 400 }
        );
      }
      const id = uuidv4();
      const d = parsed.data;
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: "TRAINING_POSITIONS!A1",
        valueInputOption: "RAW",
        requestBody: {
          values: [[id, d.member_name, d.position, d.year, "ACTIVE", d.note, d.sort_order]],
        },
      });
      return NextResponse.json({ success: true, id });
    }

    const parsed = createItemSchema.safeParse(body);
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
      d.approval_status,
      now,
      now,
      "ACTIVE",
      d.position_id,
      d.due_date,
    ];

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

    const { id, training_date, due_date, score, result, approval_status } = parsed.data;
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

    const data: Array<{ range: string; values: (string | number)[][] }> = [
      { range: `TRAINING!H${sheetRow}`, values: [[result]] },
      { range: `TRAINING!I${sheetRow}`, values: [[score]] },
      { range: `TRAINING!K${sheetRow}`, values: [[approval_status]] },
      { range: `TRAINING!M${sheetRow}`, values: [[now]] },
    ];
    if (training_date !== undefined) {
      data.push({ range: `TRAINING!B${sheetRow}`, values: [[training_date]] });
    }
    if (due_date !== undefined) {
      data.push({ range: `TRAINING!P${sheetRow}`, values: [[due_date]] });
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
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    const type = url.searchParams.get("type") || "ITEM";
    if (!id) {
      return NextResponse.json({ error: "Thiếu ID bản ghi" }, { status: 400 });
    }

    const sheets = getSheetsClient(accessToken);

    if (type === "POSITION") {
      const idRes = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "TRAINING_POSITIONS!A2:A",
      });
      const ids = idRes.data.values || [];
      const rowIndex = ids.findIndex((r) => r[0] === id);
      if (rowIndex === -1) {
        return NextResponse.json({ error: "Không tìm thấy cương vị" }, { status: 404 });
      }
      const sheetRow = rowIndex + 2;
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: `TRAINING_POSITIONS!E${sheetRow}`,
        valueInputOption: "RAW",
        requestBody: { values: [["DELETED"]] },
      });
      return NextResponse.json({ success: true });
    }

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