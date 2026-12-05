"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { CmsIcon } from "../bieu-tuong-quan-tri";

/** Danh sách chỉ đọc tự cập nhật khi CMS đang được xem. */
export function RegistrationRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible" && !pending)
        startTransition(() => router.refresh());
    };
    const timer = window.setInterval(refresh, 15_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [router, pending]);
  return (
    <div className="cms-registration-refresh">
      <button
        className="button button-outline"
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => router.refresh())}
      >
        <CmsIcon name="refresh" />
        {pending ? "Đang cập nhật…" : "Tải lại"}
      </button>
      <small>
        <i aria-hidden="true" />
        Tự cập nhật mỗi 15 giây
      </small>
    </div>
  );
}
