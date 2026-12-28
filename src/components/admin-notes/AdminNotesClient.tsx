"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  Pin,
  Trash2,
  Pencil,
  StickyNote,
} from "lucide-react";

const CATEGORIES = ["Điều hành", "Nhân sự", "Thiết bị / AM", "An toàn", "Cá nhân"];

const CAT_BADGE: Record<string, string> = {
  "Điều hành": "bg-blue-50 text-[#1D4562]",
  "Nhân sự": "bg-purple-50 text-purple-700",
  "Thiết bị / AM": "bg-amber-50 text-[#D6A84B]",
  "An toàn": "bg-red-50 text-red-600",
  "Cá nhân": "bg-emerald-50 text-[#21966B]",
};

interface NoteItem {
  id: string;
  title: string;
  category: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export function AdminNotesClient() {
  const [items, setItems] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState<NoteItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    category: "Điều hành",
    content: "",
    is_pinned: false,
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin-notes");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tải được ghi chú");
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

  function openCreate() {
    setEditing(null);
    setForm({
      title: "",
      category: "Điều hành",
      content: "",
      is_pinned: false,
    });
    setOpenModal(true);
  }

  function openEdit(item: NoteItem) {
    setEditing(item);
    setForm({
      title: item.title,
      category: item.category,
      content: item.content,
      is_pinned: item.is_pinned,
    });
    setOpenModal(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/admin-notes", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { id: editing.id, ...form } : form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenModal(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function togglePin(item: NoteItem) {
    try {
      const res = await fetch("/api/admin-notes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, is_pinned: !item.is_pinned }),
      });
      if (!res.ok) throw new Error("Không ghim được ghi chú");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  async function handleDelete(item: NoteItem) {
    if (!confirm(`Xác nhận xóa ghi chú "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/admin-notes?id=${encodeURIComponent(item.id)}`, {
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
      it.content.toLowerCase().includes(q);
    const matchCat = catFilter === "ALL" || it.category === catFilter;
    return matchText && matchCat;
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
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">Tất cả nhãn</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={openCreate}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#21966B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm ghi chú
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Đang tải ghi chú...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <StickyNote className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p>
            Chưa có ghi chú nào. Bấm{" "}
            <span className="font-semibold text-[#21966B]">+ Thêm ghi chú</span>{" "}
            để lưu ghi chú nội bộ đầu tiên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-xl border p-4 shadow-sm transition hover:shadow ${
                item.is_pinned
                  ? "border-amber-200 bg-amber-50/40"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      CAT_BADGE[item.category] || CAT_BADGE["Điều hành"]
                    }`}
                  >
                    {item.category}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      onClick={() => togglePin(item)}
                      className={`cursor-pointer rounded p-1 hover:bg-slate-100 ${
                        item.is_pinned ? "text-[#D6A84B]" : "text-slate-400"
                      }`}
                      title={item.is_pinned ? "Bỏ ghim" : "Ghim lên đầu"}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => openEdit(item)}
                      className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#1D4562]"
                      title="Sửa"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      className="cursor-pointer rounded p-1 text-red-500 hover:bg-red-50"
                      title="Xóa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-[#142D45]">
                  {item.title}
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-xs text-slate-700">
                  {item.content}
                </p>
              </div>

              <p className="mt-3 border-t border-slate-100 pt-2 text-[10px] text-slate-400">
                Ngày tạo: {item.created_at}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Modal Thêm / Sửa ghi chú */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-base font-bold text-[#142D45]">
                {editing ? "Sửa ghi chú" : "Thêm ghi chú mới"}
              </h3>
              <button
                onClick={() => setOpenModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tiêu đề *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="VD: Lưu ý giao nhận ca đầu tháng"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Nhãn phân loại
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
                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.is_pinned}
                      onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300"
                    />
                    Ghim lên đầu
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nội dung *
                </label>
                <textarea
                  rows={5}
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  placeholder="Nhập nội dung ghi chú..."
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
                  {editing ? "Lưu thay đổi" : "Lưu ghi chú"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}