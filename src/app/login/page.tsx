"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Factory, Loader2, Lock, User } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        username,
        password,
        redirect: false,
      });

      if (!res || res.error) {
        setError("Sai tên đăng nhập hoặc mật khẩu. Vui lòng thử lại.");
        setLoading(false);
        return;
      }

      // Chuyển hướng cứng để trình duyệt gửi kèm cookie phiên mới ngay lập tức
      window.location.href = "/dashboard";
    } catch {
      setError("Có lỗi kết nối khi đăng nhập. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 shadow-lg">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#142D45] text-white">
            <Factory className="h-6 w-6 text-[#21966B]" />
          </div>
          <h1 className="text-xl font-bold text-[#142D45]">KÍP 3 – UREA</h1>
          <p className="text-xs text-slate-500">
            Hệ thống Quản lý Vận hành &amp; Thi đua
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tên đăng nhập
            </label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="VD: admin hoặc hoangpv"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 focus:border-[#1D4562] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Mật khẩu
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 focus:border-[#1D4562] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-2.5 text-center text-xs text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#21966B] py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Đăng nhập
          </button>
        </form>
      </div>
    </div>
  );
}