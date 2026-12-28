"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Lightbulb,
  Award,
  Loader2,
  Activity,
  GraduationCap,
  Wrench,
  ClipboardList,
  ArrowRight,
  Trophy,
  Calendar,
} from "lucide-react";

interface MemberScore {
  member: string;
  total: number;
}

interface SummaryData {
  totalRecords: number;
  totalTeamScore: number;
  tasksDone: number;
  tasksTotal: number;
  totalIdeas: number;
  monthRewards: number;
}

const QUICK_LINKS = [
  { href: "/operations", label: "02. Vận hành", icon: Activity, color: "text-[#1D4562] bg-blue-50" },
  { href: "/training", label: "03. Đào tạo", icon: GraduationCap, color: "text-[#21966B] bg-emerald-50" },
  { href: "/equipment", label: "04. Chăm sóc TB", icon: Wrench, color: "text-[#D6A84B] bg-amber-50" },
  { href: "/tasks", label: "05. Nhiệm vụ", icon: ClipboardList, color: "text-purple-700 bg-purple-50" },
  { href: "/ideas", label: "06. Ý tưởng", icon: Lightbulb, color: "text-orange-600 bg-orange-50" },
  { href: "/reports", label: "15. Báo cáo", icon: BarChart3, color: "text-[#142D45] bg-slate-100" },
];

function getMonthString(offset = 0) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function DashboardClient() {
  const currentMonth = getMonthString(0);
  const prevMonth = getMonthString(-1);

  const [month, setMonth] = useState(currentMonth);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<SummaryData>({
    totalRecords: 0,
    totalTeamScore: 0,
    tasksDone: 0,
    tasksTotal: 0,
    totalIdeas: 0,
    monthRewards: 0,
  });
  const [topMembers, setTopMembers] = useState<MemberScore[]>([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/reports?month=${encodeURIComponent(month)}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không tải được số liệu tổng quan");
        setSummary(data.summary);
        setTopMembers((data.rankings || []).slice(0, 5));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Lỗi tải dữ liệu");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [month]);

  const maxScore = Math.max(1, ...topMembers.map((m) => m.total));

  return (
    <div className="space-y-5">
      {/* Bộ lọc tháng (mặc định: tháng hiện tại) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <Calendar className="h-4 w-4 text-[#21966B]" />
            <span>Kỳ báo cáo:</span>
          </div>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) setMonth(e.target.value);
            }}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm font-medium text-slate-700 focus:border-[#1D4562] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMonth(prevMonth)}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              month === prevMonth
                ? "bg-[#21966B] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tháng trước
          </button>
          <button
            type="button"
            onClick={() => setMonth(currentMonth)}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              month === currentMonth
                ? "bg-[#21966B] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tháng này
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {/* 4 Thẻ KPI theo tháng đang chọn */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Tổng điểm Kíp 3</p>
            <BarChart3 className="h-4 w-4 text-[#1D4562]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#142D45]">
            {loading ? "..." : summary.totalTeamScore}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Tháng {month} • {summary.totalRecords} bản ghi
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Nhiệm vụ hoàn thành</p>
            <CheckCircle2 className="h-4 w-4 text-[#21966B]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#21966B]">
            {loading ? "..." : `${summary.tasksDone}/${summary.tasksTotal}`}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">trong tháng {month}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Ý tưởng nổi trội</p>
            <Lightbulb className="h-4 w-4 text-[#D6A84B]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#D6A84B]">
            {loading ? "..." : summary.totalIdeas}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">đề xuất ghi nhận</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Khen thưởng đã duyệt</p>
            <Award className="h-4 w-4 text-purple-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-purple-700">
            {loading ? "..." : summary.monthRewards}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">cá nhân xuất sắc</p>
        </div>
      </div>

      {/* Top 5 thành viên + Lối tắt nhanh */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Top 5 */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#142D45]">
              <Trophy className="h-4 w-4 text-[#D6A84B]" />
              Top 5 điểm thi đua tháng {month}
            </h2>
            <Link
              href="/reports"
              className="flex items-center gap-1 text-xs font-medium text-[#1D4562] hover:underline"
            >
              Xem bảng đầy đủ <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
              Đang tải bảng xếp hạng...
            </div>
          ) : (
            <div className="space-y-3">
              {topMembers.map((m, idx) => (
                <div key={m.member} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#142D45]">
                      #{idx + 1} {m.member}
                    </span>
                    <span className="font-bold text-[#1D4562]">{m.total} điểm</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        idx === 0 ? "bg-[#21966B]" : "bg-[#1D4562]"
                      }`}
                      style={{
                        width: `${Math.max(4, Math.round((m.total / maxScore) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lối tắt nhanh */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold text-[#142D45]">Truy cập nhanh</h2>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2 rounded-lg border border-slate-100 p-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-200 hover:bg-slate-50"
                >
                  <span className={`rounded-md p-1.5 ${item.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}