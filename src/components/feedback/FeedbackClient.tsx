"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  CheckCircle2,
  Clock,
  MessageSquareReply,
  Trash2,
  MessageSquare,
} from "lucide-react";

const KIP3_MEMBERS = [
  "Ẩn danh",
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

const CATEGORIES = [
  "Vận hành / Thiết bị",
  "Đào tạo / Chấm điểm",
  "An toàn / Môi trường làm việc",
  "Đoàn thể / Đời sống Kíp",
  "Góp ý ứng dụng web",
  "Khác",
];

interface FeedbackItem {
  id: string;
  feedback_date: string;
  sender: string;
  category: string;
  title: string;
  content: string;
  reply: string;
  status: "PENDING" | "IN_REVIEW" | "RESOLVED";
}

export function FeedbackClient({ role }: { role: string }) {
  const canReply = role === "ADMIN" || role === "MANAGER";
  const isAdmin = role === "ADMIN";

  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [replyItem, setReplyItem] = useState<FeedbackItem | null>(null);
  const [replyForm, setReplyForm] = useState({
    reply: "",
    status: "RESOLVED" as "PENDING" | "IN_REVIEW" | "RESOLVED",
  });

  const [form, setForm] = useState({
    feedback_date: new Date().toISOString().slice(0, 10),
    sender: "Ẩn danh",
    category: "Vận hành / Thiết bị",
    title: "",
    content: "",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/feedback");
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
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gửi ý kiến thất bại");
      setOpenModal(false);
      setForm({
        ...form,
        sender: "Ẩn danh",
        title: "",
        content: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  function openReply(item: FeedbackItem) {
    setReplyItem(item);
    setReplyForm({
      reply: item.reply || "",
      status: item.status === "PENDING" ? "RESOLVED" : item.status,
    });
  }

  async function handleReplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!replyItem) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: replyItem.id,
          reply: replyForm.reply,
          status: replyForm.status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cập nhật thất bại");
      setReplyItem(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: FeedbackItem) {
    if (!confirm(`Xác nhận xóa ý kiến "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/feedback?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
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
      it.title.toLowerCase().includes(q) ||
      it.content.toLowerCase().includes(q) ||
      it.sender.toLowerCase().includes(q) ||
      it.category.toLowerCase().includes(q);
    const matchStatus = statusFilter === "ALL" || it.status === statusFilter;
    return matchText && matchStatus;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiêu đề, nội dung..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING">Chờ phản hồi</option>
            <option value="IN_REVIEW">Đã tiếp nhận</option>
            <option value="RESOLVED">Đã xử lý</option>
          </select>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#21966B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Gửi ý kiến
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Đang tải danh sách ý kiến...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <MessageSquare className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p>
            Chưa có ý kiến nào. Bấm{" "}
            <span className="font-semibold text-[#21966B]">+ Gửi ý kiến</span>{" "}
            để đóng góp cho Kíp 3 – Urea.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {item.category}
                    </span>
                    {item.status === "RESOLVED" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-[#21966B]">
                        <CheckCircle2 className="h-3 w-3" /> Đã xử lý
                      </span>
                    ) : item.status === "IN_REVIEW" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-[#1D4562]">
                        <Clock className="h-3 w-3" /> Đã tiếp nhận
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-[#D6A84B]">
                        <Clock className="h-3 w-3" /> Chờ phản hồi
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-bold text-[#142D45]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Người gửi: <span className="font-medium text-slate-700">{item.sender}</span> • {item.feedback_date}
                  </p>
                </div>

                {canReply && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openReply(item)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#1D4562] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#142D45]"
                    >
                      <MessageSquareReply className="h-3.5 w-3.5" />
                      Phản hồi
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
                )}
              </div>

              <p className="mt-2.5 whitespace-pre-line text-sm text-slate-700">
                {item.content}
              </p>

              {item.reply && (
                <div className="mt-3 rounded-lg border border-emerald-100 bg-emerald-50/50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-[#21966B]">
                    Phản hồi từ Ban quản lý Kíp 3
                  </p>
                  <p className="mt-1 whitespace-pre-line text-xs text-slate-700">
                    {item.reply}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal Gửi ý kiến */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-base font-bold text-[#142D45]">
                Gửi ý kiến phản hồi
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
                    Người gửi
                  </label>
                  <select
                    value={form.sender}
                    onChange={(e) => setForm({ ...form, sender: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {KIP3_MEMBERS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ngày gửi *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.feedback_date}
                    onChange={(e) => setForm({ ...form, feedback_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Chủ đề *
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tiêu đề *
                </label>
                <input
                  required
                  placeholder="VD: Đề xuất bổ sung dụng cụ vệ sinh khu vực..."
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nội dung chi tiết *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Nhập ý kiến, đề xuất hoặc phản ánh..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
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
                  Gửi ý kiến
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Phản hồi của Admin / Manager */}
      {replyItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-base font-bold text-[#142D45]">
                Phản hồi ý kiến
              </h3>
              <button
                onClick={() => setReplyItem(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
              <strong className="text-[#142D45]">{replyItem.title}</strong> ({replyItem.sender})
            </p>
            <form onSubmit={handleReplySubmit} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Trạng thái xử lý
                </label>
                <select
                  value={replyForm.status}
                  onChange={(e) =>
                    setReplyForm({
                      ...replyForm,
                      status: e.target.value as "PENDING" | "IN_REVIEW" | "RESOLVED",
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="PENDING">Chờ phản hồi</option>
                  <option value="IN_REVIEW">Đã tiếp nhận (đang xử lý)</option>
                  <option value="RESOLVED">Đã xử lý</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nội dung phản hồi
                </label>
                <textarea
                  rows={3}
                  value={replyForm.reply}
                  onChange={(e) =>
                    setReplyForm({ ...replyForm, reply: e.target.value })
                  }
                  placeholder="Nhập hướng giải quyết hoặc lời phản hồi..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReplyItem(null)}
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
                  Lưu phản hồi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}