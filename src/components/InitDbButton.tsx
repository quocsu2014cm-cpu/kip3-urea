"use client";

import { useState } from "react";
import { Database, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export function InitDbButton() {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleInit() {
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/init-db", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Có lỗi xảy ra");
      setMsg({ type: "ok", text: data.message });
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Lỗi không xác định" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#142D45]">
            Khởi tạo cơ sở dữ liệu (19 Sheet)
          </h2>
          <p className="text-xs text-slate-500">
            Tự động tạo đủ 19 bảng, tiêu đề cột và cấu hình xếp loại A1, A2, A3, B, C.
          </p>
        </div>
        <button
          onClick={handleInit}
          disabled={loading}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#21966B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
          {loading ? "Đang tạo..." : "Khởi tạo Database"}
        </button>
      </div>
      {msg && (
        <div
          className={`mt-3 flex items-center gap-2 rounded-md p-2.5 text-xs ${
            msg.type === "ok"
              ? "bg-emerald-50 text-[#21966B]"
              : "bg-red-50 text-red-700"
          }`}
        >
          {msg.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}
    </div>
  );
}