"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  Trash2,
  Image as ImageIcon,
  ExternalLink,
  Upload,
} from "lucide-react";

const ALBUMS = [
  "Vận hành",
  "Chăm sóc TB (AM)",
  "Đào tạo / OPL",
  "Hoạt động Kíp 3",
  "Ý tưởng – Sáng kiến",
  "Khác",
];

interface PhotoItem {
  id: string;
  album: string;
  title: string;
  drive_file_id: string;
  uploaded_by: string;
  taken_date: string;
}

function getImageUrl(driveIdOrUrl: string): string {
  if (driveIdOrUrl.startsWith("http")) return driveIdOrUrl;
  return `https://lh3.googleusercontent.com/d/${driveIdOrUrl}=w600`;
}

function getDriveViewUrl(driveIdOrUrl: string): string {
  if (driveIdOrUrl.startsWith("http")) return driveIdOrUrl;
  return `https://drive.google.com/file/d/${driveIdOrUrl}/view`;
}

export function GalleryClient({ role }: { role: string }) {
  const isAdmin = role === "ADMIN";

  const [items, setItems] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [albumFilter, setAlbumFilter] = useState("ALL");
  const [openModal, setOpenModal] = useState(false);
  const [lightbox, setLightbox] = useState<PhotoItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    album: "Hoạt động Kíp 3",
    title: "",
    drive_file_id: "",
    taken_date: new Date().toISOString().slice(0, 10),
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/gallery");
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
      let fileIdOrUrl = form.drive_file_id.trim();

      if (selectedFile) {
        const fd = new FormData();
        fd.append("file", selectedFile);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: fd,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || "Tải ảnh lên Drive thất bại");
        }
        fileIdOrUrl = uploadData.fileId;
      }

      if (!fileIdOrUrl) {
        throw new Error("Vui lòng chọn ảnh từ máy hoặc dán link Google Drive");
      }

      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          drive_file_id: fileIdOrUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lưu thất bại");
      setOpenModal(false);
      setSelectedFile(null);
      setForm({
        ...form,
        title: "",
        drive_file_id: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: PhotoItem) {
    if (!confirm(`Xác nhận xóa ảnh "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/gallery?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa thất bại");
      setLightbox(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  const filtered = items.filter((it) => {
    const q = search.toLowerCase();
    const matchText =
      it.title.toLowerCase().includes(q) ||
      it.album.toLowerCase().includes(q) ||
      it.uploaded_by.toLowerCase().includes(q);
    const matchAlbum = albumFilter === "ALL" || it.album === albumFilter;
    return matchText && matchAlbum;
  });

  return (
    <div className="space-y-4">
      {/* Thanh công cụ gọn gàng */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56 sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tiêu đề, album..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <select
            value={albumFilter}
            onChange={(e) => setAlbumFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="ALL">Tất cả Album</option>
            {ALBUMS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#21966B] px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Thêm ảnh
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      {/* Lưới ảnh nhỏ gọn (tối đa 5 cột) */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
          Đang tải thư viện ảnh...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <ImageIcon className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p>
            Chưa có hình ảnh nào. Bấm{" "}
            <span className="font-semibold text-[#21966B]">+ Thêm ảnh</span>{" "}
            để tải ảnh đầu tiên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:shadow"
            >
              <div
                onClick={() => setLightbox(item)}
                className="relative h-32 cursor-pointer overflow-hidden bg-slate-100"
              >
                <img
                  src={getImageUrl(item.drive_file_id)}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-1.5 top-1.5 max-w-[90%] truncate rounded bg-[#142D45]/80 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                  {item.album}
                </span>
              </div>

              <div className="p-2">
                <p
                  className="truncate text-xs font-semibold text-[#142D45]"
                  title={item.title}
                >
                  {item.title}
                </p>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <span className="truncate text-[10px] text-slate-400">
                    {item.taken_date}
                  </span>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <a
                      href={getDriveViewUrl(item.drive_file_id)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#1D4562]"
                      title="Mở ảnh gốc"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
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
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Thêm hình ảnh */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm hình ảnh vào thư viện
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
                  Album *
                </label>
                <select
                  value={form.album}
                  onChange={(e) => setForm({ ...form, album: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  {ALBUMS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tiêu đề / Chú thích *
                </label>
                <input
                  required
                  placeholder="VD: Vệ sinh bơm P-401A ngày 28/12"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tải ảnh trực tiếp từ máy tính / điện thoại
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs text-slate-600 hover:border-[#21966B] hover:bg-emerald-50/40">
                  <Upload className="h-4 w-4 text-[#21966B]" />
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : "Bấm để chọn ảnh hoặc chụp từ điện thoại"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setSelectedFile(f);
                      if (f && !form.title) {
                        setForm((prev) => ({
                          ...prev,
                          title: f.name.replace(/\.[^/.]+$/, ""),
                        }));
                      }
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Hoặc dán Link Google Drive (tùy chọn)
                </label>
                <input
                  placeholder="https://drive.google.com/file/d/.../view"
                  value={form.drive_file_id}
                  onChange={(e) => setForm({ ...form, drive_file_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Ngày chụp *
                </label>
                <input
                  type="date"
                  required
                  value={form.taken_date}
                  onChange={(e) => setForm({ ...form, taken_date: e.target.value })}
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
                  {saving ? "Đang tải lên..." : "Lưu ảnh"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lightbox xem ảnh lớn */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightbox(null)}
              className="absolute right-3 top-3 rounded-full bg-black/60 p-1.5 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={getImageUrl(lightbox.drive_file_id)}
              alt={lightbox.title}
              referrerPolicy="no-referrer"
              className="max-h-[75vh] w-full bg-slate-900 object-contain"
            />
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-bold text-[#142D45]">{lightbox.title}</p>
                <p className="text-xs text-slate-500">
                  {lightbox.album} • {lightbox.taken_date} • {lightbox.uploaded_by}
                </p>
              </div>
              <a
                href={getDriveViewUrl(lightbox.drive_file_id)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#1D4562] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#142D45]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Mở ảnh gốc
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}