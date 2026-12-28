"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  X,
  Loader2,
  Trash2,
  Users,
  Shield,
  CheckCircle2,
  Ban,
} from "lucide-react";

interface MemberItem {
  username: string;
  full_name: string;
  role: "ADMIN" | "MANAGER" | "MEMBER";
  status: "ACTIVE" | "INACTIVE";
  password?: string;
  created_at: string;
}

const ROLE_BADGE: Record<string, string> = {
  ADMIN: "bg-red-50 text-red-700 border-red-200",
  MANAGER: "bg-amber-50 text-[#D6A84B] border-amber-200",
  MEMBER: "bg-blue-50 text-[#1D4562] border-blue-200",
};

export function MembersClient() {
  const [items, setItems] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [form, setForm] = useState({
    username: "",
    full_name: "",
    password: "",
    role: "MEMBER" as "ADMIN" | "MANAGER" | "MEMBER",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/members");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tải được danh sách");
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
    setNotice("");
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Thêm thất bại");

      setOpenModal(false);
      setForm({ username: "", full_name: "", password: "", role: "MEMBER" });
      setNotice("Đã thêm thành viên thành công!");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(
    item: MemberItem,
    newRole: "ADMIN" | "MANAGER" | "MEMBER"
  ) {
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: item.username, role: newRole }),
      });
      if (!res.ok) throw new Error("Cập nhật vai trò thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  async function handleToggleStatus(item: MemberItem) {
    const nextStatus = item.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: item.username, status: nextStatus }),
      });
      if (!res.ok) throw new Error("Cập nhật trạng thái thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  async function handleDelete(item: MemberItem) {
    if (!confirm(`Xác nhận xóa thành viên "${item.full_name}" (${item.username})?`))
      return;
    try {
      const res = await fetch(
        `/api/admin/members?username=${encodeURIComponent(item.username)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Xóa thất bại");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra");
    }
  }

  const filtered = items.filter((it) => {
    const q = search.toLowerCase();
    return (
      it.full_name.toLowerCase().includes(q) ||
      it.username.toLowerCase().includes(q) ||
      it.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm tên, username, vai trò..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#1D4562] focus:outline-none"
          />
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#21966B] px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Thêm thành viên
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
      )}
      {notice && (
        <div className="rounded-lg bg-emerald-50 p-3 text-xs text-[#21966B]">
          {notice}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Họ và tên</th>
              <th className="px-4 py-3">Username</th>
              <th className="px-4 py-3 text-center">Vai trò</th>
              <th className="px-4 py-3 text-center">Trạng thái</th>
              <th className="px-4 py-3 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />
                  Đang tải danh sách thành viên...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  <Users className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  Chưa có thành viên nào trong sheet <code>USERS</code>.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.username} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-[#142D45]">
                    {item.full_name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                    {item.username}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <select
                      value={item.role}
                      onChange={(e) =>
                        handleRoleChange(
                          item,
                          e.target.value as "ADMIN" | "MANAGER" | "MEMBER"
                        )
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        ROLE_BADGE[item.role]
                      }`}
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="MANAGER">MANAGER</option>
                      <option value="MEMBER">MEMBER</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleStatus(item)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        item.status === "ACTIVE"
                          ? "bg-emerald-50 text-[#21966B]"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.status === "ACTIVE" ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Hoạt động
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" /> Tạm khóa
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleDelete(item)}
                      className="cursor-pointer rounded-md p-1.5 text-red-500 hover:bg-red-50"
                      title="Xóa thành viên"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal Thêm thành viên */}
      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#142D45]">
                <Shield className="h-4 w-4 text-[#21966B]" />
                Thêm thành viên Kíp 3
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
                  Họ và tên *
                </label>
                <input
                  required
                  placeholder="VD: Nguyễn Quốc Sự"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Username (tên đăng nhập) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: sunq hoặc hoangpv"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Mật khẩu *
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: 123456"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Vai trò phân quyền
                </label>
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      role: e.target.value as "ADMIN" | "MANAGER" | "MEMBER",
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                >
                  <option value="MEMBER">MEMBER (Nhập liệu &amp; xem)</option>
                  <option value="MANAGER">MANAGER (Duyệt điểm &amp; xem)</option>
                  <option value="ADMIN">ADMIN (Toàn quyền quản trị)</option>
                </select>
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
                  Thêm thành viên
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}