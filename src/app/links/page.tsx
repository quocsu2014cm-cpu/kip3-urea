import { auth, signOut } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";
import { LinksClient } from "@/components/links/LinksClient";

export const instant = false;

export default async function LinksPage() {
  const session = await auth();
  const userName = session?.user?.name || "Thành viên";
  const userEmail = session?.user?.email || "";
  const role =
    ((session?.user as unknown as Record<string, unknown>)?.role as string) ||
    "USER";

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <AppShell
      userName={userName}
      userEmail={userEmail}
      role={role}
      signOutAction={handleSignOut}
    >
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-[#142D45]">
            17. Liên kết nhanh
          </h1>
          <p className="text-xs text-slate-500">
            Lưu trữ và truy cập nhanh các đường link, biểu mẫu, tài liệu và hệ thống nội bộ
          </p>
        </div>
        <LinksClient role={role} />
      </div>
    </AppShell>
  );
}