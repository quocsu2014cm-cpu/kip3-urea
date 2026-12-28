import { AppShell } from "@/components/layout/AppShell";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";

export const instant = false;

export default async function GalleryPage() {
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
            10. Hình ảnh
          </h1>
          <p className="text-sm text-slate-500">
            Thư viện hình ảnh hoạt động vận hành, chăm sóc thiết bị (AM), đào tạo và phong trào Kíp 3 – Urea
          </p>
        </div>

        <GalleryClient role={role} />
      </div>
    </AppShell>
  );
}