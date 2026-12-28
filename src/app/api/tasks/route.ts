import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  title: z.string().min(3, "Tiêu đề tối thiểu 3 ký tự"),
  description: z.string().optional().default(""),
  expected_result: z.string().optional().default(""),
  assignee_ids: z.string().min(1, "Vui lòng chọn thành viên được giao"),
  assigner_id: z.string().optional().default("Nguyễn Quốc Sự"),
  start_date: z.string().min(1, "Vui lòng chọn ngày bắt đầu"),
  due_date: z.string().min(1, "Vui lòng chọn hạn hoàn thành"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().default("MEDIUM"),
  progress_pct: z.number().min(0).max(100).optional().default(0),
  score: z.number().min(0).max(100).optional().default(0),
});

const updateSchema = z.object({
  id: z.string().min(1),
  progress_pct: z.number().min(0).max(100),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE", "OVERDUE"]),
  score: z.number().min(0).max(100),
});

// Cột sheet TASKS:
// A:id | B:title | C:description | D:expected_result | E:assignee_ids | F:assigner_id
// G:start_date | H:due_date | I:priority | J:progress_pct | K:status | L:score
// M:evidence_file_ids | N:created_by | O:created_at | P:updated_at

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
      range: "TASKS!A2:P",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[10] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        title: r[1] || "",
        description: r[2] || "",
        expected_result: r[3] || "",
        assignee_ids: r[4] || "",
        assigner_id: r[5] || "",
        start_date: r[6] || "",
        due_date: r[7] || "",
        priority: r[8] || "MEDIUM",
        progress_pct: Number(r[9] || 0),
        status: r[10] || "TODO",
        score: Number(r[11] || 0),
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/tasks error:", err);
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

    const status = d.progress_pct >= 100 ? "DONE" : d.progress_pct > 0 ? "IN_PROGRESS" : "TODO";

    const newRow = [
      id,
      d.title,
      d.description,
      d.expected_result,
      d.assignee_ids,
      d.assigner_id,
      d.start_date,
      d.due_date,
      d.priority,
      d.progress_pct,
      status,
      d.score,
      "", // evidence_file_ids
      session.user.email || "",
      now,
      now,
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "TASKS!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/tasks error:", err);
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
    return NextResponse.json({ error: "Không có quyền cập nhật/chấm điểm" }, { status: 403 });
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

    const { id, progress_pct, status, score } = parsed.data;
    const sheets = getSheetsClient(accessToken);

    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "TASKS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy nhiệm vụ" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `TASKS!J${sheetRow}`, values: [[progress_pct]] },
          { range: `TASKS!K${sheetRow}`, values: [[status]] },
          { range: `TASKS!L${sheetRow}`, values: [[score]] },
          { range: `TASKS!P${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/tasks error:", err);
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
      return NextResponse.json({ error: "Thiếu ID nhiệm vụ" }, { status: 400 });
    }

    const sheets = getSheetsClient(accessToken);
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "TASKS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy nhiệm vụ" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `TASKS!K${sheetRow}`, values: [["DELETED"]] },
          { range: `TASKS!P${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/tasks error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}