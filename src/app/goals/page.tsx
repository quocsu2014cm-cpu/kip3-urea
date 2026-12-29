import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { GoalsClient } from "@/components/goals/GoalsClient";

export const instant = false;

export default async function GoalsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const role =
    ((session as unknown as Record<string, unknown>)?.role as string) || "MEMBER";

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
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-[#142D45]">Theo dõi Mục tiêu</h1>
          <p className="text-sm text-slate-500">
            Quản lý mục tiêu cấp Công ty, Nhà máy, Xưởng Urea và Kíp 3 — tự động nhắc nhở &amp; cảnh báo quá hạn
          </p>
        </div>
        <GoalsClient role={role} />
      </div>
    </AppShell>
  );
}