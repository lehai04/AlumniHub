/**
 * VAI TRÒ: Đọc danh sách công việc đã lưu phía máy chủ.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { mutate } from "./gui-thay-doi-du-lieu";

const cache = new Map<string, string>();
const listeners = new Set<() => void>();
const requests = new Map<string, Promise<void>>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
async function refresh(account: string) {
  if (requests.has(account)) return requests.get(account);
  const request = (async () => {
    const response = await fetch("/api/career/saved", { cache: "no-store" });
    if (!response.ok) throw new Error("Không tải được danh sách đã lưu.");
    const rows = await response.json();
    cache.set(account, JSON.stringify(rows));
    for (const listener of listeners) listener();
  })();
  requests.set(account, request);
  try {
    await request;
  } finally {
    requests.delete(account);
  }
}
export function useSavedJobs(accountId?: string) {
  const raw = useSyncExternalStore(
    subscribe,
    () => (accountId ? (cache.get(accountId) ?? "[]") : "[]"),
    () => "[]",
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(accountId));
  useEffect(() => {
    if (!accountId) return;
    let active = true;
    setLoading(true);
    const load = () => {
      void refresh(accountId)
        .catch(() => {
          if (active) setError("Không tải được danh sách đã lưu.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    window.addEventListener("focus", load);
    window.addEventListener("alumni-career-saved", load);
    return () => {
      active = false;
      window.removeEventListener("focus", load);
      window.removeEventListener("alumni-career-saved", load);
    };
  }, [accountId]);
  const rows: { id: string; created_at: string }[] = JSON.parse(raw);
  async function toggle(id: string) {
    if (!accountId) {
      window.location.assign("/account");
      return "Đăng nhập để lưu việc làm.";
    }
    const exists = rows.some((row) => row.id === id);
    const failure = await mutate(
      `/api/career/saved/${id}`,
      exists ? "DELETE" : "POST",
    );
    if (failure) return failure;
    try {
      await refresh(accountId);
      return null;
    } catch {
      return "Đã lưu thay đổi nhưng chưa tải lại được danh sách.";
    }
  }
  async function importLegacy() {
    if (!accountId) return "Đăng nhập để nhập danh sách cũ.";
    let ids: unknown = [];
    try {
      ids = JSON.parse(
        localStorage.getItem(`alumni-career-saved:v1:${accountId}`) ?? "[]",
      );
    } catch {}
    if (!Array.isArray(ids)) return "Không có danh sách cũ hợp lệ.";
    for (const id of ids.slice(0, 50))
      if (typeof id === "string" && /^[a-f0-9-]{36}$/.test(id))
        await mutate(`/api/career/saved/${id}`, "POST");
    await refresh(accountId);
    return null;
  }
  return {
    ids: rows.map((row) => row.id),
    dates: Object.fromEntries(rows.map((row) => [row.id, row.created_at])),
    toggle,
    loading,
    error,
    importLegacy,
  };
}
