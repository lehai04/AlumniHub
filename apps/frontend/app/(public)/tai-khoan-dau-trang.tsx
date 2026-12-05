import Image from "next/image";
import { Suspense } from "react";
import type { GivingUnit } from "../../lib/dong-hanh-tai-tro";
import { readBackend, type Session } from "../../lib/ket-noi-may-chu";
import type { NotificationInbox, Profile } from "../../lib/viec-lam";
import { HeaderAccountMenu } from "./menu-tai-khoan-dau-trang";
import { HeaderNotifications } from "./thong-bao-dau-trang";
import "./tai-khoan-dau-trang.css";

async function optionalData<T>(path: string): Promise<T | null> {
  try {
    const response = await readBackend(path, true);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function HeaderAccount({
  account,
  unit,
}: {
  account: Session["account"];
  unit?: GivingUnit | null;
}) {
  const realAccount = !unit && account && !account.id.startsWith("local:");
  const member = Boolean(realAccount && account.role === "alumni");
  const [application, career, notices] = await Promise.all([
    realAccount
      ? optionalData<{ full_name: string; code: string | null }>(
          "/api/applications/mine",
        )
      : null,
    member ? optionalData<Profile>("/api/career/profile") : null,
    realAccount
      ? optionalData<NotificationInbox>("/api/career/notifications?view=inbox")
      : null,
  ]);
  const name =
    unit?.name ||
    application?.full_name ||
    career?.profile.fullName ||
    (account ? "Tài khoản Alumni" : "Đăng nhập");
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join("");
  const avatar = career?.profile.avatar;
  return (
    <div
      key={`header-account-v2:${account?.id ?? "guest"}`}
      className="header-actions header-member-actions"
    >
      {!unit && (
        <Suspense>
          <HeaderNotifications
            signedIn={Boolean(account)}
            enabled={Boolean(realAccount)}
            initialInbox={notices}
          />
        </Suspense>
      )}
      <HeaderAccountMenu
        signedIn={Boolean(unit || account)}
        unit={Boolean(unit)}
      >
        <span className="header-member-avatar" aria-hidden="true">
          {avatar ? (
            <Image src={avatar} alt="" width={40} height={40} unoptimized />
          ) : (
            initials
          )}
        </span>
        <span className="header-member-details">
          <strong title={name}>{name}</strong>
          <small>
            {unit
              ? "Đơn vị Khoa/Trường"
              : application?.code ||
                (account ? "Chưa có mã ALN" : "VLU Alumni Hub")}
          </small>
        </span>
      </HeaderAccountMenu>
    </div>
  );
}
