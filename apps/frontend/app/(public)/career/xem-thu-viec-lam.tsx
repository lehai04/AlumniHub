/**
 * VAI TRÒ: Trình bày bản xem thử thông tin việc làm.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { CareerListing } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { CareerIcon } from "./bieu-tuong-viec-lam";
import { JobDetailView } from "./hien-thi-tin-tuyen-dung";

export function JobPreview({
  job,
  onClose,
  saved,
  onSave,
  member,
}: {
  job: CareerListing | null;
  onClose: () => void;
  saved: boolean;
  onSave: () => void;
  member?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!job) return;
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [job]);
  return (
    <dialog
      ref={dialog}
      className="job-detail-dialog"
      aria-labelledby="career-preview-title"
      onClose={onClose}
    >
      {job && (
        <>
          <header className="job-detail-dialog-header">
            <span>Chi tiết việc làm · Tin minh họa</span>
            <button
              type="button"
              aria-label="Đóng chi tiết việc làm"
              onClick={() => dialog.current?.close()}
            >
              <CareerIcon name="close" />
            </button>
          </header>
          <JobDetailView
            job={job}
            compact
            titleId="career-preview-title"
            actions={
              <>
                <button
                  className="button button-outline"
                  type="button"
                  onClick={onSave}
                >
                  {saved ? "Bỏ lưu việc làm" : "Lưu việc làm"}
                </button>
                <Link
                  className="button button-primary"
                  href={member ? "/career?tab=recruit" : "/account"}
                >
                  {member
                    ? "Đăng tin tuyển dụng thật"
                    : "Đăng nhập để sử dụng Career Hub"}
                </Link>
              </>
            }
          />
        </>
      )}
    </dialog>
  );
}
