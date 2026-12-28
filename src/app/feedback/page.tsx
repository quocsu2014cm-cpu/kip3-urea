import { AppShell } from "@/components/layout/AppShell";
import { FeedbackClient } from "@/components/feedback/FeedbackClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function FeedbackPage() {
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
            13. Ý kiến phản hồi
          </h1>
          <p className="text-sm text-slate-500">
            Tiếp nhận góp ý, đề xuất (có thể ẩn danh) và phản hồi trực tiếp từ Ban quản lý Kíp 3 – Urea
          </p>
        </div>

        <FeedbackClient role={role} />
      </div>
    </AppShell>
  );
}