import { AppShell } from "@/components/layout/AppShell";
import { AdminNotesClient } from "@/components/admin-notes/AdminNotesClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function AdminNotesPage() {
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
            14. Ghi chú Admin
          </h1>
          <p className="text-sm text-slate-500">
            Sổ tay ghi chú điều hành nội bộ, ghim việc quan trọng dành riêng cho Admin Kíp 3 – Urea
          </p>
        </div>

        {role === "ADMIN" ? (
          <AdminNotesClient />
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
            Trang này chỉ dành cho tài khoản <strong>ADMIN</strong>.
          </div>
        )}
      </div>
    </AppShell>
  );
}