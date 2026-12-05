/**
 * VAI TRÒ: Quản lý và tìm ứng viên dành cho nhà tuyển dụng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import {
  type Application,
  type ApplicationStatus,
  applicationStatuses,
} from "../../../lib/viec-lam";
import { ApplicationStatusForm } from "./bieu-mau-trang-thai-ung-tuyen";
import { CareerActionButton, CareerActionForm } from "./thao-tac-viec-lam";

const columns = [
  ["pending", "Hồ sơ mới"],
  ["reviewing", "Đang xem xét"],
  ["interview", "Phỏng vấn"],
  ["accepted", "Đã tuyển dụng"],
  ["rejected", "Không phù hợp"],
] as const;
const column = (status: ApplicationStatus) =>
  status === "viewed"
    ? "reviewing"
    : status === "interviewed"
      ? "interview"
      : status;
export function CandidateManager({
  jobId,
  applications,
}: {
  jobId: string;
  applications: Application[];
}) {
  const router = useRouter();
  const [view, setView] = useState("table");
  const [query, setQuery] = useState("");
  const [skills, setSkills] = useState("");
  const [experience, setExperience] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const visible = applications.filter(
    (item) =>
      item.candidate.fullName
        .toLocaleLowerCase("vi")
        .includes(query.toLocaleLowerCase("vi")) &&
      String(item.candidate.skills ?? "")
        .toLowerCase()
        .includes(skills.toLowerCase()) &&
      String(item.candidate.experience ?? "")
        .toLowerCase()
        .includes(experience.toLowerCase()),
  );
  const active = applications.find((item) => item.id === selected);
  async function move(id: string, status: ApplicationStatus) {
    if (busy) return;
    if (status === "interview") {
      setSelected(id);
      setMessage("Mở thông tin ứng viên và đặt lịch phỏng vấn bên dưới.");
      return;
    }
    setBusy(true);
    const error = await mutate(`/api/career/applications/${id}`, "PATCH", {
      status,
    });
    setBusy(false);
    setMessage(error ?? "Đã cập nhật trạng thái ứng viên.");
    if (!error) router.refresh();
  }
  return (
    <div>
      <div className="career-platform-toolbar">
        <label>
          Tên ứng viên
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          Kỹ năng
          <input
            value={skills}
            onChange={(event) => setSkills(event.target.value)}
          />
        </label>
        <label>
          Kinh nghiệm
          <input
            value={experience}
            onChange={(event) => setExperience(event.target.value)}
          />
        </label>
        <button
          type="button"
          className="button button-outline"
          aria-pressed={view === "table"}
          onClick={() => setView("table")}
        >
          Dạng bảng
        </button>
        <button
          type="button"
          className="button button-outline"
          aria-pressed={view === "board"}
          onClick={() => setView("board")}
        >
          Kanban
        </button>
        <a href={`/api/career/own-jobs/${jobId}/export`} download>
          Xuất CSV theo quyền
        </a>
      </div>
      <p role="status">{message}</p>
      {view === "table" ? (
        <div style={{ overflowX: "auto" }}>
          <table className="career-candidate-table">
            <thead>
              <tr>
                <th>Ứng viên</th>
                <th>Ngày nộp</th>
                <th>Trạng thái</th>
                <th>Hồ sơ</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.id}>
                  <td>{item.candidate.fullName}</td>
                  <td>
                    {new Date(item.submitted_at).toLocaleDateString("vi-VN", {
                      timeZone: "Asia/Ho_Chi_Minh",
                    })}
                  </td>
                  <td>{applicationStatuses[item.status]}</td>
                  <td>
                    <button type="button" onClick={() => setSelected(item.id)}>
                      Xem hồ sơ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="career-candidate-board">
          {columns.map(([status, label]) => (
            <section
              className="career-candidate-column"
              aria-label={label}
              key={status}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("text/plain");
                if (applications.some((item) => item.id === id))
                  void move(id, status);
              }}
            >
              <h2>{label}</h2>
              {visible
                .filter((item) => column(item.status) === status)
                .map((item) => (
                  <article
                    draggable={!busy}
                    key={item.id}
                    onDragStart={(event) =>
                      event.dataTransfer.setData("text/plain", item.id)
                    }
                  >
                    <h3>{item.candidate.fullName}</h3>
                    <p>{applicationStatuses[item.status]}</p>
                    <button type="button" onClick={() => setSelected(item.id)}>
                      Xem hồ sơ và cập nhật
                    </button>
                  </article>
                ))}
            </section>
          ))}
        </div>
      )}
      {!visible.length && (
        <p className="career-platform-card">
          Chưa có ứng viên phù hợp với điều kiện lọc.
        </p>
      )}
      {active && (
        <section className="career-platform-card">
          <h2>{active.candidate.fullName}</h2>
          <p>
            {active.candidate.specialty} · {active.candidate.cohort}
          </p>
          <p>
            {active.candidate.email} · {active.candidate.phone}
          </p>
          <p>{active.candidate.experience}</p>
          <p>{active.candidate.skills}</p>
          <p>{active.cover_letter}</p>
          {active.answers &&
            Object.entries(active.answers).map(([key, value]) => (
              <p key={key}>
                {key}: {value}
              </p>
            ))}
          <a href={`/api/career/applications/${active.id}/cv`} download>
            Tải CV đã nộp: {active.cv_name}
          </a>
          <ApplicationStatusForm
            application={active}
            key={`${active.id}:${active.status}`}
          />
          <details>
            <summary>Ghi chú nội bộ và ứng viên tiềm năng</summary>
            {active.notes?.map((note) => (
              <p key={note.id}>
                {note.starred ? "Ứng viên tiềm năng · " : ""}
                {note.body}
              </p>
            ))}
            <CareerActionForm
              endpoint={`/api/career/applications/${active.id}/notes`}
              booleans={["starred"]}
              label="Lưu ghi chú riêng"
            >
              <label>
                Nội dung
                <textarea name="body" maxLength={2000} required />
              </label>
              <label>
                <input type="checkbox" name="starred" />
                Đánh dấu ứng viên tiềm năng
              </label>
            </CareerActionForm>
          </details>
          <details>
            <summary>Mời phỏng vấn hoặc đổi lịch</summary>
            <InterviewForm application={active} />
            {active.interviews?.map((interview) => (
              <div className="career-platform-card" key={interview.id}>
                <p>
                  {new Date(interview.starts_at).toLocaleString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}{" "}
                  · {interview.response}
                </p>
                <p>{interview.response_note}</p>
                <InterviewForm
                  application={active}
                  interviewId={interview.id}
                />
                {interview.response !== "cancelled" && (
                  <CareerActionButton
                    endpoint={`/api/career/interviews/${interview.id}`}
                    method="PATCH"
                    body={{
                      response: "cancelled",
                      note: "Nhà tuyển dụng hủy lịch phỏng vấn",
                    }}
                    confirmation="Hủy lịch phỏng vấn và thông báo cho ứng viên?"
                  >
                    Hủy lịch
                  </CareerActionButton>
                )}
              </div>
            ))}
          </details>
          <h3>Lịch sử xử lý hồ sơ</h3>
          <ol className="career-history-list">
            {active.history?.map((history) => (
              <li key={history.id}>
                {new Date(history.created_at).toLocaleString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                })}{" "}
                ·{" "}
                {applicationStatuses[history.status as ApplicationStatus] ??
                  history.status}{" "}
                {history.note}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
function InterviewForm({
  application,
  interviewId,
}: {
  application: Application;
  interviewId?: string;
}) {
  return (
    <CareerActionForm
      endpoint={`/api/career/applications/${application.id}/interviews`}
      dates={["starts_at"]}
      label={interviewId ? "Gửi lịch thay đổi" : "Gửi lời mời phỏng vấn"}
    >
      {interviewId && <input type="hidden" name="id" value={interviewId} />}
      <label>
        Hình thức
        <select name="mode">
          <option value="onsite">Trực tiếp</option>
          <option value="online">Trực tuyến</option>
        </select>
      </label>
      <label>
        Ngày và giờ (giờ địa phương)
        <input type="datetime-local" name="starts_at" required />
      </label>
      <label>
        Địa điểm hoặc đường dẫn HTTPS
        <input name="location" required maxLength={500} />
      </label>
      <label>
        Người liên hệ
        <input name="contact" required maxLength={300} />
      </label>
      <label>
        Nội dung lời mời
        <textarea name="message" required maxLength={2000} />
      </label>
      <label>
        Tài liệu cần chuẩn bị
        <textarea name="preparation" maxLength={1500} />
      </label>
    </CareerActionForm>
  );
}
