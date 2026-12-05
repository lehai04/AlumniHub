/**
 * VAI TRÒ: Đăng nhập, đăng xuất và chuyển về trang được yêu cầu.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { type FormEvent, useId, useState } from "react";
import { mutate } from "../../lib/gui-thay-doi-du-lieu";
import { PasswordInput } from "./o-nhap-mat-khau";
import "./bieu-mau-dang-nhap.css";

export function SessionForm({
  signedIn,
  portal = "alumni",
  localAlumni = false,
  emailLabel = "Email",
}: {
  signedIn: boolean;
  portal?: "alumni" | "staff" | "unit";
  localAlumni?: boolean;
  emailLabel?: string;
}) {
  const passwordId = useId();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const unit = portal === "unit";
  const staff = portal === "staff" || unit;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    const failure = await mutate(
      unit
        ? "/api/unit/session"
        : staff
          ? "/api/admin/session"
          : "/api/session",
      signedIn ? "DELETE" : "POST",
      { ...Object.fromEntries(fields), rememberMe: fields.has("rememberMe") },
    );
    setError(failure ?? "");
    setPending(false);
    if (!failure) {
      if (unit) {
        window.location.replace(signedIn ? "/unit/login" : "/giving/manage");
        return;
      }
      if (staff) {
        window.location.replace(signedIn ? "/admin/login" : "/admin");
        return;
      }
      // Tải trang mới để header và dữ liệu cá nhân nhận đúng phiên vừa thay đổi.
      const next = new URLSearchParams(window.location.search).get("next");
      // Chỉ quay lại các đường dẫn nội bộ được cho phép; không chuyển đến URL tùy ý.
      const destination =
        next &&
        (next === "/alumni-card" ||
          next.startsWith("/career/") ||
          next === "/community" ||
          next.startsWith("/community?")) &&
        !/[\\\r\n]/.test(next)
          ? next
          : "/";
      window.location.replace(signedIn ? "/account" : destination);
    }
  }

  return (
    <form
      className={signedIn ? "session-signout" : "event-form"}
      method="post"
      onSubmit={submit}
    >
      {!signedIn && (
        <>
          {localAlumni ? (
            <input type="hidden" name="username" value="alumni" />
          ) : (
            <label>
              {staff ? "Tên đăng nhập" : emailLabel}
              <input
                name={staff ? "username" : "email"}
                type={staff ? "text" : "email"}
                placeholder={
                  !staff && emailLabel !== "Email"
                    ? "Email đã đăng ký"
                    : undefined
                }
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={staff ? 80 : 254}
              />
            </label>
          )}
          <label htmlFor={passwordId}>
            Mật khẩu
            <PasswordInput
              id={passwordId}
              name="password"
              aria-label="Mật khẩu"
              autoComplete="current-password"
              maxLength={128}
              required
            />
          </label>
          <label className="session-remember">
            <input type="checkbox" name="rememberMe" disabled={pending} />
            <span>Lưu đăng nhập</span>
          </label>
        </>
      )}
      <button
        className={signedIn ? "button button-outline" : "button button-primary"}
        type="submit"
        disabled={pending}
      >
        {signedIn ? "Đăng xuất" : "Đăng nhập"}
      </button>
      <output aria-live="polite">{error}</output>
    </form>
  );
}
