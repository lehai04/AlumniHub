"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { Cv, Job } from "../../../lib/viec-lam";
import { CareerIcon } from "./bieu-tuong-viec-lam";
import { ApplicationForm } from "./ho-so-ung-tuyen";
import "./thiet-ke-modal-ung-tuyen.css";

export function JobApplication({
  job,
  cvs,
  profile,
}: {
  job: Job;
  cvs: Cv[];
  profile: Record<string, string>;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const successTitle = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dirty = useRef(false);
  const busy = useRef(false);
  const title = useId();
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<{ submitted_at?: string } | null>(
    null,
  );
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const viewport = window.visualViewport;
    const resize = () => {
      dialog.current?.style.setProperty(
        "--application-visible-height",
        `${viewport?.height ?? window.innerHeight}px`,
      );
      dialog.current?.style.setProperty(
        "--application-visible-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      document.body.style.overflow = previous;
    };
  }, [open]);
  useEffect(() => {
    if (receipt && open) successTitle.current?.focus();
  }, [receipt, open]);
  function close() {
    if (busy.current) return;
    if (
      !receipt &&
      dirty.current &&
      !window.confirm(
        "Bạn có thay đổi chưa gửi. Đóng và bỏ các thay đổi trong biểu mẫu? CV đã tải lên vẫn được giữ trong hồ sơ.",
      )
    )
      return;
    dialog.current?.close();
  }
  return (
    <>
      {receipt && !open ? (
        <Link className="button button-primary" href="/career?tab=history">
          Đã ứng tuyển · Xem lịch sử
        </Link>
      ) : (
        <button
          ref={trigger}
          type="button"
          className="button button-primary"
          onClick={() => setOpen(true)}
        >
          <CareerIcon name="send" />
          Ứng tuyển ngay
        </button>
      )}
      <dialog
        ref={dialog}
        className="career-apply-dialog application-modal"
        aria-labelledby={title}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const targets = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), a[href], input:not(:disabled):not([tabindex="-1"]), textarea:not(:disabled), select:not(:disabled), summary, [tabindex="0"]',
            ),
          ).filter((element) => element.getClientRects().length > 0);
          const first = targets[0];
          const last = targets.at(-1);
          if (
            event.shiftKey &&
            (document.activeElement === first ||
              !targets.includes(document.activeElement as HTMLElement))
          ) {
            event.preventDefault();
            last?.focus();
          } else if (
            !event.shiftKey &&
            (document.activeElement === last ||
              !targets.includes(document.activeElement as HTMLElement))
          ) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={() => {
          setOpen(false);
          dirty.current = false;
          trigger.current?.focus();
          if (receipt) router.refresh();
        }}
      >
        <header className="application-header">
          <div>
            <span className="application-eyebrow">
              <CareerIcon name="briefcase" />
              Ứng tuyển
            </span>
            <h2 id={title} ref={successTitle} tabIndex={-1}>
              {receipt ? "Ứng tuyển thành công!" : job.title}
            </h2>
            <p>
              <CareerIcon name="home" />
              {job.company}
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng biểu mẫu ứng tuyển"
            onClick={close}
          >
            <CareerIcon name="close" />
          </button>
        </header>
        {open &&
          (receipt ? (
            <section className="application-success" aria-live="polite">
              <span className="application-success-mark">
                <CareerIcon name="check" />
              </span>
              <h3>Hồ sơ đã được gửi đến nhà tuyển dụng</h3>
              <strong>{job.title}</strong>
              <p>{job.company}</p>
              {receipt.submitted_at && (
                <p>
                  Đã nộp lúc{" "}
                  {new Date(receipt.submitted_at).toLocaleString("vi-VN")}
                </p>
              )}
              <p>
                Bạn có thể theo dõi trạng thái trong mục Việc làm đã ứng tuyển.
              </p>
              <div className="form-actions">
                <Link
                  className="button button-primary"
                  href="/career?tab=history"
                >
                  Xem hồ sơ đã ứng tuyển
                </Link>
                <Link className="button button-outline" href="/career">
                  Tiếp tục tìm việc
                </Link>
              </div>
            </section>
          ) : (
            <ApplicationForm
              job={job}
              initialCvs={cvs}
              profile={profile}
              onCancel={close}
              onDirty={() => {
                dirty.current = true;
              }}
              onBusy={(value) => {
                busy.current = value;
              }}
              onSuccess={(value) => {
                dirty.current = false;
                setReceipt(value);
              }}
            />
          ))}
      </dialog>
    </>
  );
}
