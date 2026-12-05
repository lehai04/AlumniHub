/**
 * VAI TRÒ: Quản lý và hiển thị công việc đã lưu.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
"use client";

import { useSyncExternalStore } from "react";

const eventName = "alumni-career-saved";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(eventName, callback);
  };
}
function read(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}
function parse<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export { useSavedJobs } from "./viec-da-luu-may-chu";

export function useLocalSavedJobs(accountId?: string) {
  // Giữ khóa ID cũ; ngày lưu nằm ở khóa riêng để không mất bookmark đã có.
  const key = `alumni-career-saved:v1:${accountId ?? "guest"}`;
  const datesKey = `${key}:dates`;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key, "[]"),
    () => "[]",
  );
  const rawDates = useSyncExternalStore(
    subscribe,
    () => read(datesKey, "{}"),
    () => "{}",
  );
  const value = parse<unknown>(raw, []);
  const ids = Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === "string"))]
    : [];
  const dateValue = parse<unknown>(rawDates, {});
  const dates: Record<string, string> = {};
  if (dateValue && typeof dateValue === "object" && !Array.isArray(dateValue)) {
    for (const [id, date] of Object.entries(dateValue))
      if (typeof date === "string" && Number.isFinite(Date.parse(date)))
        dates[id] = date;
  }
  function toggle(id: string) {
    try {
      const latest = parse<unknown>(read(key, "[]"), []);
      const saved = Array.isArray(latest)
        ? latest.filter((item): item is string => typeof item === "string")
        : [];
      const exists = saved.includes(id);
      const nextDates = { ...dates };
      if (exists) delete nextDates[id];
      else nextDates[id] = new Date().toISOString();
      localStorage.setItem(datesKey, JSON.stringify(nextDates));
      localStorage.setItem(
        key,
        JSON.stringify(
          exists ? saved.filter((item) => item !== id) : [...saved, id],
        ),
      );
      window.dispatchEvent(new Event(eventName));
      return null;
    } catch {
      return "Trình duyệt chưa cho phép lưu. Vui lòng kiểm tra cài đặt bộ nhớ.";
    }
  }
  return { ids, dates, toggle };
}
