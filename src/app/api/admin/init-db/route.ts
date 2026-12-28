import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SHEET_HEADERS, SPREADSHEET_ID } from "@/services/google-sheets";
import { v4 as uuidv4 } from "uuid";

export async function POST() {
  const session = await auth();
  const role = (session as unknown as Record<string, unknown>)?.role;
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;

  if (!session?.user || role !== "ADMIN" || !accessToken) {
    return NextResponse.json({ error: "Không có quyền truy cập" }, { status: 403 });
  }

  try {
    const sheets = getSheetsClient(accessToken);

    // 1. Lấy danh sách các sheet hiện có
    const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
    const existingTitles = new Set(
      meta.data.sheets?.map((s) => s.properties?.title || "") || []
    );

    // 2. Tạo các sheet còn thiếu
    const requests = Object.keys(SHEET_HEADERS)
      .filter((title) => !existingTitles.has(title))
      .map((title) => ({
        addSheet: { properties: { title } },
      }));

    if (requests.length > 0) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: { requests },
      });
    }

    // 3. Ghi tiêu đề cột cho cả 19 sheet
    const valueData = Object.entries(SHEET_HEADERS).map(([title, headers]) => ({
      range: `${title}!A1`,
      values: [headers],
    }));

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: {
        valueInputOption: "RAW",
        data: valueData,
      },
    });

    // 4. Nạp cấu hình điểm mặc định (nếu SCORING_CONFIG đang trống)
    const now = new Date().toISOString();
    const configCheck = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "SCORING_CONFIG!A2:A2",
    });

    if (!configCheck.data.values || configCheck.data.values.length === 0) {
      const defaultGrades = JSON.stringify([
        { grade: "A1", min: 90 },
        { grade: "A2", min: 80 },
        { grade: "A3", min: 70 },
        { grade: "B", min: 55 },
        { grade: "C", min: 0 },
      ]);
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: "SCORING_CONFIG!A1",
        valueInputOption: "RAW",
        requestBody: {
          values: [[
            uuidv4(), "DEFAULT", 0.20, 0.15, 0.15, 0.15, 0.20, 0.10, 0.05,
            "TRUE", defaultGrades, "FALSE", now,
          ]],
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Đã khởi tạo thành công 19 bảng dữ liệu trên Google Sheets!",
      createdSheets: requests.length,
    });
  } catch (err) {
    console.error("Init DB error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi kết nối Google Sheets" },
      { status: 500 }
    );
  }
}