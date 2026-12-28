"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  Trash2,
  Calendar,
  Clock,
  MapPin,
} from "lucide-react";

const EVENT_TYPES = [
  "Họp / Giao ban",
  "Đào tạo / Huấn luyện",
  "Bảo dưỡng / AM",
  "Đoàn thể / Giao lưu",
  "Kiểm tra / Đánh giá",
  "Khác",
];

const TYPE_BADGE: Record<string, string> = {
  "Họp / Giao ban": "bg-blue-50 text-[#1D4562]",
  "Đào tạo / Huấn luyện": "bg-emerald-50 text-[#21966B]",
  "Bảo dưỡng / AM": "bg-amber-50 text-[#D6A84B]",
  "Đoàn thể / Giao lưu": "bg-purple-50 text-purple-700",
  "Kiểm tra / Đánh giá": "bg-red-50 text-red-600",
  "Khác": "bg-slate-100 text-slate-600",
};

interface EventItem {
  id: string;
  title: string;
  event_type: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  description: string;
  organizer: string;
}

export function EventsClient({ role }: { role: string }) {
  const isAdmin = role === "ADMIN";
  const today = new Date().toISOString().slice(0, 10);

  const [items, setItems] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [timeFilter, setTimeFilter] = useState<"ALL" | "UPCOMING" | "PAST">("ALL");
  const [monthFilter, setMonthFilter] = useState(today.slice(0, 7));
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    event_type: "Họp / Giao ban",
    event_date: today,
    start_time: "07:00",
    end_time: "08:00",
    location: "Phòng điều khiển Urea",
    description: "",
    organizer: "Nguyễn Quốc Sự",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/events");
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
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenModal(false);
      setForm({
        ...form,
        title: "",
        description: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: EventItem) {
    if (!confirm(`Xác nhận xóa sự kiện "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/events?id=${encodeURIComponent(item.id)}`, {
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
      it.location.toLowerCase().includes(q) ||
      it.description.toLowerCase().includes(q);
    const matchType = typeFilter === "ALL" || it.event_type === typeFilter;
    const matchMonth = !monthFilter || it.event_date.startsWith(monthFilter);
    const isPast = it.event_date < today;
    const matchTime =
      timeFilter === "ALL" ||
      (timeFilter === "UPCOMING" ? !isPast : isPast);
    return matchText && matchType && matchMonth && matchTime;
  });

  return (
    <div className="space-y-4">
      {/* Thanh công cụ gọn gàng, không tràn mép phải */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-44 sm:w-48">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm sự kiện..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs focus:border-[#1D4562] focus:outline-none"
            />
          </div>

          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          />

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="ALL">Tất cả loại</option>
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {/* Bộ lọc Sắp tới / Đã qua */}
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-white text-xs">
            <button
              type="button"
              onClick={() => setTimeFilter("ALL")}
              className={`cursor-pointer px-2.5 py-1.5 font-medium transition ${
                timeFilter === "ALL"
                  ? "bg-[#142D45] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Tất cả
            </button>
            <button
              type="button"
              onClick={() => setTimeFilter("UPCOMING")}
              className={`cursor-pointer border-l border-slate-200 px-2.5 py-1.5 font-medium transition ${
                timeFilter === "UPCOMING"
                  ? "bg-[#21966B] text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Sắp tới
            </button>
            <button
              type="button"
              onClick={() => setTimeFilter("PAST")}
              className={`cursor-pointer border-l border-slate-200 px-2.5 py-1.5 font-medium transition ${
                timeFilter === "PAST"
                  ? "bg-slate-500 text-white"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              Đã qua
            </button>
          </div>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#21966B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Thêm sự kiện
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Đang tải lịch sự kiện...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Calendar className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p>
            Không có sự kiện phù hợp bộ lọc. Bấm{" "}
            <span className="font-semibold text-[#21966B]">+ Thêm sự kiện</span>{" "}
            để tạo lịch mới.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const badgeCls = TYPE_BADGE[item.event_type] || TYPE_BADGE["Khác"];
            const isPast = item.event_date < today;
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow ${
                  isPast ? "opacity-60" : ""
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${badgeCls}`}
                      >
                        {item.event_type}
                      </span>
                      {isPast && (
                        <span className="inline-block rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                          Đã qua
                        </span>
                      )}
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => handleDelete(item)}
                        className="cursor-pointer rounded p-1 text-red-500 hover:bg-red-50"
                        title="Xóa"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-[#142D45]">
                    {item.title}
                  </h3>

                  <div className="space-y-1 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#1D4562]" />
                      {item.event_date}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#21966B]" />
                      {item.start_time} – {item.end_time}
                    </p>
                    {item.location && (
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#D6A84B]" />
                        {item.location}
                      </p>
                    )}
                  </div>

                  {item.description && (
                    <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">
                      {item.description}
                    </p>
                  )}
                </div>

                {item.organizer && (
                  <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-400">
                    Phụ trách: {item.organizer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Thêm sự kiện */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm sự kiện mới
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
                  Tên sự kiện *
                </label>
                <input
                  required
                  placeholder="VD: Họp giao ban tổng kết tháng 12"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Loại sự kiện *
                  </label>
                  <select
                    value={form.event_type}
                    onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ngày diễn ra *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.event_date}
                    onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Bắt đầu
                  </label>
                  <input
                    type="time"
                    value={form.start_time}
                    onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Kết thúc
                  </label>
                  <input
                    type="time"
                    value={form.end_time}
                    onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Địa điểm
                  </label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Người phụ trách
                  </label>
                  <input
                    value={form.organizer}
                    onChange={(e) => setForm({ ...form, organizer: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Nội dung / Ghi chú
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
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
                  Lưu sự kiện
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}