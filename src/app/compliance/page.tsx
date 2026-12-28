import { AppShell } from "@/components/layout/AppShell";
import { ComplianceClient } from "@/components/compliance/ComplianceClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function CompliancePage() {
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
            08. Tuân thủ – Kỷ luật
          </h1>
          <p className="text-sm text-slate-500">
            Theo dõi mức độ tuân thủ nội quy, an toàn, 5S và ghi nhận cộng/trừ điểm kỷ luật của Kíp 3 – Urea
          </p>
        </div>

        <ComplianceClient role={role} />
      </div>
    </AppShell>
  );
}