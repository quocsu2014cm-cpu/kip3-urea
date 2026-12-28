import { AppShell } from "@/components/layout/AppShell";
import { MembersClient } from "@/components/admin/MembersClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminMembersPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const role = (session as unknown as Record<string, unknown>).role as string;

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <AppShell
      userName={session.user.name || "Thành viên"}
      userEmail={session.user.email || ""}
      role={role}
      signOutAction={handleSignOut}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#142D45]">
            Quản lý thành viên
          </h1>
          <p className="text-sm text-slate-500">
            Thêm thành viên Kíp 3, phân quyền ADMIN / MANAGER / MEMBER và tự động chia sẻ Google Sheets
          </p>
        </div>

        {role === "ADMIN" ? (
          <MembersClient />
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            Trang này chỉ dành cho tài khoản <strong>ADMIN</strong>.
          </div>
        )}
      </div>
    </AppShell>
  );
}