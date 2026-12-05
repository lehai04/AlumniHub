/**
 * VAI TRÒ: Đồng bộ trạng thái xét duyệt hồ sơ trên trình duyệt.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "../../../lib/ket-noi-may-chu";

export function ApprovalSync({ accountId }: { accountId: string }) {
  const router = useRouter();
  const request = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(
    "Trạng thái sẽ tự cập nhật sau khi được duyệt.",
  );
  const check = useCallback(
    async (manual = false) => {
      if (request.current) return;
      const controller = new AbortController();
      request.current = controller;
      if (manual) setBusy(true);
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        });
        if (!response.ok) throw new Error();
        const { account }: Session = await response.json();
        if (
          !account ||
          account.id !== accountId ||
          account.role !== "applicant"
        )
          router.refresh();
        else if (manual)
          setMessage("Hồ sơ hiện vẫn chờ duyệt. Trang sẽ tự kiểm tra tiếp.");
      } catch {
        if (!controller.signal.aborted)
          setMessage("Chưa đồng bộ được trạng thái. Vui lòng kiểm tra lại.");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
        if (request.current === controller) request.current = null;
      }
    },
    [accountId, router],
  );
  useEffect(() => {
    // Admin có thể ở cổng/tab khác; đọc trạng thái thật thay vì giữ bản render cũ.
    const sync = () => {
      if (document.visibilityState === "visible") void check();
    };
    sync();
    const timer = window.setInterval(sync, 5000);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
      request.current?.abort();
    };
  }, [check]);
  return (
    <div className="approval-sync">
      <p role="status">{message}</p>
      <button
        className="button button-outline"
        type="button"
        disabled={busy}
        onClick={() => void check(true)}
      >
        {busy ? "Đang kiểm tra…" : "Kiểm tra trạng thái"}
      </button>
    </div>
  );
}
