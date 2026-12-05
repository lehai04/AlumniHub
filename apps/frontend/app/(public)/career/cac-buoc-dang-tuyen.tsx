/**
 * VAI TRÒ: Điều khiển biểu mẫu đăng tuyển qua từng bước.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  jobSalary,
  postingErrors,
  postingFromJob,
} from "../../../lib/dang-tin-tuyen-dung";
import { industries } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { type Job, type JobDetails, workModes } from "../../../lib/viec-lam";
import { LocationFields } from "../../components/o-chon-dia-diem";
import { CareerIcon } from "./bieu-tuong-viec-lam";
import { JobDetailView } from "./hien-thi-tin-tuyen-dung";
import "./dang-tin-tuyen-dung.css";

const steps = [
  "Thông tin tuyển dụng",
  "Mức lương & địa điểm",
  "Nội dung công việc",
  "Cấu hình ứng tuyển",
  "Xem trước & gửi duyệt",
];
export function JobPostingWizard({
  job,
  previous,
  preview,
  today,
  onClose,
  onSaved,
}: {
  job?: Job;
  previous?: Job;
  preview: boolean;
  today: string;
  onClose: () => void;
  onSaved: (job: Job, done: boolean) => void;
}) {
  const [data, setData] = useState(() => postingFromJob(job, previous));
  const [record, setRecord] = useState(job);
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [savedSignature, setSavedSignature] = useState(() =>
    JSON.stringify(postingFromJob(job, previous)),
  );
  const dirty = JSON.stringify(data) !== savedSignature;
  const top = useRef<HTMLElement>(null);
  useEffect(() => {
    // Đưa người dùng về đầu bước mới, tránh kẹt ở cuối form dài trên điện thoại.
    top.current
      ?.querySelector<HTMLElement>(`[data-posting-step="${step}"]`)
      ?.focus({ preventScroll: true });
    top.current?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [step]);
  function detail<K extends keyof JobDetails>(key: K, value: JobDetails[K]) {
    setData((data) => ({
      ...data,
      details: { ...data.details, [key]: value },
    }));
  }
  function close() {
    if (
      !dirty ||
      window.confirm("Nội dung chưa lưu. Bạn có muốn rời trình đăng tin?")
    )
      onClose();
  }
  async function save(publish: boolean) {
    // Lưu nháp cho phép thiếu nội dung; gửi đăng hoặc sửa tin đã công bố phải kiểm tra đầy đủ.
    const payload = data;
    const errors = postingErrors(
      payload,
      publish || Boolean(record?.published_at),
      today,
    );
    if (errors.length) {
      setMessage(errors.join(" "));
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      let saved: Job;
      // Chế độ xem thử chỉ cập nhật dữ liệu trong giao diện, không ghi tin lên API.
      if (preview)
        saved = {
          ...record,
          ...data,
          id: record?.id ?? crypto.randomUUID(),
          created_at: record?.created_at ?? new Date().toISOString(),
          published_at: publish
            ? (record?.published_at ?? new Date().toISOString())
            : (record?.published_at ?? null),
          closed_at: record?.closed_at ?? null,
          application_count: record?.application_count ?? 0,
        };
      else {
        const response = await fetch(
          `/api/career/own-jobs${record ? `/${record.id}` : ""}`,
          {
            method: record ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, publish }),
            signal: AbortSignal.timeout(15000),
          },
        );
        if (!response.ok) {
          const body = await response.json();
          setMessage(
            body.error === "invalid_career_fields"
              ? "Kiểm tra nội dung bắt buộc, khoảng lương, hạn nộp và thông tin liên hệ."
              : body.error === "job_closed"
                ? "Tin đã đóng, không thể đăng lại."
                : "Chưa lưu được tin. Kiểm tra phiên đăng nhập và thử lại.",
          );
          return;
        }
        saved = await response.json();
      }
      setRecord(saved);
      setSavedSignature(JSON.stringify(data));
      setMessage(preview ? "Đã lưu trong bản demo." : "Đã lưu tin tuyển dụng.");
      onSaved(saved, publish);
    } catch {
      setMessage(
        "Không kết nối được máy chủ. Nội dung vẫn được giữ trong biểu mẫu để bạn thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }
  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Chỉ bước cuối mới gửi đăng; các bước trước giữ dữ liệu trong state để tiếp tục chỉnh.
    if (step === 4) {
      void save(true);
      return;
    }
    setStep(step + 1);
    setVisited(Math.max(visited, step + 1));
    setMessage("");
  }
  const d = data.details;
  return (
    <section
      ref={top}
      className="posting-wizard"
      aria-labelledby="posting-title"
    >
      <header className="posting-heading">
        <div>
          <button type="button" onClick={close} disabled={busy}>
            ← Quản lý tin tuyển dụng
          </button>
          <h1 id="posting-title">
            {job ? "Chỉnh sửa tin tuyển dụng" : "Đăng tin tuyển dụng"}
          </h1>
          <p>
            Hoàn thiện nội dung và xem trước cách tin hiển thị với ứng viên.
          </p>
        </div>
        <span>
          {preview
            ? "Bản demo"
            : dirty
              ? "Có thay đổi chưa lưu"
              : record
                ? "Đã lưu"
                : "Tin mới"}
        </span>
      </header>
      <nav className="posting-steps" aria-label="Các bước đăng tin">
        {steps.map((label, index) => (
          <button
            type="button"
            key={label}
            aria-current={step === index ? "step" : undefined}
            disabled={index > visited || busy}
            onClick={() => {
              setStep(index);
              setMessage("");
            }}
          >
            <span>
              {index < step ? <CareerIcon name="check" /> : index + 1}
            </span>
            <strong>{label}</strong>
          </button>
        ))}
      </nav>
      <div className="posting-layout">
        <form onSubmit={next} className="posting-form">
          <div className="posting-section-heading">
            <span>Bước {step + 1}/5</span>
            <h2 data-posting-step={step} tabIndex={-1}>
              {steps[step]}
            </h2>
            <p>
              {step === 4
                ? "Kiểm tra lần cuối. Tin chỉ công khai sau khi được phê duyệt."
                : "Các trường có dấu * cần được điền để tiếp tục."}
            </p>
          </div>
          {step === 0 && (
            <div className="posting-fields">
              <label className="posting-wide">
                Tiêu đề tuyển dụng *
                <input
                  value={data.title}
                  onChange={(event) =>
                    setData({ ...data, title: event.target.value })
                  }
                  maxLength={160}
                  required
                  placeholder="Ví dụ: Chuyên viên Marketing"
                />
              </label>
              <label className="posting-wide">
                Tên đơn vị tuyển dụng *
                <input
                  value={data.company}
                  onChange={(event) =>
                    setData({ ...data, company: event.target.value })
                  }
                  maxLength={160}
                  required
                />
              </label>
              <label>
                Ngành nghề *
                <select
                  value={d.category}
                  onChange={(event) => detail("category", event.target.value)}
                  required
                >
                  <option value="">Chọn ngành nghề</option>
                  {industries.map(([label]) => (
                    <option key={label}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                Cấp bậc
                <select
                  value={d.level}
                  onChange={(event) => detail("level", event.target.value)}
                >
                  {[
                    "Nhân viên",
                    "Chuyên viên",
                    "Trưởng nhóm",
                    "Quản lý",
                    "Thực tập sinh",
                  ].map((label) => (
                    <option key={label}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                Loại công việc
                <select
                  value={d.employment}
                  onChange={(event) =>
                    detail(
                      "employment",
                      event.target.value as JobDetails["employment"],
                    )
                  }
                >
                  <option value="full-time">Toàn thời gian</option>
                  <option value="part-time">Bán thời gian</option>
                  <option value="intern">Thực tập</option>
                  <option value="freelance">Freelance</option>
                </select>
              </label>
              <label>
                Số lượng cần tuyển *
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={d.vacancies}
                  onChange={(event) =>
                    detail("vacancies", Number(event.target.value))
                  }
                  required
                />
              </label>
              <label>
                Kinh nghiệm
                <select
                  value={d.experience}
                  onChange={(event) => detail("experience", event.target.value)}
                >
                  {[
                    "Không yêu cầu",
                    "Dưới 1 năm",
                    "1 – 2 năm",
                    "2 – 3 năm",
                    "3 – 5 năm",
                    "Trên 5 năm",
                  ].map((label) => (
                    <option key={label}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                Trình độ học vấn
                <input
                  value={d.education ?? ""}
                  onChange={(event) => detail("education", event.target.value)}
                  maxLength={120}
                />
              </label>
            </div>
          )}
          {step === 1 && (
            <div className="posting-fields">
              <label>
                Hình thức làm việc
                <select
                  value={data.mode}
                  onChange={(event) =>
                    setData({
                      ...data,
                      mode: event.target.value as Job["mode"],
                    })
                  }
                >
                  {Object.entries(workModes).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <LocationFields
                required
                value={{
                  province: data.location,
                  provinceCode: d.provinceCode,
                  wardCode: d.wardCode,
                  wardName: d.wardName,
                }}
                onChange={(next) =>
                  setData((current) => ({
                    ...current,
                    location: next.province,
                    details: {
                      ...current.details,
                      provinceCode: next.provinceCode ?? "",
                      provinceName: next.province,
                      wardCode: next.wardCode ?? "",
                      wardName: next.wardName ?? "",
                    },
                  }))
                }
              />
              <label>
                Mức lương
                <select
                  value={d.salaryMode}
                  onChange={(event) =>
                    detail(
                      "salaryMode",
                      event.target.value as JobDetails["salaryMode"],
                    )
                  }
                >
                  <option value="negotiable">Thỏa thuận</option>
                  <option value="range">Khoảng lương (VNĐ/tháng)</option>
                </select>
              </label>
              <label>
                Hạn nhận hồ sơ *
                <input
                  type="date"
                  value={d.deadline}
                  min={today}
                  onChange={(event) => detail("deadline", event.target.value)}
                  onInput={(event) =>
                    detail("deadline", event.currentTarget.value)
                  }
                  required
                />
              </label>
              <label>
                Đơn vị tiền tệ
                <select
                  value={d.currency ?? "VND"}
                  onChange={(event) =>
                    detail("currency", event.target.value as "VND" | "USD")
                  }
                >
                  <option value="VND">VNĐ/tháng</option>
                  <option value="USD">USD/tháng</option>
                </select>
              </label>
              {d.salaryMode === "range" && (
                <>
                  <label>
                    Lương từ (VNĐ) *
                    <input
                      type="number"
                      min={1}
                      max={1000000000}
                      step={1}
                      value={d.salaryMin ?? ""}
                      onChange={(event) =>
                        detail(
                          "salaryMin",
                          event.target.value
                            ? Number(event.target.value)
                            : null,
                        )
                      }
                      required
                    />
                  </label>
                  <label>
                    Đến (VNĐ) *
                    <input
                      type="number"
                      min={d.salaryMin ?? 1}
                      max={1000000000}
                      step={1}
                      value={d.salaryMax ?? ""}
                      onChange={(event) =>
                        detail(
                          "salaryMax",
                          event.target.value
                            ? Number(event.target.value)
                            : null,
                        )
                      }
                      required
                    />
                  </label>
                </>
              )}
            </div>
          )}
          {step === 2 && (
            <div className="posting-fields">
              {(
                [
                  ["skills", "Kỹ năng cần thiết", 1500],
                  ["schedule", "Thời gian làm việc", 500],
                  ["address", "Địa điểm chi tiết", 500],
                  ["process", "Quy trình tuyển dụng", 2000],
                ] as const
              ).map(([key, label, max]) => (
                <label className="posting-wide" key={key}>
                  {label}
                  <textarea
                    value={d[key] ?? ""}
                    onChange={(event) => detail(key, event.target.value)}
                    maxLength={max}
                    rows={3}
                  />
                </label>
              ))}
              <label className="posting-wide">
                Mô tả công việc *
                <textarea
                  value={data.description}
                  onChange={(event) =>
                    setData({ ...data, description: event.target.value })
                  }
                  maxLength={6000}
                  required
                  placeholder="Nhiệm vụ chính, trách nhiệm và thời gian làm việc…"
                />
                <small>{data.description.length}/6000 ký tự</small>
              </label>
              <label className="posting-wide">
                Yêu cầu ứng viên *
                <textarea
                  value={d.requirements}
                  onChange={(event) =>
                    detail("requirements", event.target.value)
                  }
                  maxLength={6000}
                  required
                  placeholder="Kinh nghiệm, kiến thức và kỹ năng cần có…"
                />
              </label>
              <label className="posting-wide">
                Quyền lợi *
                <textarea
                  value={d.benefits}
                  onChange={(event) => detail("benefits", event.target.value)}
                  maxLength={6000}
                  required
                  placeholder="Lương thưởng, bảo hiểm, đào tạo và chế độ làm việc…"
                />
              </label>
            </div>
          )}
          {step === 3 && (
            <div className="posting-fields">
              <label className="posting-wide">
                Câu hỏi sàng lọc (mỗi dòng một câu, thêm * ở đầu câu bắt buộc)
                <textarea
                  value={(d.screeningQuestions ?? [])
                    .map(
                      (question) =>
                        `${question.required ? "* " : ""}${question.label}`,
                    )
                    .join("\n")}
                  onChange={(event) =>
                    detail(
                      "screeningQuestions",
                      event.target.value
                        .split("\n")
                        .filter((line) => line.trim())
                        .slice(0, 10)
                        .map((line, index) => ({
                          id: `q-${index + 1}`,
                          label: line.replace(/^\*\s*/, ""),
                          required: line.startsWith("*"),
                        })),
                    )
                  }
                  rows={5}
                  maxLength={3000}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={d.urgent ?? false}
                  onChange={(event) => detail("urgent", event.target.checked)}
                />
                Đang tuyển gấp
              </label>
              <label className="posting-wide">
                Giới thiệu doanh nghiệp
                <textarea
                  value={d.companyIntro}
                  onChange={(event) =>
                    detail("companyIntro", event.target.value)
                  }
                  maxLength={2000}
                  placeholder="Lĩnh vực hoạt động và môi trường làm việc…"
                />
              </label>
              <label className="posting-wide">
                Website doanh nghiệp (HTTPS)
                <input
                  type="url"
                  pattern="https://.*"
                  value={d.website}
                  onChange={(event) => detail("website", event.target.value)}
                  maxLength={300}
                  placeholder="https://congty.vn"
                />
              </label>
              <label>
                Người liên hệ *
                <input
                  value={d.contactName}
                  onChange={(event) =>
                    detail("contactName", event.target.value)
                  }
                  maxLength={120}
                  required
                />
              </label>
              <label>
                Email liên hệ *
                <input
                  type="email"
                  value={d.contactEmail}
                  onChange={(event) =>
                    detail("contactEmail", event.target.value)
                  }
                  maxLength={254}
                  required
                />
              </label>
              <label>
                Số điện thoại liên hệ
                <input
                  type="tel"
                  value={d.contactPhone}
                  onChange={(event) =>
                    detail("contactPhone", event.target.value)
                  }
                  maxLength={20}
                  pattern="[+0-9 ()\-]{9,20}"
                />
              </label>
              <p className="posting-info posting-wide">
                <CareerIcon name="info" />
                Liên hệ sẽ hiển thị trên tin. Hồ sơ ứng tuyển được quản lý tại
                Alumni Hub; hệ thống không tự gửi CV đến email này.
              </p>
            </div>
          )}
          {step === 4 && (
            <JobDetailView
              compact
              job={{
                ...data,
                company: data.company,
                id: record?.id ?? "draft",
                published_at: null,
                closed_at: null,
                salary: jobSalary(d),
              }}
              actions={<p>Tin sẽ được kiểm duyệt trước khi công khai.</p>}
            />
          )}
          <p role="status" className="posting-message">
            {message}
          </p>
          <footer className="posting-actions">
            <button
              type="button"
              className="button button-outline"
              disabled={busy}
              onClick={() => void save(false)}
            >
              {record?.published_at ? "Lưu thay đổi" : "Lưu nháp"}
            </button>
            <div>
              {step > 0 && (
                <button
                  type="button"
                  className="button button-outline"
                  disabled={busy}
                  onClick={() => {
                    setStep(step - 1);
                    setMessage("");
                  }}
                >
                  ← Quay lại
                </button>
              )}
              <button
                type="submit"
                className="button button-primary"
                disabled={busy || Boolean(record?.closed_at)}
              >
                {busy
                  ? "Đang lưu…"
                  : step < 4
                    ? "Tiếp tục →"
                    : record?.closed_at
                      ? "Tin đã đóng"
                      : record?.published_at
                        ? "Cập nhật & hoàn tất"
                        : "Gửi kiểm duyệt"}
              </button>
            </div>
          </footer>
        </form>
        <aside className="posting-summary">
          <span className="posting-summary-icon">
            <CareerIcon name="briefcase" />
          </span>
          <h2>Tóm tắt tin tuyển dụng</h2>
          <h3>{data.title || "Vị trí đang tuyển"}</h3>
          <p>{data.company || "Tên doanh nghiệp"}</p>
          <dl>
            <div>
              <dt>Mức lương</dt>
              <dd>{jobSalary(d)}</dd>
            </div>
            <div>
              <dt>Địa điểm</dt>
              <dd>{data.location || "Chưa cập nhật"}</dd>
            </div>
            <div>
              <dt>Số lượng</dt>
              <dd>{d.vacancies} người</dd>
            </div>
            <div>
              <dt>Hạn nhận hồ sơ</dt>
              <dd>{d.deadline || "Chưa chọn"}</dd>
            </div>
          </dl>
          <p className="posting-tip">
            Mô tả rõ công việc, yêu cầu và quyền lợi để ứng viên dễ đánh giá cơ
            hội.
          </p>
          {record && (
            <p className="posting-tip">
              Bản nháp đã được lưu. Bạn có thể quay lại từ danh sách quản lý
              tin.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
