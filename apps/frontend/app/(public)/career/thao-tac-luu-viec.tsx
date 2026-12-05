/**
 * VAI TRÒ: Thao tác lưu hoặc bỏ lưu công việc.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useState } from "react";
import { useSavedJobs } from "../../../lib/viec-lam-da-luu";
import { CareerIcon } from "./bieu-tuong-viec-lam";

export function JobSaveAction({
  id,
  accountId,
  iconOnly = false,
}: {
  id: string;
  accountId?: string;
  iconOnly?: boolean;
}) {
  const { ids, toggle } = useSavedJobs(accountId);
  const [message, setMessage] = useState("");
  const saved = ids.includes(id);
  return (
    <div
      className={`job-detail-save${iconOnly ? " job-detail-save--icon" : ""}`}
    >
      <button
        type="button"
        className="button button-outline"
        aria-pressed={saved}
        aria-label={
          iconOnly ? (saved ? "Bỏ lưu việc làm" : "Lưu việc làm") : undefined
        }
        onClick={async () =>
          setMessage(
            (await toggle(id)) ??
              (saved ? "Đã bỏ lưu việc làm." : "Đã lưu việc làm."),
          )
        }
      >
        <CareerIcon name="heart" />
        <span className={iconOnly ? "visually-hidden" : undefined}>
          {saved ? "Đã lưu việc" : "Lưu việc"}
        </span>
      </button>
      <output aria-live="polite">{message}</output>
    </div>
  );
}
