import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";
import { z } from "zod";

const createSchema = z.object({
  username: z
    .string()
    .min(2, "Username tối thiểu 2 ký tự")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username chỉ gồm chữ, số, dấu chấm hoặc gạch dưới"),
  full_name: z.string().min(2, "Họ tên tối thiểu 2 ký tự"),
  password: z.string().min(3, "Mật khẩu tối thiểu 3 ký tự"),
  role: z.enum(["ADMIN", "MANAGER", "MEMBER"]).default("MEMBER"),
});

const updateSchema = z.object({
  username: z.string().min(2),
  full_name: z.string().min(2).optional(),
  password: z.string().min(3).optional(),
  role: z.enum(["ADMIN", "MANAGER", "MEMBER"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

// Cột sheet USERS (khớp với src/lib/auth.ts):
// A:username | B:full_name | C:role | D:status | E:password | F:created_at | G:updated_at

async function requireAdmin() {
  const session = await auth();
  const role = (session as unknown as Record<string, unknown>)?.role as string;
  if (!session?.user) {
    return { error: "Chưa đăng nhập", status: 401 as const };
  }
  if (role !== "ADMIN") {
    return { error: "Chỉ Admin mới có quyền quản lý thành viên", status: 403 as const };
  }
  return { session };
}

export async function GET() {
  const guard = await requireAdmin();
  if ("error" in guard) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  try {
    const sheets = getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "USERS!A2:G",
    });

    const rows = res.data.values || [];
    const items = rows
      .filter((r) => r[0] && r[3] !== "DELETED")
      .map((r) => ({
        username: (r[0] || "").trim(),
        full_name: r[1] || "",
        role: (r[2] || "MEMBER") as "ADMIN" | "MANAGER" | "MEMBER",
        status: (r[3] || "ACTIVE") as "ACTIVE" | "INACTIVE",
        password: r[4] || "",
        created_at: r[5] || "",
        updated_at: r[6] || "",
      }));

    return NextResponse.json({ items });
  } catch (err) {
    console.error("GET /api/admin/members error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đọc danh sách thành viên" },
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

    const username = parsed.data.username.trim().toLowerCase();
    const { full_name, password, role } = parsed.data;
    const sheets = getSheetsClient();

    const existingRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "USERS!A2:A",
    });
    const existing = (existingRes.data.values || []).map((r) =>
      (r[0] || "").trim().toLowerCase()
    );
    if (existing.includes(username)) {
      return NextResponse.json(
        { error: "Username này đã tồn tại trong danh sách" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString().slice(0, 10);
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "USERS!A1",
      valueInputOption: "RAW",
      requestBody: {
        values: [[username, full_name, role, "ACTIVE", password, now, now]],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/admin/members error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi thêm thành viên" },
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

    const username = parsed.data.username.trim().toLowerCase();
    const sheets = getSheetsClient();
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "USERS!A2:A",
    });
    const usernames = (idRes.data.values || []).map((r) =>
      (r[0] || "").trim().toLowerCase()
    );
    const rowIndex = usernames.findIndex((u) => u === username);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy thành viên" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString().slice(0, 10);

    const data: { range: string; values: string[][] }[] = [
      { range: `USERS!G${sheetRow}`, values: [[now]] },
    ];
    if (parsed.data.full_name !== undefined) {
      data.push({ range: `USERS!B${sheetRow}`, values: [[parsed.data.full_name]] });
    }
    if (parsed.data.role !== undefined) {
      data.push({ range: `USERS!C${sheetRow}`, values: [[parsed.data.role]] });
    }
    if (parsed.data.status !== undefined) {
      data.push({ range: `USERS!D${sheetRow}`, values: [[parsed.data.status]] });
    }
    if (parsed.data.password !== undefined) {
      data.push({ range: `USERS!E${sheetRow}`, values: [[parsed.data.password]] });
    }

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: { valueInputOption: "RAW", data },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/admin/members error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi cập nhật thành viên" },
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
    const username = (new URL(req.url).searchParams.get("username") || "")
      .trim()
      .toLowerCase();
    if (!username) {
      return NextResponse.json({ error: "Thiếu username" }, { status: 400 });
    }

    const sheets = getSheetsClient();
    const idRes = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "USERS!A2:A",
    });
    const usernames = (idRes.data.values || []).map((r) =>
      (r[0] || "").trim().toLowerCase()
    );
    const rowIndex = usernames.findIndex((u) => u === username);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Không tìm thấy thành viên" }, { status: 404 });
    }
    const sheetRow = rowIndex + 2;
    const now = new Date().toISOString().slice(0, 10);

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: [
          { range: `USERS!D${sheetRow}`, values: [["DELETED"]] },
          { range: `USERS!G${sheetRow}`, values: [[now]] },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin/members error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi xóa thành viên" },
      { status: 500 }
    );
  }
}