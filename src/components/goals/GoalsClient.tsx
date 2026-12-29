"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Target,
  Trash2,
  Edit3,
} from "lucide-react";

interface GoalItem {
  id: string;
  level: string;
  title: string;
  description: string;
  owner: string;
  target: string;
  start_date: string;
  due_date: string;
  progress: number;
  status: string;
  note: string;
}

const LEVELS = ["Tất cả", "Công ty", "Nhà máy", "Xưởng Urea", "Kíp 3"];

function getDeadlineState(item: GoalItem) {
  if (item.status === "COMPLETED" || item.progress >= 100) {
    return { key: "COMPLETED", label: "Hoàn thành", daysLeft: null };
  }
  if (!item.due_date) {
    return { key: "ON_TRACK", label: "Đang thực hiện", daysLeft: null };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(item.due_date + "T00:00:00");
  const diffDays = Math.ceil(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      key: "OVERDUE",
      label: `Quá hạn ${Math.abs(diffDays)} ngày`,
      daysLeft: diffDays,
    };
  }
  if (diffDays <= 7) {
    return {
      key: "DUE_SOON",
      label: diffDays === 0 ? "Đến hạn hôm nay" : `Còn ${diffDays} ngày`,
      daysLeft: diffDays,
    };
  }
  return {
    key: "ON_TRACK",
    label: `Còn ${diffDays} ngày`,
    daysLeft: diffDays,
  };
}

