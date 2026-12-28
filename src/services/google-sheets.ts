import { google } from "googleapis";

export const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID!;
export const DRIVE_ROOT_FOLDER_ID = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID!;

/**
 * Tạo OAuth2 client từ GOOGLE_REFRESH_TOKEN của Admin trong .env.local
 * (Không cần người dùng đăng nhập bằng Gmail nữa)
 */
export function getServerOAuthClient() {
  const oauth2Client = new google.auth.OAuth2(
    process.env.AUTH_GOOGLE_ID,
    process.env.AUTH_GOOGLE_SECRET
  );
  oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
  });
  return oauth2Client;
}

/**
 * Hàm lấy access_token của máy chủ khi các API route cần truyền token
 */
export async function getServerAccessToken(): Promise<string> {
  const client = getServerOAuthClient();
  const { token } = await client.getAccessToken();
  if (!token) {
    throw new Error("Không lấy được access_token từ GOOGLE_REFRESH_TOKEN");
  }
  return token;
}

/**
 * Trả về Google Sheets client.
 * Nếu không truyền accessToken (hoặc truyền token rỗng), tự động dùng GOOGLE_REFRESH_TOKEN của máy chủ.
 */
export function getSheetsClient(accessToken?: string) {
  if (accessToken && accessToken !== "SERVER_TOKEN") {
    const authClient = new google.auth.OAuth2();
    authClient.setCredentials({ access_token: accessToken });
    return google.sheets({ version: "v4", auth: authClient });
  }
  return google.sheets({ version: "v4", auth: getServerOAuthClient() });
}

/**
 * Trả về Google Drive client dùng quyền của máy chủ.
 */
export function getDriveClient(accessToken?: string) {
  if (accessToken && accessToken !== "SERVER_TOKEN") {
    const authClient = new google.auth.OAuth2();
    authClient.setCredentials({ access_token: accessToken });
    return google.drive({ version: "v3", auth: authClient });
  }
  return google.drive({ version: "v3", auth: getServerOAuthClient() });
}
export const SHEET_HEADERS: Record<string, string[]> = {};