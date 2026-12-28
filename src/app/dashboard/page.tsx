import { AppShell } from "@/components/layout/AppShell";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { InitDbButton } from "@/components/InitDbButton";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function DashboardPage() {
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
            01. Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Tổng quan hoạt động, điểm thi đua và lối tắt nhanh của Kíp 3 – Urea
          </p>
        </div>

        <DashboardClient />

        {role === "ADMIN" && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#142D45]">
                  Quản trị cơ sở dữ liệu (Google Sheets)
                </h3>
                <p className="text-xs text-slate-500">
                  Chỉ dùng khi cần khởi tạo lại cấu trúc bảng dữ liệu gốc.
                </p>
              </div>
              <InitDbButton />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}