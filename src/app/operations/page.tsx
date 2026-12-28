import { AppShell } from "@/components/layout/AppShell";
import { OperationsClient } from "@/components/operations/OperationsClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function OperationsPage() {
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
            02. Vận hành
          </h1>
          <p className="text-sm text-slate-500">
            Ghi nhận thành tích công tác vận hành, xử lý bất thường của Kíp 3 – Urea
          </p>
        </div>

        <OperationsClient role={role} />
      </div>
    </AppShell>
  );
}