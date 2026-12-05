/**
 * VAI TRÒ: Trình bày tiêu đề công việc nhất quán.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CareerListing } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { workModes } from "../../../lib/viec-lam";
import { CareerIcon } from "./bieu-tuong-viec-lam";
import { jobDeadline } from "./hien-thi-tin-tuyen-dung";
import "./tieu-de-cong-viec.css";

export function JobHoverHint() {
  return (
    <p className="job-hover-hint">
      <CareerIcon name="info" />
      <span>
        <strong>Gợi ý:</strong>{" "}
        <span className="job-hover-desktop">
          Di chuột vào tiêu đề việc làm để xem thêm thông tin chi tiết.
        </span>
        <span className="job-hover-touch">
          Chạm vào tiêu đề việc làm để xem thông tin chi tiết.
        </span>
      </span>
    </p>
  );
}

export function JobTitle({ job }: { job: CareerListing }) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [position, setPosition] = useState<{
    left: number;
    top: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const open = Boolean(position);

  const cancelTimers = useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);
  function show() {
    cancelTimers();
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(400, window.innerWidth - 32);
    let height = Math.min(360, window.innerHeight - 32);
    let left = Math.max(
      16,
      Math.min(rect.left, window.innerWidth - width - 16),
    );
    let top = Math.max(
      16,
      Math.min(rect.top, window.innerHeight - height - 16),
    );
    if (rect.right + width + 24 <= window.innerWidth) {
      left = rect.right + 8;
    } else if (rect.left >= width + 24) {
      left = rect.left - width - 8;
    } else {
      const below = window.innerHeight - rect.bottom - 24;
      const above = rect.top - 24;
      const useBelow = below >= above;
      height = Math.max(80, Math.min(height, useBelow ? below : above));
      top = useBelow ? rect.bottom + 8 : rect.top - height - 8;
    }
    setPosition({
      width,
      left,
      top: Math.max(16, top),
      maxHeight: height,
    });
  }
  function scheduleClose() {
    cancelTimers();
    closeTimer.current = setTimeout(() => setPosition(null), 160);
  }
  useEffect(() => () => cancelTimers(), [cancelTimers]);
  useEffect(() => {
    if (!open) return;
    const close = () => {
      cancelTimers();
      setPosition(null);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const handleScroll = (event: Event) => {
      const tooltip = document.getElementById(id);
      if (event.target instanceof Node && tooltip?.contains(event.target))
        return;
      close();
    };
    window.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open, cancelTimers, id]);

  return (
    <span
      ref={anchor}
      className="job-title-wrap"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        cancelTimers();
        openTimer.current = setTimeout(show, 240);
      }}
      onPointerLeave={scheduleClose}
      onFocusCapture={() => {
        cancelTimers();
        // Let the browser finish scrolling the focused title into view first.
        openTimer.current = setTimeout(show, 120);
      }}
      onBlurCapture={() => {
        cancelTimers();
        setPosition(null);
      }}
    >
      <Link
        href={`/career/jobs/${job.id}`}
        aria-describedby={open ? id : undefined}
        onClick={() => {
          cancelTimers();
          setPosition(null);
        }}
      >
        {job.title}
      </Link>
      {position &&
        createPortal(
          <div
            className="job-title-tooltip"
            role="tooltip"
            id={id}
            style={position}
            onPointerEnter={cancelTimers}
            onPointerLeave={scheduleClose}
          >
            <strong>{job.title}</strong>
            <span className="job-tooltip-company">
              {job.company}
              {job.demo && " · Tin minh họa"}
            </span>
            <span className="job-tooltip-salary">
              {job.salary ?? "Chưa cập nhật mức lương"}
            </span>
            <span className="job-tooltip-facts">
              <span>
                <CareerIcon name="pin" />
                {job.location}
              </span>
              <span>
                <CareerIcon name="briefcase" />
                {job.details?.experience ??
                  job.experience ??
                  "Chưa cập nhật kinh nghiệm"}
              </span>
              <span>
                <CareerIcon name="monitor" />
                {workModes[job.mode]}
              </span>
              {job.details?.deadline && (
                <span>
                  <CareerIcon name="calendar" />
                  Hạn nộp: {jobDeadline(job.details.deadline)}
                </span>
              )}
            </span>
            <span className="job-tooltip-copy">{job.description}</span>
            <span className="job-tooltip-footer">
              Nhấn tiêu đề để xem toàn bộ thông tin <CareerIcon name="arrow" />
            </span>
          </div>,
          document.body,
        )}
    </span>
  );
}
