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
  ListTree,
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
  parent_id?: string;
  sort_order?: string | number;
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

  // Modal bảng xem mục tiêu con của một mục tiêu lớn
  const [viewingRootId, setViewingRootId] = useState<string | null>(null);
  const [parentInfo, setParentInfo] = useState<{ id: string; title: string } | null>(null);

  const [updateItem, setUpdateItem] = useState<GoalItem | null>(null);
  const [updateForm, setUpdateForm] = useState({
    progress: 0,
    note: "",
    sort_order: "",
  });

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
    parent_id: "",
    sort_order: "",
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

  function openAddRoot() {
    setParentInfo(null);
    setForm({
      level: levelFilter !== "Tất cả" ? levelFilter : "Kíp 3",
      title: "",
      description: "",
      owner: "",
      target: "",
      start_date: new Date().toISOString().slice(0, 10),
      due_date: "",
      progress: 0,
      note: "",
      parent_id: "",
      sort_order: "",
    });
    setOpenAdd(true);
  }

  function openAddChild(parent: GoalItem) {
    setParentInfo({ id: parent.id, title: parent.title });
    setForm({
      level: parent.level,
      title: "",
      description: "",
      owner: parent.owner || "",
      target: "",
      start_date: new Date().toISOString().slice(0, 10),
      due_date: parent.due_date || "",
      progress: 0,
      note: "",
      parent_id: parent.id,
      sort_order: "",
    });
    setOpenAdd(true);
  }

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
          sort_order: updateForm.sort_order,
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
      if (viewingRootId === item.id) setViewingRootId(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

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

  const priority: Record<string, number> = {
    OVERDUE: 0,
    DUE_SOON: 1,
    ON_TRACK: 2,
    COMPLETED: 3,
  };

  // Hàm sắp xếp ưu tiên theo sort_order (nhỏ đứng trước), nếu bằng hoặc trống thì theo mức độ gấp
  const sortByOrder = (
    a: (typeof enriched)[number],
    b: (typeof enriched)[number]
  ) => {
    const oa =
      a.sort_order !== undefined && a.sort_order !== "" && !isNaN(Number(a.sort_order))
        ? Number(a.sort_order)
        : 9999;
    const ob =
      b.sort_order !== undefined && b.sort_order !== "" && !isNaN(Number(b.sort_order))
        ? Number(b.sort_order)
        : 9999;
    if (oa !== ob) return oa - ob;
    return priority[a.deadline.key] - priority[b.deadline.key];
  };

  // Nhóm các mục tiêu con theo parent_id
  const childrenMap: Record<string, typeof enriched> = {};
  enriched.forEach((it) => {
    const pid = it.parent_id || "";
    if (pid) {
      if (!childrenMap[pid]) childrenMap[pid] = [];
      childrenMap[pid].push(it);
    }
  });

  // Đếm tổng số mục tiêu con nhiều cấp
  function countDescendants(id: string): number {
    const kids = childrenMap[id] || [];
    return kids.reduce((sum, k) => sum + 1 + countDescendants(k.id), 0);
  }

  // Làm phẳng cây mục tiêu con để hiển thị dạng bảng có thụt lề
  function flattenDescendants(
    parentId: string,
    depth = 1
  ): Array<{ item: (typeof enriched)[number]; depth: number }> {
    const kids = [...(childrenMap[parentId] || [])].sort(sortByOrder);
    const result: Array<{ item: (typeof enriched)[number]; depth: number }> = [];
    for (const k of kids) {
      result.push({ item: k, depth });
      result.push(...flattenDescendants(k.id, depth + 1));
    }
    return result;
  }

  // Lọc mục tiêu gốc (không có parent_id)
  const q = search.trim().toLowerCase();
  const rootItems = enriched
    .filter((it) => {
      if (it.parent_id) return false;
      const matchLevel = levelFilter === "Tất cả" || it.level === levelFilter;
      if (!q) return matchLevel;
      const matchSelf =
        it.title.toLowerCase().includes(q) ||
        it.owner.toLowerCase().includes(q) ||
        it.description.toLowerCase().includes(q);
      return matchLevel && matchSelf;
    })
    .sort(sortByOrder);

  const viewingRoot = viewingRootId
    ? enriched.find((i) => i.id === viewingRootId) || null
    : null;
  const viewingRows = viewingRoot ? flattenDescendants(viewingRoot.id, 1) : [];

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
            onClick={openAddRoot}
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

      {/* Danh sách thẻ mục tiêu lớn */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Đang tải danh sách mục tiêu...
        </div>
      ) : rootItems.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
          Chưa có mục tiêu nào phù hợp. Bấm <strong>+ Thêm mục tiêu</strong> để bắt đầu.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rootItems.map((item) => {
            const d = item.deadline;
            const totalKids = countDescendants(item.id);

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
                    <div className="flex items-center gap-2">
                      {item.sort_order !== undefined && item.sort_order !== "" && (
                        <span className="rounded-md bg-[#142D45] px-1.5 py-0.5 text-[11px] font-bold text-white">
                          #{item.sort_order}
                        </span>
                      )}
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#142D45]">
                        {item.level}
                      </span>
                      <button
                        type="button"
                        onClick={() => setViewingRootId(item.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#1D4562] hover:bg-sky-100"
                      >
                        <ListTree className="h-3 w-3" />
                        {totalKids > 0
                          ? `Xem bảng (${totalKids} mục con)`
                          : "Mở bảng chi tiết"}
                      </button>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                    >
                      {d.key === "OVERDUE" && <AlertTriangle className="h-3 w-3" />}
                      {d.key === "DUE_SOON" && <Clock className="h-3 w-3" />}
                      {d.key === "COMPLETED" && <CheckCircle2 className="h-3 w-3" />}
                      {d.label}
                    </span>
                  </div>

                  <h3
                    onClick={() => setViewingRootId(item.id)}
                    className="cursor-pointer text-sm font-bold text-[#142D45] hover:text-[#1D4562] hover:underline"
                    title="Bấm để mở bảng mục tiêu con"
                  >
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-1 line-clamp-2 whitespace-pre-line text-xs text-slate-600">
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
                      <strong className="text-slate-700">{item.due_date || "—"}</strong>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[11px] font-medium">
                      <span className="text-slate-500">Tiến độ</span>
                      <span className="text-[#142D45]">{item.progress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className={`h-full rounded-full transition-all ${barClass}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, item.progress))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openAddChild(item)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#21966B] bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#21966B] hover:bg-emerald-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Thêm mục tiêu nhỏ
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {d.key !== "COMPLETED" && (
                      <button
                        onClick={() => handleQuickComplete(item)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#21966B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Hoàn thành
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setUpdateItem(item);
                        setUpdateForm({
                          progress: item.progress,
                          note: item.note || "",
                          sort_order:
                            item.sort_order !== undefined ? String(item.sort_order) : "",
                        });
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#1D4562] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#142D45]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Tiến độ / STT
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => handleDelete(item)}
                        className="cursor-pointer rounded-md p-1 text-red-500 hover:bg-red-50"
                        title="Xóa"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Bảng chi tiết các mục tiêu nhỏ / mục tiêu con */}
      {viewingRoot && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-3 sm:p-6">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#142D45]">
                    {viewingRoot.level}
                  </span>
                  <span className="text-xs text-slate-500">
                    Bảng chi tiết mục tiêu con ({viewingRows.length} mục)
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#142D45]">
                  {viewingRoot.title}
                </h2>
                {viewingRoot.description && (
                  <p className="mt-0.5 text-xs text-slate-600">
                    {viewingRoot.description}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAddChild(viewingRoot)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#21966B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm mục tiêu nhỏ
                </button>
                <button
                  type="button"
                  onClick={() => setViewingRootId(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  title="Đóng bảng"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-5">
              {viewingRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
                  Chưa có mục tiêu nhỏ nào bên trong. Bấm{" "}
                  <strong>+ Thêm mục tiêu nhỏ</strong> ở góc trên để tạo.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full table-fixed border-collapse text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-600">
                      <tr>
                        <th className="w-[50%] border-b border-slate-200 px-3 py-2.5">
                          Mục tiêu nhỏ / Mục tiêu con
                        </th>
                        <th className="w-[18%] border-b border-slate-200 px-3 py-2.5">
                          Phụ trách
                        </th>
                        <th className="w-[11%] border-b border-slate-200 px-3 py-2.5 whitespace-nowrap">
                          Hạn chót
                        </th>
                        <th className="w-[10%] border-b border-slate-200 px-3 py-2.5 whitespace-nowrap">
                          Tiến độ
                        </th>
                        <th className="w-[11%] border-b border-slate-200 px-3 py-2.5 text-right whitespace-nowrap">
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {viewingRows.map(({ item: sub, depth }) => {
                        const sd = sub.deadline;
                        const sBadge =
                          sd.key === "COMPLETED"
                            ? "text-[#21966B] bg-emerald-50 border-emerald-200"
                            : sd.key === "OVERDUE"
                            ? "text-red-600 bg-red-50 border-red-200"
                            : sd.key === "DUE_SOON"
                            ? "text-amber-700 bg-amber-50 border-amber-200"
                            : "text-[#1D4562] bg-sky-50 border-sky-200";
                        return (
                          <tr key={sub.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 align-top break-words">
                              <div
                                style={{ paddingLeft: `${(depth - 1) * 20}px` }}
                                className="space-y-0.5"
                              >
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {sub.sort_order !== undefined &&
                                    sub.sort_order !== "" && (
                                      <span className="rounded bg-[#142D45] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                        #{sub.sort_order}
                                      </span>
                                    )}
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                    Cấp {depth + 1}
                                  </span>
                                  <span className="font-bold text-[#142D45]">
                                    {sub.title}
                                  </span>
                                </div>
                                {sub.description && (
                                  <p className="whitespace-pre-line text-[11px] leading-relaxed text-slate-600">
                                    {sub.description}
                                  </p>
                                )}
                                {sub.target && (
                                  <p className="text-[11px] text-slate-500">
                                    <strong>Chỉ tiêu:</strong> {sub.target}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 align-top leading-relaxed text-slate-700 break-words">
                              {sub.owner || "—"}
                            </td>
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              <div className="text-slate-700">
                                {sub.due_date || "—"}
                              </div>
                              <span
                                className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${sBadge}`}
                              >
                                {sd.label}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              <div className="w-full">
                                <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#142D45]">
                                  <span>{sub.progress}%</span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                  <div
                                    className={`h-full rounded-full ${
                                      sd.key === "COMPLETED"
                                        ? "bg-[#21966B]"
                                        : sd.key === "OVERDUE"
                                        ? "bg-red-500"
                                        : "bg-[#1D4562]"
                                    }`}
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.max(0, sub.progress)
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openAddChild(sub)}
                                  className="cursor-pointer rounded border border-[#21966B] bg-emerald-50 p-1 text-[#21966B] hover:bg-emerald-100"
                                  title="Thêm mục tiêu con bên trong"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                                {sd.key !== "COMPLETED" && (
                                  <button
                                    type="button"
                                    onClick={() => handleQuickComplete(sub)}
                                    className="cursor-pointer rounded bg-[#21966B] p-1 text-white hover:bg-emerald-700"
                                    title="Xác nhận hoàn thành"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUpdateItem(sub);
                                    setUpdateForm({
                                      progress: sub.progress,
                                      note: sub.note || "",
                                      sort_order:
                                        sub.sort_order !== undefined
                                          ? String(sub.sort_order)
                                          : "",
                                    });
                                  }}
                                  className="cursor-pointer rounded bg-[#1D4562] p-1 text-white hover:bg-[#142D45]"
                                  title="Cập nhật tiến độ / STT"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(sub)}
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
          </div>
        </div>
      )}

      {/* Modal Thêm mục tiêu (lớn hoặc con) */}
      {openAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#142D45]">
                  {parentInfo ? "Thêm mục tiêu con" : "Thêm mục tiêu mới"}
                </h3>
                {parentInfo && (
                  <p className="text-xs text-[#21966B]">
                    Thuộc: <strong>{parentInfo.title}</strong>
                  </p>
                )}
              </div>
              <button
                onClick={() => setOpenAdd(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Thứ tự hiển thị (STT)
                  </label>
                  <input
                    type="number"
                    placeholder="VD: 1, 2, 3..."
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm({ ...form, sort_order: e.target.value })
                    }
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
                  placeholder="VD: Hoàn thành 100% trước quý 2"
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

      {/* Modal Cập nhật tiến độ & thứ tự */}
      {updateItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Cập nhật tiến độ &amp; thứ tự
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
                  Thứ tự hiển thị (số nhỏ đứng trước, VD: 1, 2, 3...)
                </label>
                <input
                  type="number"
                  value={updateForm.sort_order}
                  onChange={(e) =>
                    setUpdateForm({
                      ...updateForm,
                      sort_order: e.target.value,
                    })
                  }
                  placeholder="Để trống sẽ tự xếp cuối"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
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