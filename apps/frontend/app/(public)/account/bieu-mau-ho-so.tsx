/**
 * VAI TRÒ: Thu thập thông tin đăng ký hồ sơ Alumni.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { type FormEvent, useId, useRef, useState } from "react";
import { applicationFieldError } from "../../../../backend/src/dinh-dang-ho-so";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import { vluMajorGroups } from "../../../lib/nganh-hoc-vlu";
import { PasswordInput } from "../../components/o-nhap-mat-khau";

const personal = [
  {
    name: "fullName",
    label: "Họ và tên",
    maxLength: 120,
    autoComplete: "name",
  },
  {
    name: "identifier",
    label: "MSSV",
    maxLength: 24,
    pattern: "[A-Za-z0-9]{4,24}",
    autoComplete: "off",
  },
  {
    name: "phone",
    label: "Số điện thoại",
    maxLength: 15,
    type: "tel",
    autoComplete: "tel",
  },
] as const;
const accountFields = [
  {
    name: "cohort",
    label: "Khóa theo học",
    maxLength: 30,
    placeholder: "Ví dụ: K24",
  },
  {
    name: "email",
    label: "Email đăng nhập",
    maxLength: 254,
    type: "email",
    autoComplete: "email",
  },
  {
    name: "password",
    label: "Mật khẩu",
    maxLength: 128,
    minLength: 8,
    type: "password",
    autoComplete: "new-password",
  },
  {
    name: "passwordConfirmation",
    label: "Nhập lại mật khẩu",
    maxLength: 128,
    minLength: 8,
    type: "password",
    autoComplete: "new-password",
  },
] as const;

export function ApplicationForm() {
  const formId = useId();
  const [step, setStep] = useState(0);
  const [identifierType, setIdentifierType] = useState("mssv");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  function changeStep(next: number) {
    setStep(next);
    setMessage("");
    requestAnimationFrame(() =>
      formRef.current
        ?.querySelector<HTMLInputElement | HTMLSelectElement>(
          `[data-step="${next}"] :is(input, select)`,
        )
        ?.focus({ preventScroll: true }),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    for (const name of ["phone", "identifier", "email"]) {
      const input = form.elements.namedItem(name) as HTMLInputElement;
      input.setCustomValidity(
        applicationFieldError(
          name,
          String(data.get(name) ?? ""),
          identifierType,
        ),
      );
    }
    const confirmation = form.elements.namedItem(
      "passwordConfirmation",
    ) as HTMLInputElement;
    confirmation.setCustomValidity(
      data.get("password") === data.get("passwordConfirmation")
        ? ""
        : "Mật khẩu nhập lại chưa khớp.",
    );
    // Kiểm tra từng bước để trình duyệt không cố focus trường đang ẩn.
    for (let index = 0; index <= step; index++) {
      const controls = form.querySelectorAll<
        HTMLInputElement | HTMLSelectElement
      >(`[data-step="${index}"] :is(input, select)`);
      const invalid = [...controls].find((input) => !input.checkValidity());
      if (invalid) {
        if (index !== step) setStep(index);
        requestAnimationFrame(() => invalid.reportValidity());
        return;
      }
    }
    if (step === 0) return changeStep(1);
    setPending(true);
    setMessage("");
    data.delete("passwordConfirmation");
    data.set("identifierType", identifierType);
    const failure = await mutate(
      "/api/applications",
      "POST",
      Object.fromEntries(data),
    );
    setPending(false);
    setMessage(
      failure ??
        "Đã nhận hồ sơ. Bạn có thể đăng nhập bằng email để theo dõi xét duyệt.",
    );
    if (!failure) {
      form.reset();
      setSuccess(true);
    }
  }

  return (
    <form
      ref={formRef}
      className="auth-form"
      method="post"
      noValidate
      onSubmit={submit}
    >
      <div className="auth-registration-heading">
        {!success && step === 1 && (
          <button
            type="button"
            className="auth-back"
            disabled={pending}
            onClick={() => changeStep(0)}
          >
            ← Quay lại
          </button>
        )}
        <h1 tabIndex={-1}>Đăng ký</h1>
      </div>
      {!success && (
        <>
          <p className="auth-step" aria-live="polite">
            Bước {step + 1}/2 ·{" "}
            {step === 0 ? "Thông tin cá nhân" : "Thông tin tài khoản"}
          </p>
          <fieldset
            className="auth-fields"
            data-step="0"
            hidden={step !== 0}
            disabled={pending}
          >
            <legend className="visually-hidden">Thông tin cá nhân</legend>
            <label>
              Loại giấy tờ
              <select
                name="identifierType"
                value={identifierType}
                onChange={(event) => {
                  setIdentifierType(event.currentTarget.value);
                  const input = formRef.current?.elements.namedItem(
                    "identifier",
                  ) as HTMLInputElement | null;
                  input?.setCustomValidity("");
                }}
              >
                <option value="mssv">Mã số sinh viên (MSSV)</option>
                <option value="cccd">Căn cước công dân (CCCD)</option>
              </select>
            </label>
            {personal.map(({ name, label, ...attributes }) => (
              <label key={name}>
                {name === "identifier" && identifierType === "cccd"
                  ? "CCCD"
                  : label}
                <input
                  {...attributes}
                  {...(name === "identifier" && identifierType === "cccd"
                    ? {
                        pattern: "[0-9]{12}",
                        minLength: 12,
                        maxLength: 12,
                        inputMode: "numeric" as const,
                      }
                    : {})}
                  name={name}
                  aria-label={
                    name === "identifier" && identifierType === "cccd"
                      ? "CCCD"
                      : label
                  }
                  required
                  onInput={(event) => event.currentTarget.setCustomValidity("")}
                />
              </label>
            ))}
          </fieldset>
          <fieldset
            className="auth-fields"
            data-step="1"
            hidden={step !== 1}
            disabled={pending}
          >
            <legend className="visually-hidden">Thông tin tài khoản</legend>
            <label htmlFor={`${formId}-faculty`}>
              Ngành theo học
              <select
                id={`${formId}-faculty`}
                name="faculty"
                defaultValue=""
                required
              >
                <option value="" disabled>
                  Chọn ngành theo học
                </option>
                {vluMajorGroups.map(({ label, majors }) => (
                  <optgroup key={label} label={label}>
                    {majors.map(([code, name]) => (
                      <option key={code} value={name}>
                        {name} – {code}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {accountFields.map(({ name, label, ...attributes }) => {
              const Input = name.startsWith("password")
                ? PasswordInput
                : "input";
              return (
                <label key={name} htmlFor={`${formId}-${name}`}>
                  {label}
                  <Input
                    {...attributes}
                    id={`${formId}-${name}`}
                    name={name}
                    aria-label={label}
                    required
                    onInput={(event) =>
                      event.currentTarget.setCustomValidity("")
                    }
                  />
                  {name === "password" && (
                    <small>
                      Tối thiểu 8 ký tự. Dùng mật khẩu riêng cho Alumni.
                    </small>
                  )}
                </label>
              );
            })}
            <label className="auth-confirm">
              <input type="checkbox" required />
              Tôi xác nhận thông tin đăng ký là chính xác.
            </label>
          </fieldset>
          <div className="auth-form-actions">
            <button
              className="button button-primary"
              type="submit"
              disabled={pending}
            >
              {pending ? "Đang gửi…" : step === 0 ? "Tiếp theo →" : "Đăng ký"}
            </button>
          </div>
        </>
      )}
      <output
        className={success ? "auth-success" : undefined}
        aria-live="polite"
      >
        {message}
      </output>
    </form>
  );
}
