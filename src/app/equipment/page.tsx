import { AppShell } from "@/components/layout/AppShell";
import { EquipmentClient } from "@/components/equipment/EquipmentClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function EquipmentPage() {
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
            04. Chăm sóc TB
          </h1>
          <p className="text-sm text-slate-500">
            Nhận xét, đánh giá và cho điểm hàng tháng mức độ hoàn thành công việc chăm sóc thiết bị của từng thành viên Kíp 3
          </p>
        </div>

        <EquipmentClient role={role} />
      </div>
    </AppShell>
  );
}