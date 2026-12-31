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
  Printer,
  Award,
  GraduationCap,
  ListTree,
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

interface TrainingPosition {
  id: string;
  member_name: string;
  position: string;
  year: string;
  status: string;
  note: string;
  sort_order?: string;
}

interface TrainingItem {
  id: string;
  position_id?: string;
  training_date: string; // Ngày hoàn thành thực tế
  due_date?: string;     // Thời hạn hoàn thành
  category: string;
  trainer_id: string;
  trainee_ids: string;
  topic: string;
  duration_hours: number;
  result: string;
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

export function TrainingClient({ role }: { role: string }) {
  const canReview = role === "ADMIN" || role === "MANAGER";
  const isAdmin = role === "ADMIN";

  const currentMonth = getMonthRange(0);
  const prevMonth = getMonthRange(-1);

  const [positions, setPositions] = useState<TrainingPosition[]>([]);
  const [items, setItems] = useState<TrainingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState(currentMonth.from);
  const [dateTo, setDateTo] = useState(currentMonth.to);

  // Modal xem chi tiết các nội dung đào tạo của 1 cương vị
  const [viewingPosId, setViewingPosId] = useState<string | null>(null);
  // Cương vị đang chọn để in PDF riêng (null = in tổng hợp)
  const [printPositionId, setPrintPositionId] = useState<string | null>(null);

  // Modal Thêm Cương vị
  const [openAddPos, setOpenAddPos] = useState(false);
  const [posForm, setPosForm] = useState({
    member_name: "Phan Văn Hoàng",
    position: "",
    year: "2027",
    note: "",
    sort_order: "",
  });

  // Modal Thêm Nội dung đào tạo
  const [openAddItem, setOpenAddItem] = useState(false);
  const [activePosForAdd, setActivePosForAdd] = useState<TrainingPosition | null>(null);
  const [itemForm, setItemForm] = useState({
    topic: "",
    category: "Trắc nghiệm",
    trainer_id: "Nguyễn Quốc Sự",
    due_date: "",
    training_date: "",
    duration_hours: 2,
    score: 0,
    result: "",
    approval_status: "PENDING" as "PENDING" | "APPROVED" | "REJECTED",
  });

  // Modal Chấm điểm & Hoàn thành
  const [reviewItem, setReviewItem] = useState<TrainingItem | null>(null);
  const [reviewForm, setReviewForm] = useState({
    training_date: "",
    due_date: "",
    score: 0,
    result: "",
    approval_status: "APPROVED" as "APPROVED" | "REJECTED" | "PENDING",
  });

  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/training");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tải được dữ liệu");
      setPositions(data.positions || []);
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

