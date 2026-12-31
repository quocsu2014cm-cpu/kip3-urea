"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  Trash2,
  FileText,
  ExternalLink,
  Upload,
} from "lucide-react";

const CATEGORIES = [
  "Check list",
  "Thẻ đào tạo",
  "Hướng dẫn Vận hành TB",
  "Hướng dẫn Dừng/Khởi động TB",
  "Quy trình",
  "Đánh giá rủi ro",
  "An toàn",
  "Form mẫu/biểu mẫu",
  "Tài liệu khác",
  "Khác",
];

interface DocumentItem {
  id: string;
  category: string;
  title: string;
  version: string;
  drive_file_id: string;
  note: string;
  uploaded_by: string;
  updated_at: string;
}

function getDocUrl(idOrUrl: string): string {
  if (idOrUrl.startsWith("http")) return idOrUrl;
  return `https://drive.google.com/file/d/${idOrUrl}/view`;
}

export function DocumentsClient({ role }: { role: string }) {
  const isAdmin = role === "ADMIN";

  const [items, setItems] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    category: "Bài học một điểm (OPL)",
    title: "",
    version: "v1.0",
    drive_file_id: "",
    note: "",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/documents");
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

      // Nếu người dùng chọn file trực tiếp từ máy/điện thoại thì upload lên Drive trước
      if (selectedFile) {
        const fd = new FormData();
        fd.append("file", selectedFile);
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: fd,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || "Tải file lên Drive thất bại");
        }
        fileIdOrUrl = uploadData.fileId;
      }

      if (!fileIdOrUrl) {
        throw new Error("Vui lòng chọn file từ máy hoặc dán link tài liệu");
      }

      const res = await fetch("/api/documents", {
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
        version: "v1.0",
        drive_file_id: "",
        note: "",
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: DocumentItem) {
    if (!confirm(`Xác nhận xóa tài liệu "${item.title}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/documents?id=${encodeURIComponent(item.id)}`, {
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
      it.category.toLowerCase().includes(q) ||
      it.note.toLowerCase().includes(q);
    const matchCat = catFilter === "ALL" || it.category === catFilter;
    return matchText && matchCat;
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
              placeholder="Tìm tên tài liệu, ghi chú..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="ALL">Tất cả nhóm tài liệu</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Thêm tài liệu
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Cập nhật</th>
              <th className="px-4 py-3">Tên tài liệu</th>
              <th className="px-4 py-3">Nhóm tài liệu</th>
              <th className="px-4 py-3 text-center">Phiên bản</th>
              <th className="px-4 py-3">Người đăng</th>
              <th className="px-4 py-3 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Đang tải danh sách tài liệu từ Google Sheets...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Chưa có tài liệu nào. Bấm{" "}
                  <span className="font-semibold text-[#21966B]">+ Thêm tài liệu</span>{" "}
                  để tải tài liệu đầu tiên.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {item.updated_at}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4562]" />
                      <div>
                        <p className="font-semibold text-[#142D45]">{item.title}</p>
                        {item.note && (
                          <p className="text-xs text-slate-500">{item.note}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.category}</td>
                  <td className="px-4 py-3 text-center">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {item.version}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {item.uploaded_by}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center gap-1">
                      <a
                        href={getDocUrl(item.drive_file_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-[#1D4562] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#142D45]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Mở file
                      </a>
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
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thêm tài liệu */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#142D45]">
                Thêm tài liệu mới
              </h3>
              <button
                onClick={() => setOpenModal(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Nhóm tài liệu *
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
                    Phiên bản
                  </label>
                  <input
                    placeholder="v1.0"
                    value={form.version}
                    onChange={(e) => setForm({ ...form, version: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Tên tài liệu *
                </label>
                <input
                  required
                  placeholder="VD: OPL Kiểm tra áp suất bình tích áp API Plan 53B"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Chọn file trực tiếp (Ảnh / PDF / Word / Excel)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-xs text-slate-600 hover:border-[#21966B] hover:bg-emerald-50/40">
                  <Upload className="h-4 w-4 text-[#21966B]" />
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : "Bấm để chọn file từ máy tính / điện thoại"}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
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
                  Ghi chú ngắn
                </label>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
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
                  {saving ? "Đang tải lên..." : "Lưu lên Google Sheets"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}