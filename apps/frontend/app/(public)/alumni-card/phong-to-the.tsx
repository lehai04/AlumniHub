"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CareerIcon } from "../career/bieu-tuong-viec-lam";
import { ReferenceAlumniCard } from "./the-do-van-lang";

export function PersonalCardPreview({
  tier,
  fullName,
  code,
}: {
  tier: "member" | "engagement" | "ambassador";
  fullName: string;
  code: string;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  return (
    <div className="member-card-visual">
      <figure className="hub-personal-card-art">
        <ReferenceAlumniCard tier={tier} fullName={fullName} code={code} />
      </figure>
      <div className="member-card-barcode-actions">
        <button type="button" onClick={() => setOpen(true)}>
          <CareerIcon name="eye" />
          Phóng to thẻ
        </button>
        <a href="/api/applications/card-barcode" download="ma-vach-alumni.png">
          <CareerIcon name="download" />
          Tải mã vạch
        </a>
      </div>
      <dialog
        className="member-card-dialog"
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            dialog.current?.close();
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        {open && (
          <div className="member-card-dialog-content">
            <header>
              <h2 id={titleId}>Thẻ Alumni của {fullName}</h2>
              <button
                type="button"
                onClick={() => dialog.current?.close()}
                aria-label="Đóng thẻ phóng to"
              >
                <CareerIcon name="close" />
              </button>
            </header>
            <ReferenceAlumniCard tier={tier} fullName={fullName} code={code} />
            <p>Mã Alumni: {code}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}
