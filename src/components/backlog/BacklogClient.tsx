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
  ClipboardList,
  Trash2,
  Edit3,
} from "lucide-react";

interface BacklogItem {
  id: string;
  code: string;
  title: string;
  category: string;
  priority: string;
  owner: string;
  reported_date: string;
  due_date: string;
  status: string;
  note: string;
  maintenance_type: string;
}

const CATEGORIES = ["Tất cả", "Thiết bị", "Công nghệ", "An toàn", "Khác"];
const MAINT_TYPES = ["Online", "Offline", "VSTH", "BDTT", "Khác"];
const STATUS_LABELS: Record<string, string> = {
  OPEN: "Chưa xử lý",
  IN_PROGRESS: "Đang xử lý",
  CLOSED: "Đã đóng",
};

export function BacklogClient({ role }: { role: string }) {
  const isAdmin = role === "ADMIN";
  const [items, setItems] = useState<BacklogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Tất cả");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [maintFilter, setMaintFilter] = useState("ALL");

  const [openAdd, setOpenAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updateItem, setUpdateItem] = useState<BacklogItem | null>(null);
  const [updateForm, setUpdateForm] = useState({
    status: "OPEN",
    maintenance_type: "Online",
    note: "",
  });

  const [form, setForm] = useState({
    code: "",
    title: "",
    category: "Thiết bị",
    priority: "Trung bình",
    maintenance_type: "Online",
    owner: "",
    reported_date: new Date().toISOString().slice(0, 10),
    due_date: "",
    status: "OPEN",
    note: "",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/backlog");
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
      const res = await fetch("/api/backlog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenAdd(false);
      setForm({
        code: "",
        title: "",
        category: "Thiết bị",
        priority: "Trung bình",
        maintenance_type: "Online",
        owner: "",
        reported_date: new Date().toISOString().slice(0, 10),
        due_date: "",
        status: "OPEN",
        note: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!updateItem) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/backlog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: updateItem.id,
          status: updateForm.status,
          maintenance_type: updateForm.maintenance_type,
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

  async function handleQuickClose(item: BacklogItem) {
    if (!confirm(`Xác nhận đã xử lý xong tồn đọng "${item.title}"?`)) return;
    try {
      const res = await fetch("/api/backlog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          status: "CLOSED",
          maintenance_type: item.maintenance_type,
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

  async function handleDelete(item: BacklogItem) {
    if (!confirm(`Xác nhận xóa tồn đọng "${item.title}"?`)) return;
    try {
      const res = await fetch(
        `/api/backlog?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  const stats = {
    total: items.length,
    open: items.filter((i) => i.status === "OPEN").length,
    inProgress: items.filter((i) => i.status === "IN_PROGRESS").length,
    closed: items.filter((i) => i.status === "CLOSED").length,
  };

  const q = search.trim().toLowerCase();
  const filtered = items.filter((it) => {
    const matchCat = catFilter === "Tất cả" || it.category === catFilter;
    const matchStatus = statusFilter === "ALL" || it.status === statusFilter;
    const matchMaint =
      maintFilter === "ALL" || (it.maintenance_type || "") === maintFilter;
    const matchQ =
      !q ||
      it.code.toLowerCase().includes(q) ||
      it.title.toLowerCase().includes(q) ||
      it.owner.toLowerCase().includes(q) ||
      (it.maintenance_type || "").toLowerCase().includes(q);
    return matchCat && matchStatus && matchMaint && matchQ;
  });

  function getMaintBadgeClass(type: string) {
    if (type === "Online") return "bg-emerald-50 text-[#21966B] border-emerald-200";
    if (type === "Offline") return "bg-purple-50 text-purple-700 border-purple-200";
    if (type === "VSTH") return "bg-sky-50 text-[#1D4562] border-sky-200";
    if (type === "BDTT") return "bg-purple-50 text-purple-700 border-purple-200";
    if (type === "Khác") return "bg-slate-100 text-slate-600 border-slate-200";
    return "text-slate-400";
  }

  return (
    <div className="space-y-4">
      {/* Thẻ thống kê */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Tổng tồn đọng</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#142D45]">
            <ClipboardList className="h-5 w-5 text-[#1D4562]" />
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50/60 p-4 shadow-sm">
          <p className="text-xs font-medium text-red-700">Chưa xử lý</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-red-600">
            <AlertTriangle className="h-5 w-5" />
            {stats.open}
          </p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm">
          <p className="text-xs font-medium text-amber-700">Đang xử lý</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-600">
            <Clock className="h-5 w-5" />
            {stats.inProgress}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
          <p className="text-xs font-medium text-emerald-700">Đã đóng</p>
          <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#21966B]">
            <CheckCircle2 className="h-5 w-5" />
            {stats.closed}
          </p>
        </div>
      </div>

      {/* Bộ lọc */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                catFilter === c
                  ? "bg-[#142D45] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {c}
            </button>
          ))}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1D4562] focus:outline-none"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="OPEN">Chưa xử lý</option>
            <option value="IN_PROGRESS">Đang xử lý</option>
            <option value="CLOSED">Đã đóng</option>
          </select>
          <select
            value={maintFilter}
            onChange={(e) => setMaintFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-[#1D4562] focus:outline-none"
          >
            <option value="ALL">Mọi đợt BD</option>
            {MAINT_TYPES.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã TB, nội dung, phụ trách..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <button
            onClick={() => setOpenAdd(true)}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Thêm tồn đọng
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {/* Bảng danh sách */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
            Đang tải danh sách tồn đọng...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Chưa có tồn đọng nào phù hợp. Bấm <strong>+ Thêm tồn đọng</strong> để ghi nhận mới.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-600">
                <tr>
                  <th className="w-[11%] border-b border-slate-200 px-3 py-2.5">Mã TB / VT</th>
                  <th className="w-[26%] border-b border-slate-200 px-3 py-2.5">Nội dung tồn đọng</th>
                  <th className="w-[12%] border-b border-slate-200 px-3 py-2.5">Phân loại / Mức độ</th>
                  <th className="w-[11%] border-b border-slate-200 px-3 py-2.5">Thực hiện bảo dưỡng</th>
                  <th className="w-[11%] border-b border-slate-200 px-3 py-2.5">Phụ trách</th>
                  <th className="w-[11%] border-b border-slate-200 px-3 py-2.5">Ngày / Hạn</th>
                  <th className="w-[10%] border-b border-slate-200 px-3 py-2.5">Trạng thái</th>
                  <th className="w-[8%] border-b border-slate-200 px-3 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((it) => {
                  const stClass =
                    it.status === "CLOSED"
                      ? "bg-emerald-50 text-[#21966B] border-emerald-200"
                      : it.status === "IN_PROGRESS"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-red-50 text-red-600 border-red-200";
                  const prClass =
                    it.priority === "Cao"
                      ? "text-red-600 font-bold"
                      : it.priority === "Thấp"
                      ? "text-slate-500"
                      : "text-amber-600 font-semibold";
                  return (
                    <tr key={it.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 align-top font-bold text-[#142D45]">
                        {it.code || "—"}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <p className="font-semibold text-slate-800">{it.title}</p>
                        {it.note && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Ghi chú: {it.note}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <div>{it.category}</div>
                        <div className={`text-[11px] ${prClass}`}>
                          Mức: {it.priority}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        {it.maintenance_type ? (
                          <span
                            className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getMaintBadgeClass(
                              it.maintenance_type
                            )}`}
                          >
                            {it.maintenance_type}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-top text-slate-700">
                        {it.owner || "—"}
                      </td>
                      <td className="px-3 py-2.5 align-top text-[11px] text-slate-600">
                        <div>PH: {it.reported_date || "—"}</div>
                        <div>Hạn: {it.due_date || "—"}</div>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <span
                          className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${stClass}`}
                        >
                          {STATUS_LABELS[it.status] || it.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {it.status !== "CLOSED" && (
                            <button
                              onClick={() => handleQuickClose(it)}
                              className="cursor-pointer rounded bg-[#21966B] p-1 text-white hover:bg-emerald-700"
                              title="Đóng tồn đọng"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setUpdateItem(it);
                              setUpdateForm({
                                status: it.status,
                                maintenance_type: it.maintenance_type || "Online",
                                note: it.note || "",
                              });
                            }}
                            className="cursor-pointer rounded bg-[#1D4562] p-1 text-white hover:bg-[#142D45]"
                            title="Cập nhật"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(it)}
                              className="cursor-pointer rounded p-1 text-red-500 hover:bg-red-50"
                              title="Xóa"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Thêm tồn đọng */}
      {openAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm tồn đọng mới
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
                    Mã thiết bị / Vị trí *
                  </label>
                  <input
                    required
                    placeholder="VD: P-06102A, E-06101..."
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Người phụ trách / Bộ phận
                  </label>
                  <input
                    placeholder="VD: Bảo dưỡng / Kíp 3"
                    value={form.owner}
                    onChange={(e) => setForm({ ...form, owner: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nội dung tồn đọng *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Phân loại
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option>Thiết bị</option>
                    <option>Công nghệ</option>
                    <option>An toàn</option>
                    <option>Khác</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Mức độ ưu tiên
                  </label>
                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({ ...form, priority: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option>Cao</option>
                    <option>Trung bình</option>
                    <option>Thấp</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Thực hiện bảo dưỡng
                  </label>
                  <select
                    value={form.maintenance_type}
                    onChange={(e) =>
                      setForm({ ...form, maintenance_type: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {MAINT_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ngày phát hiện
                  </label>
                  <input
                    type="date"
                    value={form.reported_date}
                    onChange={(e) =>
                      setForm({ ...form, reported_date: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Hạn xử lý
                  </label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) =>
                      setForm({ ...form, due_date: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Ghi chú
                </label>
                <input
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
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
                  Lưu tồn đọng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Cập nhật trạng thái */}
      {updateItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Cập nhật tồn đọng
              </h3>
              <button
                onClick={() => setUpdateItem(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 rounded-lg bg-slate-50 p-3 text-xs font-medium text-[#142D45]">
              {updateItem.code} — {updateItem.title}
            </p>
            <form onSubmit={handleUpdate} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Trạng thái
                  </label>
                  <select
                    value={updateForm.status}
                    onChange={(e) =>
                      setUpdateForm({ ...updateForm, status: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="OPEN">Chưa xử lý</option>
                    <option value="IN_PROGRESS">Đang xử lý</option>
                    <option value="CLOSED">Đã đóng</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Thực hiện bảo dưỡng
                  </label>
                  <select
                    value={updateForm.maintenance_type}
                    onChange={(e) =>
                      setUpdateForm({
                        ...updateForm,
                        maintenance_type: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {MAINT_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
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