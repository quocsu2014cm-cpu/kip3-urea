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

interface IdeaItem {
  id: string;
  proposer_id: string;
  proposed_date: string;
  title: string;
  problem: string;
  solution: string;
  expected_impact: string;
  actual_impact: string;
  impl_status: string;
  score: number;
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

export function IdeasClient({ role }: { role: string }) {
  const canReview = role === "ADMIN" || role === "MANAGER";
  const isAdmin = role === "ADMIN";

  const currentMonth = getMonthRange(0);
  const prevMonth = getMonthRange(-1);

  const [items, setItems] = useState<IdeaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState(currentMonth.from);
  const [dateTo, setDateTo] = useState(currentMonth.to);
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [reviewItem, setReviewItem] = useState<IdeaItem | null>(null);
  const [reviewForm, setReviewForm] = useState({
    score: 0,
    actual_impact: "",
    impl_status: "Đã áp dụng",
    approval_status: "APPROVED" as "APPROVED" | "REJECTED" | "PENDING",
  });

  const [form, setForm] = useState({
    proposer_id: "",
    proposed_date: new Date().toISOString().slice(0, 10),
    title: "",
    problem: "",
    solution: "",
    expected_impact: "",
    impl_status: "Đề xuất mới",
    score: 0,
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/ideas");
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
      const res = await fetch("/api/ideas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          score: Number(form.score) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenModal(false);
      setForm({
        ...form,
        proposer_id: "",
        title: "",
        problem: "",
        solution: "",
        expected_impact: "",
        score: 0,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  function openReview(item: IdeaItem) {
    setReviewItem(item);
    setReviewForm({
      score: item.score,
      actual_impact: item.actual_impact || "",
      impl_status: item.impl_status || "Đã áp dụng",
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
      const res = await fetch("/api/ideas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reviewItem.id,
          score: Number(reviewForm.score) || 0,
          actual_impact: reviewForm.actual_impact,
          impl_status: reviewForm.impl_status,
          approval_status: reviewForm.approval_status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Đánh giá thất bại");
      setReviewItem(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: IdeaItem) {
    if (!confirm(`Xác nhận xóa ý tưởng "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/ideas?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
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
      it.proposer_id.toLowerCase().includes(q) ||
      it.solution.toLowerCase().includes(q) ||
      it.problem.toLowerCase().includes(q);
    const matchStatus =
      statusFilter === "ALL" || it.approval_status === statusFilter;
    const matchDate = isDateInRange(it.proposed_date, dateFrom, dateTo);
    return matchText && matchStatus && matchDate;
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
              placeholder="Tìm ý tưởng, thành viên..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">Chờ đánh giá</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Không áp dụng / Từ chối</option>
          </select>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Ghi nhận ý tưởng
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

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Ngày ghi nhận</th>
              <th className="px-4 py-3">Thành viên</th>
              <th className="px-4 py-3">Ý tưởng nổi trội &amp; Hiệu quả</th>
              <th className="px-4 py-3 text-center">Tình trạng áp dụng</th>
              <th className="px-4 py-3 text-center">Điểm</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              {canReview && <th className="px-4 py-3 text-center">Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={canReview ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Đang tải dữ liệu từ Google Sheets...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={canReview ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                  Chưa có ý tưởng nào trong khoảng thời gian này. Bấm{" "}
                  <span className="font-semibold text-[#21966B]">+ Ghi nhận ý tưởng</span>{" "}
                  để thêm ý tưởng nổi trội trong tháng.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {item.proposed_date}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#142D45]">
                    {item.proposer_id}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{item.title}</p>
                    {item.solution && (
                      <p className="text-xs text-slate-500">Giải pháp: {item.solution}</p>
                    )}
                    {item.actual_impact && (
                      <p className="mt-0.5 text-xs text-[#1D4562]">
                        Đánh giá: {item.actual_impact}
                      </p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center text-xs text-slate-600">
                    {item.impl_status}
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-[#1D4562]">
                    {item.score}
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
                        <Clock className="h-3.5 w-3.5" /> Chờ đánh giá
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
                          Chấm điểm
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

      {/* Modal Ghi nhận ý tưởng */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Ghi nhận ý tưởng nổi trội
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
                    Thành viên đề xuất *
                  </label>
                  <select
                    required
                    value={form.proposer_id}
                    onChange={(e) => setForm({ ...form, proposer_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="">-- Chọn thành viên --</option>
                    {KIP3_MEMBERS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ngày ghi nhận *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.proposed_date}
                    onChange={(e) => setForm({ ...form, proposed_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tên ý tưởng / Sáng kiến *
                </label>
                <input
                  required
                  placeholder="VD: Cải tiến che chắn giảm bám bụi khu vực..."
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Vấn đề / Bất cập hiện tại
                </label>
                <input
                  value={form.problem}
                  onChange={(e) => setForm({ ...form, problem: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Giải pháp đề xuất
                </label>
                <textarea
                  rows={2}
                  value={form.solution}
                  onChange={(e) => setForm({ ...form, solution: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Hiệu quả dự kiến
                  </label>
                  <input
                    placeholder="VD: Tiết kiệm thời gian vệ sinh..."
                    value={form.expected_impact}
                    onChange={(e) => setForm({ ...form, expected_impact: e.target.value })}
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
                    value={form.score}
                    onChange={(e) => setForm({ ...form, score: Number(e.target.value) })}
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

      {/* Modal Đánh giá & Chấm điểm */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Đánh giá &amp; Chấm điểm ý tưởng
              </h3>
              <button
                onClick={() => setReviewItem(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <strong className="text-[#142D45]">{reviewItem.proposer_id}</strong> —{" "}
              {reviewItem.title}
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    <option value="REJECTED">Từ chối</option>
                    <option value="PENDING">Chờ đánh giá</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tình trạng áp dụng
                  </label>
                  <select
                    value={reviewForm.impl_status}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, impl_status: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option>Đề xuất mới</option>
                    <option>Đang thử nghiệm</option>
                    <option>Đã áp dụng</option>
                    <option>Lưu tham khảo</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Điểm chính thức (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={reviewForm.score}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, score: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nhận xét / Đánh giá hiệu quả thực tế
                </label>
                <textarea
                  rows={2}
                  value={reviewForm.actual_impact}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, actual_impact: e.target.value })
                  }
                  placeholder="VD: Ý tưởng thiết thực, mang lại hiệu quả rõ rệt..."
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