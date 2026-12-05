"use client";

import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import type { Cv, Job } from "../../../lib/viec-lam";
import { CareerIcon } from "./bieu-tuong-viec-lam";

class ApplicationError extends Error {}

type Policy = { maxBytes: number; mimeTypes: string[] };
const formats: Record<string, { mime: string; label: string }> = {
  pdf: { mime: "application/pdf", label: "PDF" },
  doc: { mime: "application/msword", label: "DOC" },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    label: "DOCX",
  },
};
const apiErrors: Record<string, string> = {
  cv_limit:
    "Kho CV đã đủ 5 tệp. Hãy chọn CV đã có hoặc quản lý kho CV trong hồ sơ.",
  cv_format_required:
    "Tệp không đúng định dạng hoặc chứa nội dung không được hỗ trợ. Hãy chọn PDF, DOC, DOCX hợp lệ.",
  request_too_large:
    "Tệp vượt dung lượng máy chủ cho phép. Vui lòng chọn tệp nhỏ hơn.",
  cv_not_found: "CV không còn trong kho của bạn. Vui lòng chọn CV khác.",
  job_closed: "Tin tuyển dụng đã đóng hoặc hết hạn nhận hồ sơ.",
  already_applied:
    "Bạn đã ứng tuyển tin này. Hãy kiểm tra mục Việc làm đã ứng tuyển.",
  application_consent_required:
    "Bạn cần đồng ý chia sẻ thông tin trước khi gửi.",
  invalid_application:
    "Kiểm tra thông tin liên hệ và câu trả lời trước khi gửi lại.",
  authentication_required: "Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.",
  forbidden: "Bạn chưa có quyền ứng tuyển vào tin này.",
  verified_alumni_required:
    "Chức năng dành cho cựu sinh viên đã xác minh và được cấp thẻ Alumni.",
};
function failure(error: string) {
  return apiErrors[error] ?? "Chưa thể xử lý yêu cầu. Vui lòng thử lại.";
}
function sizeLabel(size: number) {
  return size < 1024
    ? `${size} B`
    : size < 1024 * 1024
      ? `${Number((size / 1024).toFixed(1))} KB`
      : `${Number((size / 1024 / 1024).toFixed(2))} MB`;
}

