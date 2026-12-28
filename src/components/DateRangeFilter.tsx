"use client";

import React from "react";
import { Calendar, RotateCcw } from "lucide-react";

export interface DateRangeValue {
  from: string; // YYYY-MM-DD hoặc "" (nếu xem tất cả)
  to: string;   // YYYY-MM-DD hoặc "" (nếu xem tất cả)
}

/** Lấy khoảng ngày đầu tháng -> cuối tháng hiện tại (theo giờ máy/Việt Nam) */
export function getCurrentMonthRange(): DateRangeValue {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const firstDay = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0);

  const fmt = (d: Date) => {
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  };

  return { from: fmt(firstDay), to: fmt(lastDay) };
}

/** Lấy khoảng ngày tháng trước */
export function getPreviousMonthRange(): DateRangeValue {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth() - 1;
  const firstDay = new Date(y, m, 1);
  const lastDay = new Date(y, m + 1, 0);

  const fmt = (d: Date) => {
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yy}-${mm}-${dd}`;
  };

  return { from: fmt(firstDay), to: fmt(lastDay) };
}

/** Hàm kiểm tra 1 ngày có nằm trong khoảng lọc không */
export function isDateInRange(
  dateStr: string | undefined | null,
  range: DateRangeValue
): boolean {
  if (!range.from && !range.to) return true;
  if (!dateStr) return false;

  // Chuẩn hóa về YYYY-MM-DD (hỗ trợ cả YYYY-MM-DD, ISO, hoặc DD/MM/YYYY)
  let normalized = String(dateStr).trim().slice(0, 10);
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(normalized)) {
    const [dd, mm, yyyy] = normalized.split("/");
    normalized = `${yyyy}-${mm}-${dd}`;
  }

  if (range.from && normalized < range.from) return false;
  if (range.to && normalized > range.to) return false;
  return true;
}

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  className?: string;
}

export default function DateRangeFilter({
  value,
  onChange,
  className = "",
}: DateRangeFilterProps) {
  const currentMonth = getCurrentMonthRange();
  const prevMonth = getPreviousMonthRange();

  const isCurrentMonth =
    value.from === currentMonth.from && value.to === currentMonth.to;
  const isPrevMonth =
    value.from === prevMonth.from && value.to === prevMonth.to;
  const isAll = !value.from && !value.to;

  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm ${className}`}
    >
      <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
        <Calendar className="h-4 w-4 text-emerald-600" />
        <span>Thời gian:</span>
      </div>

      {/* Chọn Từ ngày */}
      <input
        type="date"
        value={value.from}
        onChange={(e) => onChange({ ...value, from: e.target.value })}
        className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
      />
      <span className="text-slate-400">→</span>
      {/* Chọn Đến ngày */}
      <input
        type="date"
        value={value.to}
        onChange={(e) => onChange({ ...value, to: e.target.value })}
        className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
      />

      {/* Các nút chọn nhanh */}
      <div className="flex items-center gap-1.5 pl-1">
        <button
          type="button"
          onClick={() => onChange(currentMonth)}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            isCurrentMonth
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Tháng này
        </button>

        <button
          type="button"
          onClick={() => onChange(prevMonth)}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            isPrevMonth
              ? "bg-emerald-600 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Tháng trước
        </button>

        <button
          type="button"
          onClick={() => onChange({ from: "", to: "" })}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            isAll
              ? "bg-slate-800 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Tất cả
        </button>

        {!isCurrentMonth && (
          <button
            type="button"
            onClick={() => onChange(currentMonth)}
            title="Đặt lại về tháng hiện tại"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}