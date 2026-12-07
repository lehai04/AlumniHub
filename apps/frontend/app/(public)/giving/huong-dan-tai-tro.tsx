"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  type GivingContent,
  givingMoney,
} from "../../../lib/dong-hanh-tai-tro";
import "./huong-dan-tai-tro.css";

export type GivingInstructions = Pick<
  GivingContent,
  | "title"
  | "bankName"
  | "bankAccount"
  | "bankHolder"
  | "contactName"
  | "contactEmail"
  | "contactPhone"
>;

export function GivingRegistrationSuccess({
  id,
  kind,
  amount,
  instructions,
}: {
  id: string;
  kind: string;
  amount: number;
  instructions: GivingInstructions;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [copyStatus, setCopyStatus] = useState("");
  const money = kind === "money";
  const transferNote = `VLU ${id}`;
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el?.open) el.close();
    };
  }, []);
  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(`Đã sao chép ${label}.`);
    } catch {
      setCopyStatus(
        "Không thể tự sao chép. Bạn có thể chọn và sao chép thông tin trực tiếp.",
      );
    }
  }
  return (
    <>
      <div className="giving-registration-success" role="status">
        <h3>Đăng ký thành công</h3>
        <p>
          Mã tài trợ: <strong className="giving-confirmation-code">{id}</strong>
        </p>
        <button
          ref={trigger}
          type="button"
          className="giving-button"
          onClick={() => dialog.current?.showModal()}
        >
          Xem hướng dẫn {money ? "chuyển khoản" : "bàn giao"}
        </button>
        <Link href="/giving/mine">Theo dõi đăng ký của tôi →</Link>
      </div>
      <dialog
        ref={dialog}
        className="giving-confirmation-dialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={() => trigger.current?.focus()}
      >
        <div className="giving-confirmation-content">
          <button
            className="giving-confirmation-close"
            type="button"
            aria-label="Đóng hướng dẫn"
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
          <span className="giving-confirmation-check" aria-hidden="true">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 12 4 4 8-8" />
            </svg>
          </span>
          <p className="giving-confirmation-eyebrow">ĐĂNG KÝ THÀNH CÔNG</p>
          <h2 id={titleId}>
            {money ? "Hướng dẫn chuyển khoản" : "Hướng dẫn bàn giao hiện vật"}
          </h2>
          <p className="giving-confirmation-description" id={descriptionId}>
            {instructions.title}
          </p>
          {money ? (
            <>
              {instructions.bankAccount.startsWith("DEMO-") && (
                <p className="giving-confirmation-demo">
                  Chương trình demo — không thực hiện chuyển khoản.
                </p>
              )}
              <div className="giving-confirmation-amount">
                <span>Số tiền đã đăng ký</span>
                <strong>{givingMoney(amount)}</strong>
              </div>
              <dl className="giving-confirmation-bank">
                <div>
                  <dt>Ngân hàng</dt>
                  <dd>{instructions.bankName}</dd>
                </div>
                <div>
                  <dt>Số tài khoản</dt>
                  <dd>
                    <strong>{instructions.bankAccount}</strong>
                    <button
                      type="button"
                      aria-label="Sao chép số tài khoản"
                      onClick={() =>
                        copy(instructions.bankAccount, "số tài khoản")
                      }
                    >
                      Sao chép
                    </button>
                  </dd>
                </div>
                <div>
                  <dt>Chủ tài khoản</dt>
                  <dd>{instructions.bankHolder}</dd>
                </div>
                <div>
                  <dt>Nội dung chuyển khoản</dt>
                  <dd>
                    <strong className="giving-confirmation-code">
                      {transferNote}
                    </strong>
                    <button
                      type="button"
                      aria-label="Sao chép nội dung chuyển khoản"
                      onClick={() =>
                        copy(transferNote, "nội dung chuyển khoản")
                      }
                    >
                      Sao chép
                    </button>
                  </dd>
                </div>
              </dl>
              <p className="giving-confirmation-note">
                Sử dụng đúng nội dung chuyển khoản để đơn vị đối soát. Sau khi
                chuyển, vào <strong>Tài trợ của tôi</strong> và chọn{" "}
                <strong>“Tôi đã chuyển tiền / bàn giao”</strong>. Đơn vị sẽ xác
                nhận khi tiếp nhận thực tế.
              </p>
            </>
          ) : (
            <>
              <p className="giving-confirmation-note">
                Liên hệ đơn vị phụ trách để thống nhất loại hiện vật, số lượng,
                địa điểm và thời gian bàn giao. Cung cấp mã tài trợ bên dưới khi
                trao đổi.
              </p>
              <dl className="giving-confirmation-bank">
                <div>
                  <dt>Mã tài trợ</dt>
                  <dd className="giving-confirmation-code">{id}</dd>
                </div>
                <div>
                  <dt>Người phụ trách</dt>
                  <dd>{instructions.contactName}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${instructions.contactEmail}`}>
                      {instructions.contactEmail}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Điện thoại</dt>
                  <dd>
                    <a
                      href={`tel:${instructions.contactPhone.replace(/[^+\d]/g, "")}`}
                    >
                      {instructions.contactPhone}
                    </a>
                  </dd>
                </div>
              </dl>
            </>
          )}
          <p className="giving-confirmation-copy-status" role="status">
            {copyStatus}
          </p>
          <div className="giving-confirmation-actions">
            <Link className="giving-button" href="/giving/mine">
              Theo dõi đăng ký
            </Link>
            <button
              className="giving-button giving-secondary"
              type="button"
              onClick={() => dialog.current?.close()}
            >
              Đóng
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
