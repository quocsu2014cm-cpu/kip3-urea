import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body.currentPassword || "").trim();
    const newPassword = String(body.newPassword || "").trim();

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới." },
        { status: 400 }
      );
    }

    if (newPassword.length < 4) {
      return NextResponse.json(
        { error: "Mật khẩu mới tối thiểu 4 ký tự." },
        { status: 400 }
      );
    }

    const username = String(session.user.email || "").trim().toLowerCase();

    if (!username) {
      return NextResponse.json(
        { error: "Không xác định được tài khoản đang đăng nhập." },
        { status: 400 }
      );
    }

    const sheets = getSheetsClient();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "USERS!A2:E",
    });

    const rows = res.data.values || [];
    const rowIndex = rows.findIndex(
      (r) => String(r[0] || "").trim().toLowerCase() === username
    );

    if (rowIndex === -1) {
      return NextResponse.json(
        {
          error:
            "Tài khoản này chưa có dòng trong sheet USERS (nếu là tài khoản admin mặc định, vui lòng thêm dòng vào sheet USERS hoặc đổi trong code).",
        },
        { status: 404 }
      );
    }

    const savedPassword = String(rows[rowIndex][4] || "").trim();
    if (savedPassword !== currentPassword) {
      return NextResponse.json(
        { error: "Mật khẩu hiện tại không đúng." },
        { status: 400 }
      );
    }

    const sheetRow = rowIndex + 2; // Vì dữ liệu bắt đầu từ dòng 2

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `USERS!E${sheetRow}`,
      valueInputOption: "RAW",
      requestBody: {
        values: [[newPassword]],
      },
    });

    return NextResponse.json({
      success: true,
      message: "Đổi mật khẩu thành công! Vui lòng dùng mật khẩu mới cho lần đăng nhập sau.",
    });
  } catch (err) {
    console.error("POST /api/auth/change-password error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi đổi mật khẩu" },
      { status: 500 }
    );
  }
}