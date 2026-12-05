import Image from "next/image";
import { BrandMark } from "../../components/nhan-dien-thuong-hieu";
import "./the-kim-loai.css";

/** Nền trang trí tách riêng; tên, mã và barcode lấy từ hồ sơ thật. */
export function ReferenceAlumniCard({
  variant = "member",
  tier = "member",
  fullName,
  code,
}: {
  variant?: "hero" | "member";
  tier?: "member" | "engagement" | "ambassador";
  fullName?: string;
  code?: string | null;
}) {
  const personal =
    variant === "member" && Boolean(fullName?.trim() && code?.trim());
  const label =
    tier === "ambassador"
      ? "Ambassador"
      : tier === "engagement"
        ? "Connector"
        : "Member";
  return (
    <div
      className={`vlu-reference-card vlu-metal-card vlu-reference-card-${variant}${personal ? " vlu-reference-card-personal" : ""}`}
      data-tier={tier}
      role="img"
      aria-label={`Thẻ Alumni — ${label}${personal ? ` — ${fullName} — ${code}` : " — Mẫu thiết kế"}`}
    >
      <Image
        className="vlu-metal-art"
        src={`/assets/alumni-cards/lac-bird/${tier}-background.png`}
        alt=""
        fill
        sizes="(max-width: 760px) 90vw, 600px"
        unoptimized
      />
      <div className="vlu-metal-brand">
        <span className="vlu-metal-shield">
          <BrandMark />
        </span>
        <span className="vlu-metal-wordmark">
          <small>TRƯỜNG ĐẠI HỌC</small>
          <strong>VĂN LANG</strong>
        </span>
      </div>
      <span className="vlu-metal-heading">Văn Lang Alumni</span>
      <span className="vlu-metal-tier">{label}</span>
      <div className="vlu-card-identity vlu-metal-identity">
        <strong
          className={
            personal && (fullName?.length ?? 0) > 28
              ? "vlu-metal-name-long"
              : undefined
          }
          title={personal ? fullName : undefined}
        >
          {personal ? fullName : "Họ và tên"}
        </strong>
        <span>{personal ? code : "Mã Alumni"}</span>
      </div>
      {personal ? (
        <Image
          className="vlu-card-barcode vlu-metal-barcode"
          src="/api/applications/card-barcode"
          alt={`Mã vạch thẻ Alumni ${code}`}
          width={720}
          height={126}
          unoptimized
        />
      ) : (
        <span className="vlu-metal-barcode-placeholder" aria-hidden="true" />
      )}
    </div>
  );
}
