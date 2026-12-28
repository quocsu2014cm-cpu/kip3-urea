import { AppShell } from "@/components/layout/AppShell";
import { EventsClient } from "@/components/events/EventsClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function EventsPage() {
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
            12. Lịch sự kiện
          </h1>
          <p className="text-sm text-slate-500">
            Theo dõi lịch họp giao ban, đào tạo, bảo dưỡng AM và các hoạt động của Kíp 3 – Urea
          </p>
        </div>

        <EventsClient role={role} />
      </div>
    </AppShell>
  );
}