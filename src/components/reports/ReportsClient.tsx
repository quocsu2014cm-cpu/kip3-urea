"use client";

import { useEffect, useState } from "react";
import {
  Loader2,
  Download,
  Printer,
  BarChart3,
  Award,
  CheckCircle2,
  Lightbulb,
  Calendar,
} from "lucide-react";

interface MemberScore {
  member: string;
  ops: number;
  training: number;
  equipment: number;
  tasks: number;
  ideas: number;
  union: number;
  compliance: number;
  total: number;
  count: number;
}

interface SummaryData {
  totalRecords: number;
  totalTeamScore: number;
  tasksDone: number;
  tasksTotal: number;
  totalIdeas: number;
  monthRewards: number;
}

function getMonthRange(offset = 0) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() + offset;
  const firstDay = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return { from: fmt(firstDay), to: fmt(lastDay) };
}

export function ReportsClient() {
  const currentMonth = getMonthRange(0);
  const prevMonth = getMonthRange(-1);

  const [dateFrom, setDateFrom] = useState(currentMonth.from);
  const [dateTo, setDateTo] = useState(currentMonth.to);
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
  const [rankings, setRankings] = useState<MemberScore[]>([]);

  const isCurrentMonth =
    dateFrom === currentMonth.from && dateTo === currentMonth.to;
  const isPrevMonth = dateFrom === prevMonth.from && dateTo === prevMonth.to;
  const isAllDates = !dateFrom && !dateTo;

  const periodLabel = isAllDates
    ? "Tất cả thời gian"
    : dateFrom && dateTo
    ? `${dateFrom} → ${dateTo}`
    : dateFrom
    ? `Từ ${dateFrom}`
    : `Đến ${dateTo}`;

  async function loadReport(from: string, to: string) {
    setLoading(true);
    setError("");
    try {
      const qs =
        !from && !to
          ? "all=1"
          : `from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const res = await fetch(`/api/reports?${qs}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tải được báo cáo");
      setSummary(data.summary);
      setRankings(data.rankings || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi tải báo cáo");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport(dateFrom, dateTo);
  }, [dateFrom, dateTo]);

  function exportCSV() {
    const headers = [
      "Hạng",
      "Thành viên",
      "Vận hành",
      "Đào tạo",
      "Chăm sóc TB",
      "Nhiệm vụ",
      "Ý tưởng",
      "Đoàn thể",
      "Tuân thủ",
      "Tổng điểm",
    ];
    const rows = rankings.map((r, idx) => [
      idx + 1,
      `"${r.member}"`,
      r.ops,
      r.training,
      r.equipment,
      r.tasks,
      r.ideas,
      r.union,
      r.compliance,
      r.total,
    ]);
    const csv =
      "\uFEFF" +
      [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const suffix = isAllDates ? "Tat_ca" : `${dateFrom}_${dateTo}`;
    a.download = `Bao_cao_Kip3_Urea_${suffix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Thanh công cụ + Bộ lọc thời gian */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <Calendar className="h-4 w-4 text-[#21966B]" />
            <span>Kỳ báo cáo:</span>
          </div>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-[#1D4562] focus:outline-none"
          />
          <span className="text-slate-400">→</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-[#1D4562] focus:outline-none"
          />
          <div className="flex items-center gap-1.5 pl-1">
            <button
              type="button"
              onClick={() => {
                setDateFrom(currentMonth.from);
                setDateTo(currentMonth.to);
              }}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                isCurrentMonth
                  ? "bg-[#21966B] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tháng này
            </button>
            <button
              type="button"
              onClick={() => {
                setDateFrom(prevMonth.from);
                setDateTo(prevMonth.to);
              }}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                isPrevMonth
                  ? "bg-[#21966B] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tháng trước
            </button>
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                isAllDates
                  ? "bg-[#142D45] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            disabled={loading || rankings.length === 0}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#21966B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất Excel (CSV)
          </button>
          <button
            onClick={() => window.print()}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1D4562] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#142D45]"
          >
            <Printer className="h-3.5 w-3.5" />
            In / Xuất PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {/* 4 Thẻ KPI tổng quan */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Tổng điểm Kíp 3</p>
            <BarChart3 className="h-4 w-4 text-[#1D4562]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#142D45]">
            {summary.totalTeamScore}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {summary.totalRecords} bản ghi đã duyệt
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Nhiệm vụ hoàn thành</p>
            <CheckCircle2 className="h-4 w-4 text-[#21966B]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#21966B]">
            {summary.tasksDone}/{summary.tasksTotal}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">{periodLabel}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Ý tưởng nổi trội</p>
            <Lightbulb className="h-4 w-4 text-[#D6A84B]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#D6A84B]">
            {summary.totalIdeas}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">đề xuất ghi nhận</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Khen thưởng đã duyệt</p>
            <Award className="h-4 w-4 text-purple-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-purple-700">
            {summary.monthRewards}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">cá nhân xuất sắc</p>
        </div>
      </div>

      {/* Bảng tổng hợp điểm từng thành viên */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-bold text-[#142D45]">
            Bảng tổng hợp điểm thi đua Kíp 3 – Urea ({periodLabel})
          </h2>
        </div>
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-3 py-3 text-center">Hạng</th>
              <th className="px-3 py-3">Thành viên</th>
              <th className="px-3 py-3 text-center">Vận hành</th>
              <th className="px-3 py-3 text-center">Đào tạo</th>
              <th className="px-3 py-3 text-center">Chăm sóc TB</th>
              <th className="px-3 py-3 text-center">Nhiệm vụ</th>
              <th className="px-3 py-3 text-center">Ý tưởng</th>
              <th className="px-3 py-3 text-center">Đoàn thể</th>
              <th className="px-3 py-3 text-center">Tuân thủ</th>
              <th className="px-3 py-3 text-center font-bold text-[#142D45]">Tổng điểm</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Đang tổng hợp dữ liệu từ các module...
                </td>
              </tr>
            ) : (
              rankings.map((r, idx) => (
                <tr key={r.member} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 text-center font-semibold text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-[#142D45]">
                    {r.member}
                  </td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{r.ops}</td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{r.training}</td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{r.equipment}</td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{r.tasks}</td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{r.ideas}</td>
                  <td className="px-3 py-2.5 text-center text-slate-600">{r.union}</td>
                  <td
                    className={`px-3 py-2.5 text-center ${
                      r.compliance < 0 ? "font-semibold text-red-600" : "text-slate-600"
                    }`}
                  >
                    {r.compliance}
                  </td>
                  <td className="px-3 py-2.5 text-center font-bold text-[#1D4562]">
                    {r.total}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}