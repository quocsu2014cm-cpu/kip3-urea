"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  ClipboardCheck,
  Trash2,
  Award,
  Calendar,
} from "lucide-react";

const KIP3_MEMBERS = [
  "Nguyễn Quốc Sự",
  "Phan Văn Hoàng",
  "Lại Văn Chiến",
  "Nguyễn Đức Hiên",
  "Lê Hoàng Lăm",
  "Trần Khánh Ân",
  "Đặng Gia Bảo",
  "Tạ Ngọc Định",
  "Võ Minh Luân",
  "Nguyễn Ngọc Anh",
  "Lương Săn",
  "Huê Hoàng Việt",
];

interface RewardItem {
  id: string;
  period_type: "MONTH" | "QUARTER" | "YEAR";
  period_value: string;
  member_id: string;
  total_score: number;
  grade: "A1" | "A2" | "A3" | "B" | "C";
  reason: string;
  highlight: string;
  proposer_id: string;
  status: string;
}

const PERIOD_LABEL: Record<string, string> = {
  MONTH: "Tháng",
  QUARTER: "Quý",
  YEAR: "Năm",
};

const GRADE_STYLE: Record<string, string> = {
  A1: "bg-emerald-50 text-[#21966B] border-emerald-200",
  A2: "bg-blue-50 text-[#1D4562] border-blue-200",
  A3: "bg-amber-50 text-[#D6A84B] border-amber-200",
  B: "bg-slate-100 text-slate-700 border-slate-200",
  C: "bg-red-50 text-red-600 border-red-200",
};

