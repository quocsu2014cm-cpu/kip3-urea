"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Activity,
  GraduationCap,
  Wrench,
  ClipboardList,
  Lightbulb,
  Users,
  ShieldAlert,
  Award,
  Image as ImageIcon,
  FileText,
  Calendar,
  MessageSquare,
  StickyNote,
  BarChart3,
  UserCog,
  LogOut,
  Factory,
} from "lucide-react";

interface AppShellProps {
  userName: string;
  userEmail: string;
  role: string;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "01. Dashboard", icon: LayoutDashboard },
  { href: "/operations", label: "02. Vận hành", icon: Activity },
  { href: "/training", label: "03. Đào tạo", icon: GraduationCap },
  { href: "/equipment", label: "04. Chăm sóc TB", icon: Wrench },
  { href: "/tasks", label: "05. Nhiệm vụ", icon: ClipboardList },
  { href: "/ideas", label: "06. Ý tưởng – Sáng kiến", icon: Lightbulb },
  { href: "/union", label: "07. Đoàn thể", icon: Users },
  { href: "/compliance", label: "08. Tuân thủ – Kỷ luật", icon: ShieldAlert },
  { href: "/rewards", label: "09. Khen thưởng", icon: Award },
  { href: "/gallery", label: "10. Hình ảnh", icon: ImageIcon },
  { href: "/documents", label: "11. Tài liệu", icon: FileText },
  { href: "/events", label: "12. Lịch sự kiện", icon: Calendar },
  { href: "/feedback", label: "13. Ý kiến phản hồi", icon: MessageSquare },
  { href: "/admin/notes", label: "14. Ghi chú Admin", icon: StickyNote },
  { href: "/reports", label: "15. Báo cáo", icon: BarChart3 },
];

export function AppShell({
  userName,
  userEmail,
  role,
  signOutAction,
  children,
}: AppShellProps) {
  const pathname = usePathname();

  const items =
    role === "ADMIN"
      ? [
          ...NAV_ITEMS,
          { href: "/admin/members", label: "16. Thành viên", icon: UserCog },
        ]
      : NAV_ITEMS;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar bên trái */}
      <aside className="flex w-60 shrink-0 flex-col bg-[#142D45] text-white print:hidden">
        <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#21966B]">
            <Factory className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide">
              KÍP 3 – UREA
            </p>
            <p className="truncate text-[11px] text-slate-300">
              Theo dõi vận hành
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {items.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-[#21966B] text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Khu vực nội dung chính */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 print:hidden">
          <p className="truncate text-sm font-bold text-[#142D45]">
            Hệ thống Quản lý Vận hành – Kíp 3 – Urea
          </p>

          <div className="flex items-center gap-3">
            <div className="text-right leading-tight">
              <p className="text-xs font-bold uppercase text-[#142D45]">
                {userName}
              </p>
              <p className="text-[11px] text-slate-500">
                {userEmail} •{" "}
                <span className="font-semibold text-[#21966B]">{role}</span>
              </p>
            </div>
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Đăng xuất
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-5">{children}</main>
      </div>
    </div>
  );
}