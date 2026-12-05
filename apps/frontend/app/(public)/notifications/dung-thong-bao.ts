"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import type { NotificationInbox } from "../../../lib/viec-lam";

export type NotificationFilter =
  | "all"
  | "unread"
  | "read"
  | "interactions"
  | "system";
const empty: NotificationInbox = {
  items: [],
  unreadCount: 0,
  nextCursor: null,
  preferences: { interactions: true, system: true },
};
export function useNotifications(
  enabled: boolean,
  initial: NotificationInbox | null,
) {
  const [data, setData] = useState(initial ?? empty);
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [loading, setLoading] = useState(enabled && !initial);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const sequence = useRef(0);
  const alive = useRef(true);
  const controllers = useRef(new Set<AbortController>());
  const loadedCount = useRef(data.items.length);
  const loadedFilter = useRef<NotificationFilter | null>(null);
  const hasInitial = initial !== null;
  useEffect(() => {
    loadedCount.current = data.items.length;
  }, [data.items.length]);
  const refresh = useCallback(
    async (cursor?: string, reset = false) => {
      if (!enabled || pending.current) return;
      const token = ++sequence.current;
      const controller = new AbortController();
      controllers.current.add(controller);
      if (cursor) setLoadingMore(true);
      if (reset) {
        const changingFilter =
          loadedFilter.current !== null && loadedFilter.current !== filter;
        loadedFilter.current = filter;
        if (!hasInitial || changingFilter) setLoading(true);
      }
      try {
        const params = new URLSearchParams({ view: "inbox", filter });
        if (cursor) params.set("cursor", cursor);
        const response = await fetch(`/api/career/notifications?${params}`, {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        });
        if (!response.ok) throw Error();
        let next: NotificationInbox = await response.json();
        const targetCount = reset ? 20 : Math.max(20, loadedCount.current);
        // Làm mới cả phần lịch sử đã tải để không giữ trạng thái cũ từ tab khác.
        while (!cursor && next.nextCursor && next.items.length < targetCount) {
          params.set("cursor", next.nextCursor);
          const more = await fetch(`/api/career/notifications?${params}`, {
            cache: "no-store",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(8000),
            ]),
          });
          if (!more.ok) throw Error();
          const page: NotificationInbox = await more.json();
          next = {
            ...page,
            items: [
              ...next.items,
              ...page.items.filter(
                (row) => !next.items.some((old) => old.id === row.id),
              ),
            ],
          };
        }
        if (!alive.current || token !== sequence.current || pending.current)
          return;
        setData((previous) =>
          cursor
            ? {
                ...next,
                items: [
                  ...previous.items,
                  ...next.items.filter(
                    (row) => !previous.items.some((old) => old.id === row.id),
                  ),
                ],
              }
            : next,
        );
        setError("");
      } catch {
        if (
          alive.current &&
          !controller.signal.aborted &&
          token === sequence.current
        )
          setError("Chưa tải được thông báo. Vui lòng thử lại.");
      } finally {
        controllers.current.delete(controller);
        if (alive.current && token === sequence.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [enabled, filter, hasInitial],
  );
  useEffect(() => {
    alive.current = true;
    void refresh(undefined, true);
    const tick = () => {
      if (!document.hidden) void refresh();
    };
    const timer = enabled ? window.setInterval(tick, 10000) : undefined;
    window.addEventListener("focus", tick);
    window.addEventListener("alumni-notifications-changed", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      alive.current = false;
      sequence.current++;
      for (const c of controllers.current) c.abort();
      controllers.current.clear();
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
      window.removeEventListener("alumni-notifications-changed", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [enabled, refresh]);
  async function action(
    action: "read" | "unread" | "delete" | "all",
    id?: string,
  ) {
    if (pending.current) {
      if (action !== "read" || !id) return false;
      // Ctrl/chuột giữa có thể mở liên tiếp nhiều nội dung trong các tab mới.
      // Mỗi lần mở vẫn phải lưu đã đọc, dù thao tác trước chưa trả về.
      const message = await mutate(
        `/api/career/notifications/${id}/read`,
        "POST",
        {},
      );
      if (alive.current) {
        if (message) setError(message);
        else window.dispatchEvent(new Event("alumni-notifications-changed"));
      }
      return !message;
    }
    pending.current = true;
    sequence.current++;
    setBusy(true);
    let message: string | null;
    try {
      message = await mutate(
        `/api/career/notifications/${action === "all" ? "read" : `${id}${action === "delete" ? "" : `/${action}`}`}`,
        action === "delete" ? "DELETE" : "POST",
        {},
      );
    } catch {
      message = "Chưa lưu được thay đổi. Vui lòng thử lại.";
    }
    pending.current = false;
    if (!alive.current) return false;
    setBusy(false);
    setLoading(false);
    setLoadingMore(false);
    if (message) {
      setError(message);
      return false;
    }
    setError("");
    setData((old) => ({
      ...old,
      unreadCount:
        action === "all"
          ? 0
          : Math.max(
              0,
              old.unreadCount +
                (() => {
                  const item = old.items.find((row) => row.id === id);
                  if (!item) return 0;
                  return action === "unread"
                    ? item.read_at
                      ? 1
                      : 0
                    : item.read_at
                      ? 0
                      : -1;
                })(),
            ),
      items: old.items.flatMap((row) => {
        if (action !== "all" && row.id !== id) return [row];
        if (
          action === "delete" ||
          (filter === "unread" && action !== "unread") ||
          (filter === "read" && action === "unread")
        )
          return [];
        return [
          {
            ...row,
            read_at: action === "unread" ? null : new Date().toISOString(),
          },
        ];
      }),
    }));
    window.dispatchEvent(new Event("alumni-notifications-changed"));
    return true;
  }
  async function savePreferences(
    preferences: NotificationInbox["preferences"],
  ) {
    if (pending.current) return;
    const previousPreferences = data.preferences;
    setData((old) => ({ ...old, preferences }));
    pending.current = true;
    sequence.current++;
    setBusy(true);
    let message: string | null;
    try {
      message = await mutate(
        "/api/career/notifications/settings",
        "PATCH",
        preferences,
      );
    } catch {
      message = "Chưa lưu được cài đặt. Vui lòng thử lại.";
    }
    pending.current = false;
    if (!alive.current) return;
    setBusy(false);
    setLoading(false);
    setLoadingMore(false);
    if (message) {
      setData((old) => ({ ...old, preferences: previousPreferences }));
      setError(message);
    } else {
      setData((old) => ({ ...old, preferences }));
      window.dispatchEvent(new Event("alumni-notifications-changed"));
    }
  }
  return {
    data,
    filter,
    setFilter,
    loading,
    loadingMore,
    busy,
    error,
    refresh,
    action,
    savePreferences,
  };
}