function Guidance({ policy }: { policy: Policy | null }) {
  return (
    <details className="application-guidance" open>
      <summary>Hướng dẫn ứng tuyển</summary>
      <div className="application-guidance-content">
        <div className="application-illustration" aria-hidden="true">
          <div className="application-paper">
            <CareerIcon name="user" />
            <b>CV</b>
            <i />
            <i />
            <i />
          </div>
          <div className="application-folder" />
          <span>
            <CareerIcon name="check" />
          </span>
        </div>
        <h3>Quy trình ứng tuyển</h3>
        <ol className="application-timeline">
          {(
            [
              [
                "send",
                "Gửi hồ sơ ứng tuyển",
                "Điền thông tin và gửi CV phù hợp với vị trí.",
              ],
              [
                "eye",
                "Nhà tuyển dụng xem xét",
                "Hồ sơ được chuyển đến nhà tuyển dụng để xét tuyển.",
              ],
              [
                "bell",
                "Nhận kết quả",
                "Theo dõi thông báo và mục Việc làm đã ứng tuyển.",
              ],
            ] as const
          ).map(([icon, heading, text]) => (
            <li key={icon}>
              <span>
                <CareerIcon name={icon} />
              </span>
              <div>
                <h4>{heading}</h4>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <section className="application-tip">
          <h3>
            <CareerIcon name="info" />
            Lưu ý khi ứng tuyển
          </h3>
          <ul>
            {[
              "Sử dụng CV cập nhật và đầy đủ thông tin.",
              "Kiểm tra thông tin liên hệ trước khi gửi.",
              "Thư giới thiệu nên phù hợp với vị trí ứng tuyển.",
              "Kiểm tra CV đã chọn trước khi nộp hồ sơ.",
            ].map((text) => (
              <li key={text}>
                <CareerIcon name="check" />
                {text}
              </li>
            ))}
          </ul>
        </section>
        <section className="application-formats">
          <h3>
            <CareerIcon name="file" />
            Định dạng hồ sơ hỗ trợ
          </h3>
          <div>
            {Object.values(formats)
              .filter((format) => policy?.mimeTypes.includes(format.mime))
              .map((format) => (
                <span key={format.label}>
                  <CareerIcon name="file" />
                  <b>{format.label}</b>
                </span>
              ))}
          </div>
          <p>
            {policy
              ? `Dung lượng tối đa: ${sizeLabel(policy.maxBytes)}/tệp`
              : "Đang kiểm tra cấu hình tải tệp…"}
          </p>
        </section>
      </div>
    </details>
  );
}

export function ApplicationForm({
  job,
  initialCvs,
  profile,
  onCancel,
  onDirty,
  onBusy,
  onSuccess,
}: {
  job: Job;
  initialCvs: Cv[];
  profile: Record<string, string>;
  onCancel: () => void;
  onDirty: () => void;
  onBusy: (busy: boolean) => void;
  onSuccess: (receipt: { submitted_at?: string }) => void;
}) {
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const uploaded = useRef<Cv | null>(null);
  const [cvs, setCvs] = useState(initialCvs);
  const [method, setMethod] = useState<"existing" | "new">("existing");
  const [selected, setSelected] = useState(
    initialCvs.find((cv) => cv.is_default)?.id ?? "",
  );
  const [values, setValues] = useState<Record<string, string>>({
    fullName: profile.fullName ?? "",
    email: profile.email ?? "",
    phone: profile.phone ?? "",
    coverLetter: "",
  });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [cvName, setCvName] = useState("");
  const [fileError, setFileError] = useState("");
  const [fileChecking, setFileChecking] = useState(false);
  const checkVersion = useRef(0);
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [configError, setConfigError] = useState(false);
  const [reload, setReload] = useState(0);
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<"idle" | "upload" | "apply">("idle");
  const [progress, setProgress] = useState(0);
  const [closed, setClosed] = useState(Boolean(job.closed_at || job.expired));
  const [dragging, setDragging] = useState(false);
  const questions = job.details?.screeningQuestions ?? [];
  const busy = phase !== "idle";
  // biome-ignore lint/correctness/useExhaustiveDependencies: reload deliberately retries the configuration request.
  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetch("/api/career/cvs/config", { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new ApplicationError();
          const value: Policy = await response.json();
          if (!value.maxBytes || !Array.isArray(value.mimeTypes))
            throw new ApplicationError();
          setPolicy(value);
          setConfigError(false);
        })
        .catch(() => {
          if (!controller.signal.aborted) setConfigError(true);
        }),
      fetch("/api/career/cvs", { signal: controller.signal })
        .then(async (response) => {
          if (response.ok) {
            const result: Cv[] = await response.json();
            if (Array.isArray(result)) setCvs(result);
          }
        })
        .catch(() => {}),
    ]);
    // Collapse guidance on small screens without changing the server-rendered markup.
    const guidance = form.current?.querySelector<HTMLDetailsElement>(
      ".application-guidance",
    );
    if (guidance)
      guidance.open = window.matchMedia("(min-width: 761px)").matches;
    return () => controller.abort();
  }, [reload]);
  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      try {
        const response = await fetch(`/api/career/jobs/${job.id}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const current = await response.json();
        if (current.closed_at || current.expired || current.has_applied)
          setClosed(true);
      } catch {
        /* Submission still uses the backend's authoritative checks. */
      }
    }
    const timer = window.setInterval(() => {
      void check();
    }, 30000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [job.id]);
  function validate() {
    const result: Record<string, string> = {};
    if (!values.fullName.trim()) result.fullName = "Vui lòng nhập họ và tên.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
      result.email = "Nhập địa chỉ email hợp lệ.";
    if (!/^\+?[\d ()-]{9,20}$/.test(values.phone.trim()))
      result.phone = "Nhập số điện thoại hợp lệ (9–20 ký tự).";
    for (const question of questions)
      if (question.required && !values[`answer:${question.id}`]?.trim())
        result[`answer:${question.id}`] = "Vui lòng trả lời câu hỏi này.";
    return result;
  }
  const valid = !Object.keys(validate()).length;
  const fileReady =
    method === "existing"
      ? cvs.some((cv) => cv.id === selected)
      : Boolean(
          file && cvName.trim() && !fileError && policy && cvs.length < 5,
        );
  async function chooseFile(next: File | null) {
    if (lock.current) return;
    const version = ++checkVersion.current;
    uploaded.current = null;
    setFileChecking(false);
    setFile(null);
    setFileError("");
    onDirty();
    if (!next) {
      setFileChecking(false);
      return;
    }
    const extension = next.name.split(".").pop()?.toLowerCase() ?? "";
    const format = formats[extension];
    if (
      !policy ||
      !format ||
      !policy.mimeTypes.includes(format.mime) ||
      (next.type && next.type !== format.mime)
    ) {
      setFileError("Chọn tệp PDF, DOC hoặc DOCX đúng định dạng.");
      return;
    }
    if (!next.size || next.size > policy.maxBytes) {
      setFileError(
        `Chọn tệp có dung lượng từ 1 byte đến ${sizeLabel(policy.maxBytes)}.`,
      );
      return;
    }
    setFileChecking(true);
    try {
      const bytes = new Uint8Array(await next.slice(0, 8).arrayBuffer());
      const signature = Array.from(bytes)
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
      if (
        (extension === "pdf" && !signature.startsWith("255044462d")) ||
        (extension === "doc" && signature !== "d0cf11e0a1b11ae1") ||
        (extension === "docx" && !signature.startsWith("504b0304"))
      )
        throw new ApplicationError();
      if (version === checkVersion.current) {
        setFile(next);
        setCvName(next.name.replace(/[\p{Cc}\\/]/gu, "").slice(0, 120));
      }
    } catch {
      if (version === checkVersion.current)
        setFileError(
          "Nội dung tệp không đúng định dạng. Vui lòng chọn tệp khác.",
        );
    } finally {
      if (version === checkVersion.current) setFileChecking(false);
    }
  }
  function upload(): Promise<Cv> {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new ApplicationError("Chọn CV trước khi gửi."));
        return;
      }
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/career/cvs");
      xhr.timeout = 60000;
      xhr.setRequestHeader(
        "Content-Type",
        formats[file.name.split(".").pop()?.toLowerCase() ?? ""].mime,
      );
      xhr.setRequestHeader("X-CV-Name", encodeURIComponent(cvName.trim()));
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable)
          setProgress(Math.round((event.loaded / event.total) * 100));
      };
      xhr.onerror = xhr.ontimeout = () =>
        reject(
          new ApplicationError(
            "Chưa nhận được xác nhận tải CV. Kiểm tra kho CV trước khi tải lại để tránh trùng tệp.",
          ),
        );
      xhr.onload = () => {
        try {
          const result = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300 && result.id)
            resolve(result);
          else reject(new ApplicationError(failure(result.error)));
        } catch {
          reject(
            new ApplicationError(
              "Chưa nhận được xác nhận tải CV. Kiểm tra kho CV trước khi tải lại.",
            ),
          );
        }
      };
      xhr.send(file);
    });
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const invalid = validate();
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      form.current
        ?.querySelector<HTMLElement>(`[name="${Object.keys(invalid)[0]}"]`)
        ?.focus();
      return;
    }
    if (!consent || !fileReady || closed || fileChecking) return;
    lock.current = true;
    onBusy(true);
    setMessage("");
    try {
      let cvId = selected;
      if (method === "new") {
        setPhase("upload");
        setProgress(0);
        const cv = uploaded.current ?? (await upload());
        uploaded.current = cv;
        setCvs((current) =>
          current.some((item) => item.id === cv.id)
            ? current
            : [cv, ...current],
        );
        setSelected(cv.id);
        setMethod("existing");
        cvId = cv.id;
      }
      setPhase("apply");
      const response = await fetch(`/api/career/jobs/${job.id}/apply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cvId,
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
          coverLetter: values.coverLetter,
          consent,
          answers: Object.fromEntries(
            questions.map((question) => [
              question.id,
              values[`answer:${question.id}`] ?? "",
            ]),
          ),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.error === "job_closed" || result.error === "already_applied")
          setClosed(true);
        throw new ApplicationError(failure(result.error));
      }
      if (!result.id)
        throw new ApplicationError(
          "Máy chủ chưa xác nhận hồ sơ. Vui lòng kiểm tra lịch sử ứng tuyển trước khi thử lại.",
        );
      onSuccess(result);
    } catch (error) {
      setMessage(
        error instanceof ApplicationError
          ? error.message
          : "Không kết nối được với máy chủ. Vui lòng kiểm tra lịch sử ứng tuyển trước khi thử lại.",
      );
    } finally {
      lock.current = false;
      onBusy(false);
      setPhase("idle");
    }
  }
  function field(
    name: string,
    label: string,
    icon: "user" | "mail" | "phone",
    type = "text",
    maxLength = 120,
  ) {
    return (
      <label
        className={`application-field application-field-${name}`}
        htmlFor={`${uid}-${name}`}
      >
        <span>
          {label} <em>*</em>
        </span>
        <span className="application-input">
          <CareerIcon name={icon} />
          <input
            id={`${uid}-${name}`}
            name={name}
            type={type}
            value={values[name]}
            required
            maxLength={maxLength}
            autoComplete={
              name === "fullName" ? "name" : name === "phone" ? "tel" : "email"
            }
            aria-invalid={Boolean(errors[name])}
            aria-describedby={errors[name] ? `${uid}-${name}-error` : undefined}
            onBlur={() =>
              setErrors((current) => ({
                ...current,
                [name]: validate()[name] ?? "",
              }))
            }
            onChange={(event) => {
              setValues((current) => ({
                ...current,
                [name]: event.target.value,
              }));
              setErrors((current) => ({ ...current, [name]: "" }));
            }}
          />
        </span>
        {errors[name] && (
          <small id={`${uid}-${name}-error`} className="application-error">
            {errors[name]}
          </small>
        )}
      </label>
    );
  }
  return (
    <form
      ref={form}
      className="application-form"
      onSubmit={submit}
      noValidate
      onChange={onDirty}
    >
      <div className="application-scroll">
        <div className="application-columns">
          <fieldset className="application-fields" disabled={busy}>
            <section className="application-section">
              <h3>
                <CareerIcon name="user" />
                Thông tin cá nhân
              </h3>
              <div className="application-contact">
                {field("fullName", "Họ và tên", "user")}
                {field("email", "Email", "mail", "email", 254)}
                {field("phone", "Số điện thoại", "phone", "tel", 20)}
              </div>
            </section>
            <section className="application-section">
              <h3>
                <CareerIcon name="file" />
                Hồ sơ ứng tuyển
              </h3>
              <span className="application-label">
                CV dùng để ứng tuyển <em>*</em>
              </span>
              <fieldset
                className="application-methods"
                aria-label="Phương thức chọn CV"
              >
                <button
                  type="button"
                  aria-pressed={method === "existing"}
                  onClick={() => {
                    setMethod("existing");
                    onDirty();
                  }}
                >
                  <CareerIcon name="folder" />
                  Sử dụng CV đã có
                </button>
                <button
                  type="button"
                  aria-pressed={method === "new"}
                  onClick={() => {
                    setMethod("new");
                    onDirty();
                  }}
                >
                  <CareerIcon name="upload" />
                  Tải CV mới
                </button>
              </fieldset>
              {method === "existing" ? (
                <div className="application-cv-list">
                  {cvs.length ? (
                    cvs.map((cv) => (
                      <div
                        key={cv.id}
                        className={`application-cv ${selected === cv.id ? "is-selected" : ""}`}
                      >
                        <label>
                          <input
                            type="radio"
                            name="cvId"
                            value={cv.id}
                            checked={selected === cv.id}
                            onChange={() => setSelected(cv.id)}
                          />
                          <CareerIcon name="file" />
                          <span>
                            <strong>{cv.name}</strong>
                            <small>
                              {Object.values(formats).find(
                                (format) => format.mime === cv.mime_type,
                              )?.label ?? "CV"}
                              {cv.is_default ? " · Mặc định" : ""}
                              {cv.created_at
                                ? ` · Đã thêm ${new Date(cv.created_at).toLocaleDateString("vi-VN")}`
                                : ""}
                              {cv.size ? ` · ${sizeLabel(cv.size)}` : ""}
                            </small>
                          </span>
                        </label>
                        <a
                          href={`/api/career/cvs/${cv.id}?inline=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Xem CV ${cv.name}`}
                        >
                          <CareerIcon name="eye" />
                        </a>
                      </div>
                    ))
                  ) : (
                    <div className="application-empty">
                      <CareerIcon name="folder" />
                      <p>
                        Bạn chưa có CV trong hồ sơ. Hãy tải CV mới để tiếp tục
                        ứng tuyển.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setMethod("new");
                          onDirty();
                        }}
                      >
                        Tải CV mới
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="application-upload">
                  {cvs.length >= 5 ? (
                    <p role="alert">{apiErrors.cv_limit}</p>
                  ) : (
                    <>
                      {!policy && (
                        <p role="status">
                          {configError
                            ? "Không tải được cấu hình tệp."
                            : "Đang kiểm tra cấu hình tải tệp…"}
                          {configError && (
                            <button
                              type="button"
                              onClick={() => setReload((value) => value + 1)}
                            >
                              Thử lại
                            </button>
                          )}
                        </p>
                      )}
                      <input
                        ref={fileInput}
                        className="application-file-input"
                        tabIndex={-1}
                        aria-label="Chọn tệp CV mới"
                        type="file"
                        accept={Object.keys(formats)
                          .filter((extension) =>
                            policy?.mimeTypes.includes(formats[extension].mime),
                          )
                          .map((extension) => `.${extension}`)
                          .join(",")}
                        disabled={!policy || busy}
                        onChange={(event) => {
                          void chooseFile(event.target.files?.[0] ?? null);
                          event.target.value = "";
                        }}
                      />
                      <button
                        className={`application-drop ${dragging ? "is-dragging" : ""}`}
                        type="button"
                        disabled={!policy}
                        onClick={() => fileInput.current?.click()}
                        onDragOver={(event) => {
                          event.preventDefault();
                          setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(event) => {
                          event.preventDefault();
                          setDragging(false);
                          if (!busy)
                            void chooseFile(
                              event.dataTransfer.files[0] ?? null,
                            );
                        }}
                      >
                        <CareerIcon name="upload" />
                        <strong>
                          {file
                            ? "Bấm để thay đổi tệp CV"
                            : "Kéo thả tệp vào đây hoặc bấm để chọn tệp"}
                        </strong>
                        <small>
                          {policy
                            ? `${Object.values(formats)
                                .filter((format) =>
                                  policy.mimeTypes.includes(format.mime),
                                )
                                .map((format) => format.label)
                                .join(
                                  ", ",
                                )} · Tối đa ${sizeLabel(policy.maxBytes)}`
                            : "Đang tải cấu hình…"}
                        </small>
                      </button>
                      {fileChecking && <p role="status">Đang kiểm tra tệp…</p>}
                      {file && (
                        <>
                          <div className="application-file-preview">
                            <CareerIcon name="file" />
                            <span>
                              <strong>{file.name}</strong>
                              <small>{sizeLabel(file.size)}</small>
                            </span>
                            <button
                              type="button"
                              aria-label="Xóa tệp đã chọn"
                              onClick={() => {
                                void chooseFile(null);
                              }}
                            >
                              <CareerIcon name="close" />
                            </button>
                          </div>
                          <label
                            className="application-field"
                            htmlFor={`${uid}-cvName`}
                          >
                            <span>
                              Tên CV <em>*</em>
                            </span>
                            <input
                              id={`${uid}-cvName`}
                              value={cvName}
                              required
                              maxLength={120}
                              onChange={(event) =>
                                setCvName(event.target.value)
                              }
                            />
                          </label>
                        </>
                      )}
                    </>
                  )}
                  {fileError && (
                    <p className="application-error" role="alert">
                      {fileError}
                    </p>
                  )}
                </div>
              )}
              <label
                className="application-field application-letter"
                htmlFor={`${uid}-letter`}
              >
                <span>
                  Thư giới thiệu <small>(tùy chọn)</small>
                </span>
                <textarea
                  id={`${uid}-letter`}
                  name="coverLetter"
                  rows={4}
                  maxLength={1000}
                  value={values.coverLetter}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      coverLetter: event.target.value,
                    }))
                  }
                  placeholder="Giới thiệu ngắn về bản thân, kinh nghiệm, điểm mạnh và lý do bạn phù hợp với vị trí này..."
                />
                <small className="application-counter">
                  {values.coverLetter.length}/1.000 ký tự
                </small>
              </label>
              {questions.map((question) => (
                <label
                  className="application-field"
                  key={question.id}
                  htmlFor={`${uid}-${question.id}`}
                >
                  <span>
                    {question.label}
                    {question.required && <em> *</em>}
                  </span>
                  <textarea
                    id={`${uid}-${question.id}`}
                    name={`answer:${question.id}`}
                    rows={2}
                    required={question.required}
                    maxLength={1000}
                    value={values[`answer:${question.id}`] ?? ""}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        [`answer:${question.id}`]: event.target.value,
                      }))
                    }
                    aria-invalid={Boolean(errors[`answer:${question.id}`])}
                    aria-describedby={
                      errors[`answer:${question.id}`]
                        ? `${uid}-${question.id}-error`
                        : undefined
                    }
                  />
                  {errors[`answer:${question.id}`] && (
                    <small
                      className="application-error"
                      id={`${uid}-${question.id}-error`}
                    >
                      {errors[`answer:${question.id}`]}
                    </small>
                  )}
                </label>
              ))}
              <label className="application-consent">
                <input
                  type="checkbox"
                  name="consent"
                  checked={consent}
                  onChange={(event) => setConsent(event.target.checked)}
                  required
                />
                <span>
                  Tôi đồng ý chia sẻ thông tin liên hệ và bản CV đã chọn với nhà
                  tuyển dụng của tin này để xét tuyển.
                </span>
              </label>
              <p className="application-privacy">
                <CareerIcon name="info" />
                Nhà tuyển dụng được phép xem bản CV đã nộp và các thông tin nghề
                nghiệp được chia sẻ tại thời điểm ứng tuyển.
              </p>
            </section>
          </fieldset>
          <Guidance policy={policy} />
        </div>
      </div>
      <footer className="application-footer">
        <div className="application-status" aria-live="polite">
          {phase === "upload" && (
            <>
              <span>Đang tải CV: {progress}%</span>
              <progress
                max={100}
                value={progress}
                aria-label="Tiến trình tải CV"
              />
            </>
          )}
          {phase === "apply" && <span>Đang gửi hồ sơ đến nhà tuyển dụng…</span>}
          {message && (
            <p role="alert" className="application-error">
              {message}
            </p>
          )}
          {closed && !message && (
            <p className="application-error">
              Tin đã đóng hoặc hết hạn nhận hồ sơ.
            </p>
          )}
        </div>
        <button
          type="button"
          className="button button-outline"
          onClick={onCancel}
          disabled={busy}
        >
          Hủy
        </button>
        <button
          type="submit"
          className="button button-primary"
          disabled={
            busy || closed || !valid || !fileReady || !consent || fileChecking
          }
        >
          {busy ? (
            <span className="application-spinner" aria-hidden="true" />
          ) : (
            <CareerIcon name="send" />
          )}
          {busy
            ? "Đang xử lý…"
            : method === "new"
              ? "Tải CV lên và ứng tuyển"
              : "Nộp hồ sơ"}
        </button>
      </footer>
    </form>
  );
}
