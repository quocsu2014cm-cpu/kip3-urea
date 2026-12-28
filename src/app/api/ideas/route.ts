import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";

const createSchema = z.object({
  proposer_id: z.string().min(1, "Vui lòng chọn thành viên đề xuất"),
  proposed_date: z.string().min(1, "Vui lòng chọn ngày ghi nhận"),
  title: z.string().min(3, "Tiêu đề ý tưởng tối thiểu 3 ký tự"),
  problem: z.string().optional().default(""),
  solution: z.string().optional().default(""),
  expected_impact: z.string().optional().default(""),
  impl_status: z.string().optional().default("Đề xuất mới"),
  score: z.number().min(0).max(100).optional().default(0),
});

const reviewSchema = z.object({
  id: z.string().min(1),
  score: z.number().min(0).max(100),
  actual_impact: z.string().optional().default(""),
  impl_status: z.string().optional().default("Đã áp dụng"),
  approval_status: z.enum(["APPROVED", "REJECTED", "PENDING"]),
});

// Cột sheet IDEAS:
// A:id | B:proposer_id | C:proposed_date | D:title | E:problem | F:solution
// G:expected_impact | H:actual_impact | I:impl_status | J:evidence_file_ids
// K:score | L:approval_status | M:created_at | N:updated_at | O:status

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
      range: "IDEAS!A2:O",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[14] !== "DELETED")
      .map((r) => ({
        id: r[0] || "",
        proposer_id: r[1] || "",
        proposed_date: r[2] || "",
        title: r[3] || "",
        problem: r[4] || "",
        solution: r[5] || "",
        expected_impact: r[6] || "",
        actual_impact: r[7] || "",
        impl_status: r[8] || "Đề xuất mới",
        score: Number(r[10] || 0),
        approval_status: r[11] || "PENDING",
      }))
      .reverse();

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/ideas error:", err);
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
      d.proposer_id,
      d.proposed_date,
      d.title,
      d.problem,
      d.solution,
      d.expected_impact,
      "", // actual_impact (dùng lưu đánh giá/hiệu quả thực tế khi duyệt)
      d.impl_status,
      "", // evidence_file_ids
      d.score,
      "PENDING",
      now,
      now,
      "ACTIVE",
    ];

    const sheets = getSheetsClient(accessToken);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "IDEAS!A1",
      valueInputOption: "RAW",
      requestBody: { values: [newRow] },
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("POST /api/ideas error:", err);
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
    return NextResponse.json({ error: "Không có quyền đánh giá/chấm điểm" }, { status: 403 });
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

    const { id, score, actual_impact, impl_status, approval_status } = parsed.data;
    const sheets = getSheetsClient(accessToken);

    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "IDEAS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy ý tưởng" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `IDEAS!H${sheetRow}`, values: [[actual_impact]] },
          { range: `IDEAS!I${sheetRow}`, values: [[impl_status]] },
          { range: `IDEAS!K${sheetRow}`, values: [[score]] },
          { range: `IDEAS!L${sheetRow}`, values: [[approval_status]] },
          { range: `IDEAS!N${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/ideas error:", err);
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
      range: "IDEAS!A2:A",
    });
    const ids = idRes.data.values || [];
    const rowIndex = ids.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy ý tưởng" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString();

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `IDEAS!N${sheetRow}`, values: [[now]] },
          { range: `IDEAS!O${sheetRow}`, values: [["DELETED"]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/ideas error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa dữ liệu" },
      { status: 500 }
    );
  }
}