export function GoalsClient({ role }: { role: string }) {
  const isAdmin = role === "ADMIN";
  const [items, setItems] = useState<GoalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("Tất cả");
  const [openAdd, setOpenAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  const [updateItem, setUpdateItem] = useState<GoalItem | null>(null);
  const [updateForm, setUpdateForm] = useState({ progress: 0, note: "" });

  const [form, setForm] = useState({
    level: "Kíp 3",
    title: "",
    description: "",
    owner: "",
    target: "",
    start_date: new Date().toISOString().slice(0, 10),
    due_date: "",
    progress: 0,
    note: "",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/goals");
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

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenAdd(false);
      setForm({
        level: "Kíp 3",
        title: "",
        description: "",
        owner: "",
        target: "",
        start_date: new Date().toISOString().slice(0, 10),
        due_date: "",
        progress: 0,
        note: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickComplete(item: GoalItem) {
    if (!confirm(`Xác nhận đã hoàn thành mục tiêu "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch("/api/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          progress: 100,
          status: "COMPLETED",
          note: item.note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cập nhật thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  async function handleUpdateProgress(e: React.FormEvent) {
    e.preventDefault();
    if (!updateItem) return;
    setSaving(true);
    setError("");
    try {
      const progress = Number(updateForm.progress) || 0;
      const res = await fetch("/api/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: updateItem.id,
          progress,
          status:
            progress >= 100
              ? "COMPLETED"
              : progress > 0
              ? "IN_PROGRESS"
              : "NOT_STARTED",
          note: updateForm.note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cập nhật thất bại");
      setUpdateItem(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: GoalItem) {
    if (!confirm(`Xác nhận xóa mục tiêu "${item.title}"?`)) return;
    try {
      const res = await fetch(
        `/api/goals?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  // Thống kê tự động
  const enriched = items.map((it) => ({
    ...it,
    deadline: getDeadlineState(it),
  }));

  const stats = {
    total: enriched.length,
    completed: enriched.filter((i) => i.deadline.key === "COMPLETED").length,
    dueSoon: enriched.filter((i) => i.deadline.key === "DUE_SOON").length,
    overdue: enriched.filter((i) => i.deadline.key === "OVERDUE").length,
  };

  // Lọc và sắp xếp: ưu tiên Quá hạn -> Sắp đến hạn -> Đang thực hiện -> Hoàn thành
  const priority: Record<string, number> = {
    OVERDUE: 0,
    DUE_SOON: 1,
    ON_TRACK: 2,
    COMPLETED: 3,
  };

  const filtered = enriched
    .filter((it) => {
      const matchLevel = levelFilter === "Tất cả" || it.level === levelFilter;
      const q = search.toLowerCase();
      const matchText =
        it.title.toLowerCase().includes(q) ||
        it.owner.toLowerCase().includes(q) ||
        it.description.toLowerCase().includes(q);
      return matchLevel && matchText;
    })
    .sort((a, b) => priority[a.deadline.key] - priority[b.deadline.key]);

  return (
    <div className="space-y-4">
      {/* Thẻ thống kê */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Tổng mục tiêu</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#142D45]">
            <Target className="h-5 w-5 text-[#1D4562]" />
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <p className="text-xs font-medium text-emerald-700">Hoàn thành</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#21966B]">
            <CheckCircle2 className="h-5 w-5" />
            {stats.completed}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm">
          <p className="text-xs font-medium text-amber-700">Sắp đến hạn (≤7 ngày)</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-600">
            <Clock className="h-5 w-5" />
            {stats.dueSoon}
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50/60 p-4 shadow-sm">
          <p className="text-xs font-medium text-red-700">Quá hạn</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-red-600">
            <AlertTriangle className="h-5 w-5" />
            {stats.overdue}
          </p>
        </div>
      </div>

      {/* Bộ lọc cấp & tìm kiếm */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {LEVELS.map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevelFilter(lv)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                levelFilter === lv
                  ? "bg-[#142D45] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {lv}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mục tiêu, người phụ trách..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <button
            onClick={() => setOpenAdd(true)}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Thêm mục tiêu
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {/* Danh sách mục tiêu */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Đang tải danh sách mục tiêu...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Chưa có mục tiêu nào phù hợp. Bấm <strong>+ Thêm mục tiêu</strong> để bắt đầu.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((item) => {
            const d = item.deadline;
            const badgeClass =
              d.key === "COMPLETED"
                ? "bg-emerald-50 text-[#21966B] border-emerald-200"
                : d.key === "OVERDUE"
                ? "bg-red-50 text-red-600 border-red-200"
                : d.key === "DUE_SOON"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-sky-50 text-[#1D4562] border-sky-200";

            const barClass =
              d.key === "COMPLETED"
                ? "bg-[#21966B]"
                : d.key === "OVERDUE"
                ? "bg-red-500"
                : d.key === "DUE_SOON"
                ? "bg-amber-500"
                : "bg-[#1D4562]";

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
              >
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#142D45]">
                      {item.level}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                    >
                      {d.key === "OVERDUE" && <AlertTriangle className="h-3 w-3" />}
                      {d.key === "DUE_SOON" && <Clock className="h-3 w-3" />}
                      {d.key === "COMPLETED" && <CheckCircle2 className="h-3 w-3" />}
                      {d.label}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-[#142D45]">{item.title}</h3>
                  {item.description && (
                    <p className="mt-1 whitespace-pre-line text-xs text-slate-600">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
                    <div>
                      Phụ trách:{" "}
                      <strong className="text-slate-700">{item.owner || "—"}</strong>
                    </div>
                    <div>
                      Hạn chót:{" "}
                      <strong className="text-slate-700">
                        {item.due_date || "—"}
                      </strong>
                    </div>
                    {item.target && (
                      <div className="col-span-2">
                        Chỉ tiêu:{" "}
                        <strong className="text-slate-700">{item.target}</strong>
                      </div>
                    )}
                  </div>

                  {/* Thanh tiến độ */}
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs font-medium">
                      <span className="text-slate-500">Tiến độ</span>
                      <span className="text-[#142D45]">{item.progress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${barClass}`}
                        style={{ width: `${Math.min(100, Math.max(0, item.progress))}%` }}
                      />
                    </div>
                  </div>

                  {item.note && (
                    <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                      <strong>Ghi chú:</strong> {item.note}
                    </p>
                  )}
                </div>

                {/* Thao tác */}
                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  {d.key !== "COMPLETED" && (
                    <button
                      onClick={() => handleQuickComplete(item)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#21966B] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Xác nhận hoàn thành
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setUpdateItem(item);
                      setUpdateForm({
                        progress: item.progress,
                        note: item.note || "",
                      });
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#1D4562] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#142D45]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Cập nhật tiến độ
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
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Thêm mục tiêu */}
      {openAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm mục tiêu mới
              </h3>
              <button
                onClick={() => setOpenAdd(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Cấp mục tiêu *
                  </label>
                  <select
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option>Công ty</option>
                    <option>Nhà máy</option>
                    <option>Xưởng Urea</option>
                    <option>Kíp 3</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Người phụ trách *
                  </label>
                  <input
                    required
                    placeholder="VD: Nguyễn Quốc Sự"
                    value={form.owner}
                    onChange={(e) => setForm({ ...form, owner: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tên mục tiêu *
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
                  Mô tả chi tiết
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Chỉ tiêu / Kết quả kỳ vọng
                </label>
                <input
                  placeholder="VD: Hoàn thành 100% tiêu chuẩn CILT trước quý 1"
                  value={form.target}
                  onChange={(e) => setForm({ ...form, target: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ngày bắt đầu
                  </label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) =>
                      setForm({ ...form, start_date: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Hạn hoàn thành (Deadline) *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.due_date}
                    onChange={(e) =>
                      setForm({ ...form, due_date: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setOpenAdd(false)}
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
                  Lưu mục tiêu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cập nhật tiến độ */}
      {updateItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Cập nhật tiến độ
              </h3>
              <button
                onClick={() => setUpdateItem(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 rounded-lg bg-slate-50 p-3 text-xs font-medium text-[#142D45]">
              {updateItem.level} — {updateItem.title}
            </p>
            <form onSubmit={handleUpdateProgress} className="space-y-4 text-sm">
              <div>
                <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
                  <label>Tiến độ hoàn thành</label>
                  <span className="font-bold text-[#142D45]">
                    {updateForm.progress}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={updateForm.progress}
                  onChange={(e) =>
                    setUpdateForm({
                      ...updateForm,
                      progress: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#21966B]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Ghi chú cập nhật
                </label>
                <textarea
                  rows={2}
                  value={updateForm.note}
                  onChange={(e) =>
                    setUpdateForm({ ...updateForm, note: e.target.value })
                  }
                  placeholder="VD: Đã hoàn thành phần khảo sát, đang triển khai..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUpdateItem(null)}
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
                  Lưu cập nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}