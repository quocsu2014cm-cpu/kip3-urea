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
  Calendar,
} from "lucide-react";

interface OperationItem {
  id: string;
  activity_date: string;
  member_id: string;
  type_id: string;
  title: string;
  detail: string;
  result: string;
  raw_score: number;
  comment: string;
  approval_status: string;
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

function isDateInRange(dateStr: string, from: string, to: string) {
  if (!from && !to) return true;
  if (!dateStr) return false;
  let normalized = String(dateStr).trim().slice(0, 10);
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(normalized)) {
    const [dd, mm, yyyy] = normalized.split("/");
    normalized = `${yyyy}-${mm}-${dd}`;
  }
  if (from && normalized < from) return false;
  if (to && normalized > to) return false;
  return true;
}

export function OperationsClient({ role }: { role: string }) {
  const canReview = role === "ADMIN" || role === "MANAGER";
  const isAdmin = role === "ADMIN";

  const currentMonth = getMonthRange(0);
  const prevMonth = getMonthRange(-1);

  const [items, setItems] = useState<OperationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState(currentMonth.from);
  const [dateTo, setDateTo] = useState(currentMonth.to);
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // State cho pop-up Duyệt / Chấm điểm
  const [reviewItem, setReviewItem] = useState<OperationItem | null>(null);
  const [reviewForm, setReviewForm] = useState({
    raw_score: 0,
    comment: "",
    approval_status: "APPROVED" as "APPROVED" | "REJECTED" | "PENDING",
  });

  const [form, setForm] = useState({
    activity_date: new Date().toISOString().slice(0, 10),
    member_id: "",
    type_id: "Xử lý bất thường công nghệ",
    title: "",
    detail: "",
    result: "",
    raw_score: 0,
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/operations");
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
      const res = await fetch("/api/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          raw_score: Number(form.raw_score) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenModal(false);
      setForm({ ...form, title: "", detail: "", result: "", raw_score: 0 });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  function openReview(item: OperationItem) {
    setReviewItem(item);
    setReviewForm({
      raw_score: item.raw_score,
      comment: item.comment || "",
      approval_status:
        item.approval_status === "REJECTED" ? "REJECTED" : "APPROVED",
    });
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewItem) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/operations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reviewItem.id,
          raw_score: Number(reviewForm.raw_score) || 0,
          comment: reviewForm.comment,
          approval_status: reviewForm.approval_status,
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

  async function handleDelete(item: OperationItem) {
    if (!confirm(`Xác nhận xóa bản ghi "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(
        `/api/operations?id=${encodeURIComponent(item.id)}`,
        {
          method: "DELETE",
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  const isCurrentMonth =
    dateFrom === currentMonth.from && dateTo === currentMonth.to;
  const isPrevMonth = dateFrom === prevMonth.from && dateTo === prevMonth.to;
  const isAllDates = !dateFrom && !dateTo;

  const filtered = items.filter((it) => {
    const q = search.toLowerCase();
    const matchText =
      it.title.toLowerCase().includes(q) ||
      (it.detail || "").toLowerCase().includes(q) ||
      it.member_id.toLowerCase().includes(q) ||
      it.type_id.toLowerCase().includes(q);
    const matchStatus =
      statusFilter === "ALL" || it.approval_status === statusFilter;
    const matchDate = isDateInRange(it.activity_date, dateFrom, dateTo);
    return matchText && matchStatus && matchDate;
  });

  return (
    <div className="space-y-4">
      {/* Thanh công cụ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiêu đề, chi tiết, thành viên..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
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
          Thêm thành tích
        </button>
      </div>

      {/* Bộ lọc ngày tháng / giai đoạn (mặc định: tháng hiện tại) */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
        <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
          <Calendar className="h-4 w-4 text-[#21966B]" />
          <span>Thời gian:</span>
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

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {/* Bảng dữ liệu */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Ngày</th>
              <th className="px-4 py-3">Thành viên</th>
              <th className="px-4 py-3">Nhóm hoạt động</th>
              <th className="px-4 py-3">Tiêu đề</th>
              <th className="min-w-[200px] px-4 py-3">Nội dung chi tiết</th>
              <th className="px-4 py-3 text-center">Điểm</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              {canReview && (
                <th className="px-4 py-3 text-center">Thao tác</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td
                  colSpan={canReview ? 8 : 7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Đang tải dữ liệu từ Google Sheets...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={canReview ? 8 : 7}
                  className="px-4 py-8 text-center text-slate-500"
                >
                  Không có bản ghi phù hợp.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {item.activity_date}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#142D45]">
                    {item.member_id}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.type_id}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {item.title}
                    {item.comment && (
                      <p className="mt-0.5 text-xs font-normal text-slate-500">
                        Nhận xét: {item.comment}
                      </p>
                    )}
                  </td>
                  <td className="max-w-xs whitespace-pre-line px-4 py-3 text-xs text-slate-600">
                    {item.detail || (
                      <span className="italic text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-[#1D4562]">
                    {item.raw_score}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {item.approval_status === "APPROVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-[#21966B]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Đã duyệt
                      </span>
                    ) : item.approval_status === "REJECTED" ? (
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

      {/* Modal Thêm thành tích */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm thành tích vận hành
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
                    Ngày thực hiện *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.activity_date}
                    onChange={(e) =>
                      setForm({ ...form, activity_date: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Thành viên *
                  </label>
                  <input
                    required
                    placeholder="VD: Phan Văn Hoàng"
                    value={form.member_id}
                    onChange={(e) =>
                      setForm({ ...form, member_id: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nhóm hoạt động *
                </label>
                <select
                  value={form.type_id}
                  onChange={(e) =>
                    setForm({ ...form, type_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option>Xử lý bất thường công nghệ</option>
                  <option>Tối ưu thông số vận hành</option>
                  <option>Hỗ trợ khởi động / dừng xưởng</option>
                  <option>Phát hiện sớm sự cố thiết bị</option>
                  <option>Khác</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tiêu đề thành tích *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nội dung chi tiết
                </label>
                <textarea
                  rows={2}
                  value={form.detail}
                  onChange={(e) => setForm({ ...form, detail: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Kết quả thực hiện
                  </label>
                  <input
                    value={form.result}
                    onChange={(e) =>
                      setForm({ ...form, result: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Điểm tự đề xuất (0–100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.raw_score}
                    onChange={(e) =>
                      setForm({ ...form, raw_score: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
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

      {/* Modal Duyệt & Chấm điểm */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Duyệt &amp; Chấm điểm
              </h3>
              <button
                onClick={() => setReviewItem(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-3 space-y-1 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <p>
                <strong className="text-[#142D45]">{reviewItem.member_id}</strong>{" "}
                — {reviewItem.title}
              </p>
              {reviewItem.detail && (
                <p className="whitespace-pre-line text-slate-500">
                  <strong>Chi tiết:</strong> {reviewItem.detail}
                </p>
              )}
            </div>
            <form onSubmit={handleReviewSubmit} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Trạng thái duyệt
                </label>
                <select
                  value={reviewForm.approval_status}
                  onChange={(e) =>
                    setReviewForm({
                      ...reviewForm,
                      approval_status: e.target.value as
                        | "APPROVED"
                        | "REJECTED"
                        | "PENDING",
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="APPROVED">Đã duyệt (tính điểm)</option>
                  <option value="REJECTED">Từ chối (không tính điểm)</option>
                  <option value="PENDING">Chờ duyệt</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Điểm chính thức (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={reviewForm.raw_score}
                  onChange={(e) =>
                    setReviewForm({
                      ...reviewForm,
                      raw_score: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nhận xét đánh giá
                </label>
                <textarea
                  rows={2}
                  value={reviewForm.comment}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, comment: e.target.value })
                  }
                  placeholder="VD: Phát hiện kịp thời, đảm bảo an toàn thiết bị..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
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