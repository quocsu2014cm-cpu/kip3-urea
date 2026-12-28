import { AppShell } from "@/components/layout/AppShell";
import { TrainingClient } from "@/components/training/TrainingClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function TrainingPage() {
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
            03. Đào tạo
          </h1>
          <p className="text-sm text-slate-500">
            Ghi nhận từng thành viên hoàn thành nội dung đào tạo được giao và chấm điểm đánh giá
          </p>
        </div>

        <TrainingClient role={role} />
      </div>
    </AppShell>
  );
}