import { AppShell } from "@/components/layout/AppShell";
import { IdeasClient } from "@/components/ideas/IdeasClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function IdeasPage() {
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
            06. Ý tưởng – Sáng kiến
          </h1>
          <p className="text-sm text-slate-500">
            Ghi nhận các ý tưởng nổi trội trong tháng, đánh giá hiệu quả và cho điểm thành viên Kíp 3 – Urea
          </p>
        </div>

        <IdeasClient role={role} />
      </div>
    </AppShell>
  );
}