function getMonthString(offset = 0) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function normalizeYearMonth(raw?: string): string {
  if (!raw) return "";
  const s = String(raw).trim();
  const iso = s.match(/^(\d{4})[-/](\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}`;
  const my = s.match(/^(\d{1,2})[-/](\d{4})$/);
  if (my) return `${my[2]}-${my[1].padStart(2, "0")}`;
  return "";
}

export function RewardsClient({ role }: { role: string }) {
  const canReview = role === "ADMIN" || role === "MANAGER";
  const isAdmin = role === "ADMIN";

  const currentMonth = getMonthString(0);
  const prevMonth = getMonthString(-1);

  const [items, setItems] = useState<RewardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [periodTypeFilter, setPeriodTypeFilter] = useState("ALL");
  const [monthFilter, setMonthFilter] = useState(currentMonth);
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [reviewItem, setReviewItem] = useState<RewardItem | null>(null);
  const [reviewForm, setReviewForm] = useState({
    total_score: 90,
    grade: "A1" as "A1" | "A2" | "A3" | "B" | "C",
    status: "APPROVED" as "APPROVED" | "REJECTED" | "PENDING",
  });

  const [form, setForm] = useState({
    period_type: "MONTH" as "MONTH" | "QUARTER" | "YEAR",
    period_value: currentMonth,
    member_id: "",
    total_score: 92,
    grade: "A1" as "A1" | "A2" | "A3" | "B" | "C",
    reason: "",
    highlight: "",
    proposer_id: "Nguyễn Quốc Sự",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/rewards");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tải được dữ liệu");
      setItems(data.items || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lỗi tải dữ liệu");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          total_score: Number(form.total_score) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenModal(false);
      setForm({
        ...form,
        member_id: "",
        reason: "",
        highlight: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  function openReview(item: RewardItem) {
    setReviewItem(item);
    setReviewForm({
      total_score: item.total_score,
      grade: item.grade,
      status: item.status === "REJECTED" ? "REJECTED" : "APPROVED",
    });
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewItem) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/rewards", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reviewItem.id,
          total_score: Number(reviewForm.total_score) || 0,
          grade: reviewForm.grade,
          status: reviewForm.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Duyệt thất bại");
      setReviewItem(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: RewardItem) {
    if (!confirm(`Xác nhận xóa khen thưởng của "${item.member_id}"?`)) return;
    setError("");
    try {
      const res = await fetch(
        `/api/rewards?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  const filtered = items.filter((it) => {
    const q = search.toLowerCase();
    const matchText =
      it.member_id.toLowerCase().includes(q) ||
      it.reason.toLowerCase().includes(q) ||
      it.period_value.toLowerCase().includes(q);
    const matchStatus = statusFilter === "ALL" || it.status === statusFilter;
    const matchPeriodType =
      periodTypeFilter === "ALL" || it.period_type === periodTypeFilter;
    const matchMonth =
      !monthFilter ||
      normalizeYearMonth(it.period_value) === monthFilter ||
      it.period_value.trim().startsWith(monthFilter);
    return matchText && matchStatus && matchPeriodType && matchMonth;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm thành viên, lý do, kỳ..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <select
            value={periodTypeFilter}
            onChange={(e) => setPeriodTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="ALL">Tất cả loại kỳ</option>
            <option value="MONTH">Tháng</option>
            <option value="QUARTER">Quý</option>
            <option value="YEAR">Năm</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Từ chối</option>
          </select>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Đề xuất khen thưởng
        </button>
      </div>

      {/* Bộ lọc kỳ / tháng (mặc định: tháng hiện tại) */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
          <Calendar className="h-4 w-4 text-[#21966B]" />
          <span>Kỳ khen thưởng:</span>
        </div>
        <input
          type="month"
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-[#1D4562] focus:outline-none"
        />
        <div className="flex items-center gap-1.5 pl-1">
          <button
            type="button"
            onClick={() => setMonthFilter(currentMonth)}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              monthFilter === currentMonth
                ? "bg-[#21966B] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tháng này
          </button>
          <button
            type="button"
            onClick={() => setMonthFilter(prevMonth)}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              monthFilter === prevMonth
                ? "bg-[#21966B] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tháng trước
          </button>
          <button
            type="button"
            onClick={() => setMonthFilter("")}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              !monthFilter
                ? "bg-[#142D45] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tất cả
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Kỳ</th>
              <th className="px-4 py-3">Thành viên</th>
              <th className="px-4 py-3">Lý do &amp; Thành tích nổi bật</th>
              <th className="px-4 py-3 text-center">Tổng điểm</th>
              <th className="px-4 py-3 text-center">Xếp loại</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              {canReview && <th className="px-4 py-3 text-center">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={canReview ? 7 : 6}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Đang tải dữ liệu từ Google Sheets...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={canReview ? 7 : 6}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Chưa có đề xuất khen thưởng nào trong kỳ này. Bấm{" "}
                  <span className="font-semibold text-[#21966B]">
                    + Đề xuất khen thưởng
                  </span>{" "}
                  để ghi nhận thành viên xuất sắc.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    <span className="font-medium text-[#142D45]">
                      {PERIOD_LABEL[item.period_type] || item.period_type}
                    </span>{" "}
                    {item.period_value}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#142D45]">
                    <span className="inline-flex items-center gap-1.5">
                      <Award className="h-4 w-4 text-[#D6A84B]" />
                      {item.member_id}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{item.reason}</p>
                    {item.highlight && (
                      <p className="mt-0.5 text-xs text-[#1D4562]">
                        Nổi bật: {item.highlight}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-[#1D4562]">
                    {item.total_score}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        GRADE_STYLE[item.grade] || GRADE_STYLE.B
                      }`}
                    >
                      {item.grade}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {item.status === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-[#21966B]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đã duyệt
                      </span>
                    ) : item.status === "REJECTED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600">
                        <XCircle className="h-3.5 w-3.5" /> Từ chối
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#D6A84B]">
                        <Clock className="h-3.5 w-3.5" /> Chờ duyệt
                      </span>
                    )}
                  </td>
                  {canReview && (
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openReview(item)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#1D4562] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#142D45]"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          Duyệt
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(item)}
                            className="cursor-pointer rounded-md p-1.5 text-red-500 hover:bg-red-50"
                            title="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Đề xuất khen thưởng */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Đề xuất khen thưởng
              </h3>
              <button
                onClick={() => setOpenModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Loại kỳ *
                  </label>
                  <select
                    value={form.period_type}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        period_type: e.target.value as
                          | "MONTH"
                          | "QUARTER"
                          | "YEAR",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="MONTH">Tháng</option>
                    <option value="QUARTER">Quý</option>
                    <option value="YEAR">Năm</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Giá trị kỳ * (VD: 2026-12)
                  </label>
                  <input
                    required
                    value={form.period_value}
                    onChange={(e) =>
                      setForm({ ...form, period_value: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Thành viên *
                  </label>
                  <select
                    required
                    value={form.member_id}
                    onChange={(e) =>
                      setForm({ ...form, member_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="">-- Chọn --</option>
                    {KIP3_MEMBERS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tổng điểm (0–100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.total_score}
                    onChange={(e) =>
                      setForm({ ...form, total_score: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Xếp loại
                  </label>
                  <select
                    value={form.grade}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        grade: e.target.value as "A1" | "A2" | "A3" | "B" | "C",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="A1">A1</option>
                    <option value="A2">A2</option>
                    <option value="A3">A3</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Lý do khen thưởng *
                </label>
                <input
                  required
                  placeholder="VD: Hoàn thành xuất sắc nhiệm vụ vận hành & AM tháng 12"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Thành tích nổi bật
                </label>
                <textarea
                  rows={2}
                  placeholder="VD: Phát hiện sớm bất thường rò van, đóng góp 2 ý tưởng cải tiến..."
                  value={form.highlight}
                  onChange={(e) =>
                    setForm({ ...form, highlight: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setOpenModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lưu lên Google Sheets
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Duyệt khen thưởng */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Duyệt khen thưởng
              </h3>
              <button
                onClick={() => setReviewItem(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <strong className="text-[#142D45]">{reviewItem.member_id}</strong>{" "}
              — {PERIOD_LABEL[reviewItem.period_type]} {reviewItem.period_value}
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Trạng thái duyệt
                </label>
                <select
                  value={reviewForm.status}
                  onChange={(e) =>
                    setReviewForm({
                      ...reviewForm,
                      status: e.target.value as
                        | "APPROVED"
                        | "REJECTED"
                        | "PENDING",
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="APPROVED">Đã duyệt</option>
                  <option value="REJECTED">Từ chối</option>
                  <option value="PENDING">Chờ duyệt</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tổng điểm (0–100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewForm.total_score}
                    onChange={(e) =>
                      setReviewForm({
                        ...reviewForm,
                        total_score: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Xếp loại
                  </label>
                  <select
                    value={reviewForm.grade}
                    onChange={(e) =>
                      setReviewForm({
                        ...reviewForm,
                        grade: e.target.value as "A1" | "A2" | "A3" | "B" | "C",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="A1">A1</option>
                    <option value="A2">A2</option>
                    <option value="A3">A3</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setReviewItem(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#1D4562] px-4 py-2 font-semibold text-white hover:bg-[#142D45] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Xác nhận lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}