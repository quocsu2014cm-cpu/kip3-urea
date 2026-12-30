import { AppShell } from "@/components/layout/AppShell";
import { BacklogClient } from "@/components/backlog/BacklogClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function BacklogPage() {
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
            Theo dõi Tồn đọng
          </h1>
          <p className="text-sm text-slate-500">
            Quản lý tồn đọng thiết bị, công nghệ, an toàn và theo dõi tiến độ xử lý của Kíp 3 – Urea
          </p>
        </div>

        <BacklogClient role={role} />
      </div>
    </AppShell>
  );
}