import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { google } from "googleapis";
import { Readable } from "stream";

export async function POST(req: NextRequest) {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;

  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "Chưa chọn file nào" }, { status: 400 });
    }

    const authClient = new google.auth.OAuth2();
    authClient.setCredentials({ access_token: accessToken });
    const drive = google.drive({ version: "v3", auth: authClient });

    const buffer = Buffer.from(await file.arrayBuffer());
    const stream = Readable.from(buffer);

    const res = await drive.files.create({
      requestBody: {
        name: file.name,
        mimeType: file.type || "application/octet-stream",
      },
      media: {
        mimeType: file.type || "application/octet-stream",
        body: stream,
      },
      fields: "id, name, mimeType, size",
    });

    const fileId = res.data.id;
    if (!fileId) {
      throw new Error("Không lấy được ID file từ Google Drive");
    }

    // Tự động mở quyền xem để ảnh/tài liệu hiển thị được trên web
    await drive.permissions.create({
      fileId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    });

    return NextResponse.json({
      success: true,
      fileId,
      name: res.data.name,
      mimeType: res.data.mimeType,
      size: res.data.size,
    });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tải file lên Google Drive" },
      { status: 500 }
    );
  }
}