  async function handleAddPosition(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "POSITION", ...posForm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenAddPos(false);
      setPosForm({ ...posForm, position: "", note: "", sort_order: "" });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  function openAddContentModal(pos: TrainingPosition) {
    setActivePosForAdd(pos);
    setItemForm({
      topic: "",
      category: "Trắc nghiệm",
      trainer_id: "Nguyễn Quốc Sự",
      due_date: `${pos.year}-06-30`,
      training_date: "",
      duration_hours: 2,
      score: 0,
      result: "",
      approval_status: "PENDING",
    });
    setOpenAddItem(true);
  }

  async function handleAddItem(e: React.FormEvent) {
    e.preventDefault();
    if (!activePosForAdd) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/training", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "ITEM",
          position_id: activePosForAdd.id,
          trainee_ids: activePosForAdd.member_name,
          ...itemForm,
          duration_hours: Number(itemForm.duration_hours) || 0,
          score: Number(itemForm.score) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenAddItem(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  function openReview(item: TrainingItem) {
    setReviewItem(item);
    setReviewForm({
      training_date: item.training_date || new Date().toISOString().slice(0, 10),
      due_date: item.due_date || "",
      score: item.score || 0,
      result: item.result || "",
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
      const res = await fetch("/api/training", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: reviewItem.id,
          training_date: reviewForm.training_date,
          due_date: reviewForm.due_date,
          score: Number(reviewForm.score) || 0,
          result: reviewForm.result,
          approval_status: reviewForm.approval_status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cập nhật thất bại");
      setReviewItem(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePosition(pos: TrainingPosition) {
    if (!confirm(`Xóa cương vị đào tạo "${pos.position}" của ${pos.member_name}?`)) return;
    try {
      const res = await fetch(
        `/api/training?id=${encodeURIComponent(pos.id)}&type=POSITION`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      if (viewingPosId === pos.id) setViewingPosId(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  async function handleDeleteItem(item: TrainingItem) {
    if (!confirm(`Xóa nội dung đào tạo "${item.topic}"?`)) return;
    try {
      const res = await fetch(
        `/api/training?id=${encodeURIComponent(item.id)}&type=ITEM`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  function handlePrintPDF(positionId: string | null) {
    setPrintPositionId(positionId);
    setTimeout(() => {
      window.print();
      setPrintPositionId(null);
    }, 150);
  }

  const isCurrentMonth = dateFrom === currentMonth.from && dateTo === currentMonth.to;
  const isPrevMonth = dateFrom === prevMonth.from && dateTo === prevMonth.to;
  const isAllDates = !dateFrom && !dateTo;

  const q = search.trim().toLowerCase();
  const sortedPositions = [...positions]
    .filter((p) => {
      const matchMember = memberFilter === "ALL" || p.member_name === memberFilter;
      const posItems = items.filter((i) => i.position_id === p.id);
      const matchText =
        !q ||
        p.member_name.toLowerCase().includes(q) ||
        p.position.toLowerCase().includes(q) ||
        posItems.some((i) => i.topic.toLowerCase().includes(q));
      // Lọc theo kỳ thời gian: nếu không phải "Tất cả", chỉ hiện cương vị có ít nhất 1 nội dung
      // có Ngày hoàn thành hoặc Hạn hoàn thành nằm trong khoảng ngày đang lọc
      const matchDate =
        isAllDates ||
        posItems.some(
          (i) =>
            isDateInRange(i.training_date, dateFrom, dateTo) ||
            isDateInRange(i.due_date || "", dateFrom, dateTo)
        );
      return matchMember && matchText && matchDate;
    })
    .sort((a, b) => {
      const oa = a.sort_order ? Number(a.sort_order) : 9999;
      const ob = b.sort_order ? Number(b.sort_order) : 9999;
      if (oa !== ob) return oa - ob;
      return a.member_name.localeCompare(b.member_name, "vi");
    });

  // Lọc các nội dung tính điểm trong kỳ (đã duyệt & ngày hoàn thành trong khoảng lọc)
  const completedInPeriod = items.filter(
    (it) =>
      it.approval_status === "APPROVED" &&
      isDateInRange(it.training_date, dateFrom, dateTo)
  );
  const totalPeriodScore = completedInPeriod.reduce((s, i) => s + (i.score || 0), 0);

  const printablePositions = printPositionId
    ? sortedPositions.filter((p) => p.id === printPositionId)
    : sortedPositions;

  const viewingPos = viewingPosId
    ? sortedPositions.find((p) => p.id === viewingPosId) ||
      positions.find((p) => p.id === viewingPosId) ||
      null
    : null;
  const viewingItems = viewingPos
    ? items.filter((i) => i.position_id === viewingPos.id)
    : [];

  return (
    <div className="space-y-4">
      {/* ======= PHẦN GIAO DIỆN HIỂN THỊ TRÊN WEB (ẩn khi in PDF) ======= */}
      <div className="space-y-4 print:hidden">
        {/* Thẻ thống kê nhanh */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Tổng cương vị đào tạo</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#142D45]">
              <GraduationCap className="h-5 w-5 text-[#1D4562]" />
              {sortedPositions.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">Tổng nội dung đào tạo</p>
            <p className="mt-1 text-2xl font-bold text-[#142D45]">{items.length}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
            <p className="text-xs font-medium text-emerald-700">Hoàn thành trong kỳ</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#21966B]">
              <CheckCircle2 className="h-5 w-5" />
              {completedInPeriod.length}
            </p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 shadow-sm">
            <p className="text-xs font-medium text-[#1D4562]">Tổng điểm trong kỳ</p>
            <p className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#142D45]">
              <Award className="h-5 w-5 text-amber-500" />
              {totalPeriodScore}
            </p>
          </div>
        </div>

        {/* Thanh tìm kiếm & nút hành động */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm nhân viên, cương vị, nội dung..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
              />
            </div>
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
            >
              <option value="ALL">Tất cả thành viên</option>
              {KIP3_MEMBERS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePrintPDF(null)}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#1D4562] bg-white px-3.5 py-2 text-sm font-semibold text-[#1D4562] hover:bg-sky-50"
            >
              <Printer className="h-4 w-4" />
              Xuất PDF tổng hợp
            </button>
            <button
              type="button"
              onClick={() => setOpenAddPos(true)}
              className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Thêm cương vị đào tạo
            </button>
          </div>
        </div>

        {/* Bộ lọc thời gian tính điểm */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <Calendar className="h-4 w-4 text-[#21966B]" />
            <span>Kỳ tính điểm:</span>
          </div>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700"
          />
          <span className="text-slate-400">→</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700"
          />
          <div className="flex items-center gap-1.5 pl-1">
            <button
              type="button"
              onClick={() => {
                setDateFrom(currentMonth.from);
                setDateTo(currentMonth.to);
              }}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium ${
                isCurrentMonth ? "bg-[#21966B] text-white" : "bg-slate-100 text-slate-600"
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
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium ${
                isPrevMonth ? "bg-[#21966B] text-white" : "bg-slate-100 text-slate-600"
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
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium ${
                isAllDates ? "bg-[#142D45] text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              Tất cả
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
        )}

        {/* Danh sách các thẻ Cương vị đào tạo (dạng thẻ gọn, click để mở cửa sổ chi tiết) */}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
            Đang tải dữ liệu đào tạo từ Google Sheets...
          </div>
        ) : sortedPositions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            Không có cương vị nào có nội dung trong kỳ lọc này. Anh có thể bấm{" "}
            <strong className="text-[#142D45]">Tất cả</strong> để xem toàn bộ danh sách.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {sortedPositions.map((pos) => {
              const posItems = items.filter((i) => i.position_id === pos.id);
              const doneItems = posItems.filter((i) => i.approval_status === "APPROVED");
              const periodItems = doneItems.filter((i) =>
                isDateInRange(i.training_date, dateFrom, dateTo)
              );
              const periodScore = periodItems.reduce((s, i) => s + (i.score || 0), 0);
              const pct =
                posItems.length > 0
                  ? Math.round((doneItems.length / posItems.length) * 100)
                  : 0;

              return (
                <div
                  key={pos.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        onClick={() => setViewingPosId(pos.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#142D45] text-white">
                          <GraduationCap className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#142D45] hover:underline">
                              {pos.member_name}
                            </span>
                            <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-[#1D4562]">
                              Năm {pos.year}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-medium text-slate-600">
                            Cương vị: {pos.position}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                        Điểm kỳ này: {periodScore}
                      </span>
                    </div>

                    {/* Thanh tiến độ gọn */}
                    <div className="mt-3">
                      <div className="mb-1 flex justify-between text-[11px] font-medium text-slate-500">
                        <span>
                          Tiến độ: <strong className="text-[#21966B]">{doneItems.length}/{posItems.length}</strong> nội dung
                        </span>
                        <span className="text-[#142D45]">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                        <div
                          className="h-full rounded-full bg-[#21966B] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Nút thao tác dưới thẻ */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setViewingPosId(pos.id)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-[#1D4562] hover:bg-sky-100"
                    >
                      <ListTree className="h-3.5 w-3.5" />
                      Xem chi tiết ({posItems.length} nội dung)
                    </button>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openAddContentModal(pos)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#21966B] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm nội dung
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintPDF(pos.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1D4562] hover:bg-slate-100"
                        title="Xuất PDF cương vị này"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        PDF
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeletePosition(pos)}
                          className="cursor-pointer rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                          title="Xóa cương vị"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ======= CỬA SỔ (MODAL) XEM CHI TIẾT NỘI DUNG ĐÀO TẠO ======= */}
      {viewingPos && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-3 sm:p-6 print:hidden">
          <div className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-xl bg-white shadow-2xl">
            {/* Header Modal */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-[#1D4562]">
                    Năm {viewingPos.year}
                  </span>
                  <span className="text-xs text-slate-500">
                    Danh sách nội dung đào tạo ({viewingItems.length} mục)
                  </span>
                </div>
                <h2 className="text-base font-bold text-[#142D45]">
                  {viewingPos.member_name} — {viewingPos.position}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openAddContentModal(viewingPos)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#21966B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm nội dung
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintPDF(viewingPos.id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#1D4562] hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Xuất PDF
                </button>
                <button
                  type="button"
                  onClick={() => setViewingPosId(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  title="Đóng"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Nội dung bảng */}
            <div className="flex-1 overflow-auto p-4 sm:p-5">
              {viewingItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
                  Chưa có nội dung đào tạo nào. Bấm{" "}
                  <strong className="text-[#21966B]">+ Thêm nội dung</strong> ở góc trên để tạo.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5">Nội dung đào tạo</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">Hạn HT</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">Ngày HT</th>
                        <th className="px-3 py-2.5 text-center whitespace-nowrap">Điểm</th>
                        <th className="px-3 py-2.5 text-center whitespace-nowrap">Trạng thái</th>
                        <th className="px-3 py-2.5">Nhận xét đánh giá</th>
                        {canReview && (
                          <th className="px-3 py-2.5 text-right whitespace-nowrap">Thao tác</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {viewingItems.map((it) => (
                        <tr key={it.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5 align-top">
                            <p className="font-semibold text-[#142D45]">
                              {it.topic}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {it.category} • HD: {it.trainer_id}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 align-top whitespace-nowrap text-slate-600">
                            {it.due_date || "—"}
                          </td>
                          <td className="px-3 py-2.5 align-top whitespace-nowrap text-slate-600">
                            {it.training_date || "—"}
                          </td>
                          <td className="px-3 py-2.5 align-top text-center font-bold text-[#1D4562]">
                            {it.approval_status === "APPROVED" ? it.score : "—"}
                          </td>
                          <td className="px-3 py-2.5 align-top text-center whitespace-nowrap">
                            {it.approval_status === "APPROVED" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#21966B]">
                                <CheckCircle2 className="h-3 w-3" /> Đã HT
                              </span>
                            ) : it.approval_status === "REJECTED" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600">
                                <XCircle className="h-3 w-3" /> Chưa đạt
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                <Clock className="h-3 w-3" /> Đang học
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top text-slate-600">
                            {it.result || "—"}
                          </td>
                          {canReview && (
                            <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => openReview(it)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#1D4562] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#142D45]"
                                >
                                  <ClipboardCheck className="h-3 w-3" />
                                  Chấm điểm
                                </button>
                                {isAdmin && (
                                  <button
                                    onClick={() => handleDeleteItem(it)}
                                    className="cursor-pointer rounded p-1 text-red-500 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======= PHẦN BẢN IN PDF CHUẨN A4 (chỉ hiển thị khi bấm Xuất PDF) ======= */}
      <div className="hidden print:block text-black">
        <div className="mb-4 border-b-2 border-slate-800 pb-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide">
            NHÀ MÁY ĐẠM CÀ MAU — XƯỞNG UREA — KÍP 3
          </p>
          <h1 className="mt-1 text-xl font-bold uppercase">
            BÁO CÁO KẾT QUẢ ĐÀO TẠO NHÂN VIÊN
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Kỳ báo cáo: {dateFrom || "Bắt đầu"} đến {dateTo || "Hiện tại"}
          </p>
        </div>

        <div className="space-y-6">
          {printablePositions.map((pos) => {
            const posItems = items.filter((i) => i.position_id === pos.id);
            const periodScore = posItems
              .filter(
                (i) =>
                  i.approval_status === "APPROVED" &&
                  isDateInRange(i.training_date, dateFrom, dateTo)
              )
              .reduce((s, i) => s + (i.score || 0), 0);

            return (
              <div key={pos.id} className="break-inside-avoid">
                <div className="mb-2 flex items-baseline justify-between">
                  <div>
                    <p className="text-sm font-bold">
                      Nhân viên: {pos.member_name}
                    </p>
                    <p className="text-xs">
                      Cương vị đào tạo: <strong>{pos.position}</strong> (Năm {pos.year})
                    </p>
                  </div>
                  <p className="text-xs font-bold">
                    Tổng điểm kỳ này: {periodScore}
                  </p>
                </div>

                <table className="w-full border-collapse border border-slate-400 text-[11px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-8">STT</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-left">Nội dung đào tạo</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-24">Hạn HT</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-24">Ngày HT</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-14">Điểm</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-20">Trạng thái</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-left">Nhận xét đánh giá</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posItems.map((it, idx) => (
                      <tr key={it.id}>
                        <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                        <td className="border border-slate-400 px-2 py-1 font-medium">{it.topic}</td>
                        <td className="border border-slate-400 px-2 py-1 text-center">{it.due_date || "—"}</td>
                        <td className="border border-slate-400 px-2 py-1 text-center">{it.training_date || "—"}</td>
                        <td className="border border-slate-400 px-2 py-1 text-center font-bold">
                          {it.approval_status === "APPROVED" ? it.score : "—"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center">
                          {it.approval_status === "APPROVED"
                            ? "Đã HT"
                            : it.approval_status === "REJECTED"
                            ? "Chưa đạt"
                            : "Đang học"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1">{it.result || ""}</td>
                      </tr>
                    ))}
                    {posItems.length === 0 && (
                      <tr>
                        <td colSpan={7} className="border border-slate-400 px-2 py-2 text-center italic">
                          Chưa có nội dung đào tạo
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>

        <div className="mt-10 grid grid-cols-3 text-center text-xs">
          <div>
            <p className="font-bold uppercase">Nhân viên được đào tạo</p>
            <p className="mt-12 italic text-slate-500">(Ký &amp; ghi rõ họ tên)</p>
          </div>
          <div>
            <p className="font-bold uppercase">Người hướng dẫn</p>
            <p className="mt-12 italic text-slate-500">(Ký &amp; ghi rõ họ tên)</p>
          </div>
          <div>
            <p className="font-bold uppercase">Trưởng ca Kíp 3</p>
            <p className="mt-12 italic text-slate-500">Nguyễn Quốc Sự</p>
          </div>
        </div>
      </div>

      {/* ======= MODAL THÊM CƯƠNG VỊ ĐÀO TẠO ======= */}
      {openAddPos && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:hidden">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm cương vị đào tạo
              </h3>
              <button onClick={() => setOpenAddPos(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddPosition} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Nhân viên *</label>
                <select
                  required
                  value={posForm.member_name}
                  onChange={(e) => setPosForm({ ...posForm, member_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {KIP3_MEMBERS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Cương vị đào tạo *</label>
                <input
                  required
                  placeholder="VD: Vận hành Field cụm Tổng hợp thu hồi"
                  value={posForm.position}
                  onChange={(e) => setPosForm({ ...posForm, position: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Năm *</label>
                  <input
                    required
                    value={posForm.year}
                    onChange={(e) => setPosForm({ ...posForm, year: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">STT hiển thị</label>
                  <input
                    type="number"
                    placeholder="VD: 1, 2..."
                    value={posForm.sort_order}
                    onChange={(e) => setPosForm({ ...posForm, sort_order: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setOpenAddPos(false)}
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
                  Lưu cương vị
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======= MODAL THÊM NỘI DUNG ĐÀO TẠO ======= */}
      {openAddItem && activePosForAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:hidden">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#142D45]">
                  Thêm nội dung đào tạo
                </h3>
                <p className="text-xs text-[#21966B]">
                  {activePosForAdd.member_name} — {activePosForAdd.position}
                </p>
              </div>
              <button onClick={() => setOpenAddItem(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddItem} className="space-y-3 text-sm">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Tên nội dung đào tạo *</label>
                <input
                  required
                  placeholder="VD: Đọc hiểu P&ID, Vận hành thiết bị động, Dừng/Chạy máy..."
                  value={itemForm.topic}
                  onChange={(e) => setItemForm({ ...itemForm, topic: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Loại hình</label>
                  <select
                    value={itemForm.category}
                    onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option>Trắc nghiệm</option>
                    <option>Tự luận</option>
                    <option>Thực hành/OJB</option>
                    <option>Phỏng vấn</option>
                    <option>Khác</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Người hướng dẫn</label>
                  <input
                    value={itemForm.trainer_id}
                    onChange={(e) => setItemForm({ ...itemForm, trainer_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Thời hạn hoàn thành</label>
                  <input
                    type="date"
                    value={itemForm.due_date}
                    onChange={(e) => setItemForm({ ...itemForm, due_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Ngày hoàn thành (nếu đã xong)</label>
                  <input
                    type="date"
                    value={itemForm.training_date}
                    onChange={(e) => setItemForm({ ...itemForm, training_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Trạng thái</label>
                  <select
                    value={itemForm.approval_status}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        approval_status: e.target.value as "PENDING" | "APPROVED" | "REJECTED",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="PENDING">Đang học / Chờ duyệt</option>
                    <option value="APPROVED">Hoàn thành (tính điểm)</option>
                    <option value="REJECTED">Chưa đạt</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Điểm (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={itemForm.score}
                    onChange={(e) => setItemForm({ ...itemForm, score: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Nhận xét đánh giá</label>
                <textarea
                  rows={2}
                  value={itemForm.result}
                  onChange={(e) => setItemForm({ ...itemForm, result: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setOpenAddItem(false)}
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
                  Lưu nội dung
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======= MODAL CHẤM ĐIỂM & CẬP NHẬT ======= */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 print:hidden">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Chấm điểm &amp; Xác nhận hoàn thành
              </h3>
              <button onClick={() => setReviewItem(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <strong className="text-[#142D45]">{reviewItem.trainee_ids}</strong> — {reviewItem.topic}
            </p>
            <form onSubmit={handleReviewSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Hạn hoàn thành</label>
                  <input
                    type="date"
                    value={reviewForm.due_date}
                    onChange={(e) => setReviewForm({ ...reviewForm, due_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Ngày hoàn thành *</label>
                  <input
                    type="date"
                    required
                    value={reviewForm.training_date}
                    onChange={(e) => setReviewForm({ ...reviewForm, training_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Trạng thái</label>
                  <select
                    value={reviewForm.approval_status}
                    onChange={(e) =>
                      setReviewForm({
                        ...reviewForm,
                        approval_status: e.target.value as "APPROVED" | "REJECTED" | "PENDING",
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <option value="APPROVED">Hoàn thành (tính điểm)</option>
                    <option value="REJECTED">Chưa đạt</option>
                    <option value="PENDING">Đang học / Chờ duyệt</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Điểm (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewForm.score}
                    onChange={(e) => setReviewForm({ ...reviewForm, score: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Nhận xét đánh giá</label>
                <textarea
                  rows={2}
                  value={reviewForm.result}
                  onChange={(e) => setReviewForm({ ...reviewForm, result: e.target.value })}
                  placeholder="VD: Hoàn thành đúng hạn, nắm vững P&ID..."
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