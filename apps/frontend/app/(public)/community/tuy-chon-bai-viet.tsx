"use client";
import { useEffect, useState } from "react";
import {
  backgroundColors,
  type ComposerScreen,
  milestoneKinds,
  type PostDraft,
  type SharedItem,
  type TaggedPerson,
  validLink,
} from "../../../lib/soan-bai";
import { FeedIcon } from "./bieu-tuong-bang-tin";

export const screenTitles: Record<ComposerScreen, string> = {
  conflict: "Chuyển về nền trắng?",
  compose: "Tạo bài viết",
  more: "Thêm vào bài viết",
  tags: "Gắn thẻ cựu sinh viên",
  feeling: "Cảm xúc/Hoạt động",
  location: "Bạn đang ở đâu?",
  poll: "Thăm dò ý kiến",
  links: "Thêm liên kết",
  background: "Màu nền bài viết",
  events: "Chia sẻ sự kiện",
  jobs: "Chia sẻ việc làm",
  milestone: "Cột mốc đáng nhớ",
  schedule: "Lên lịch đăng",
  discard: "Lưu bài viết của bạn?",
};
const campuses = [
  "Trường Đại học Văn Lang – Cơ sở chính",
  "Trường Đại học Văn Lang – Cơ sở 1",
  "Trường Đại học Văn Lang – Cơ sở 2",
];
const feelings = [
  "😊 vui vẻ",
  "❤️ hạnh phúc",
  "🎓 tự hào",
  "🤩 hào hứng",
  "🙏 biết ơn",
  "💪 đầy động lực",
  "😌 bình yên",
];
const activities = [
  "💼 đang làm việc",
  "📚 đang học tập",
  "📅 đang tham gia sự kiện",
  "🤝 đang kết nối Alumni",
  "🎓 đang trở lại Văn Lang",
];
export function ComposerPanel({
  screen,
  draft,
  onApply,
  onBack,
  onSaveClose,
  onDiscard,
}: {
  screen: ComposerScreen;
  draft: PostDraft;
  onApply: (patch: Partial<PostDraft>) => void;
  onBack: () => void;
  onSaveClose: () => void;
  onDiscard: () => void;
}) {
  const [value, setValue] = useState(draft);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("feelings");
  const [people, setPeople] = useState<TaggedPerson[]>([]);
  const [items, setItems] = useState<SharedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [links, setLinks] = useState(draft.links.join("\n"));
  const [localDate, setLocalDate] = useState(() => {
    const d = draft.scheduled_at ? new Date(draft.scheduled_at) : null;
    return d
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
      : "";
  });
  useEffect(() => {
    if (!["tags", "events", "jobs"].includes(screen)) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      void fetch(
        screen === "tags"
          ? `/api/community/people?q=${encodeURIComponent(query)}`
          : `/api/community/attachments?kind=${screen}&q=${encodeURIComponent(query)}`,
        { signal: controller.signal },
      )
        .then(async (response) => {
          if (!response.ok)
            throw new Error("Không tải được danh sách. Vui lòng thử lại.");
          const data = await response.json();
          if (screen === "tags") setPeople(data);
          else setItems(data);
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [screen, query]);
  function extra(patch: Partial<PostDraft["extras"]>) {
    setValue((current) => ({
      ...current,
      extras: { ...current.extras, ...patch },
    }));
  }
  function confirm() {
    if (screen === "links") {
      const urls = links
        .split(/\r?\n/)
        .map((v) => v.trim())
        .filter(Boolean);
      if (urls.length > 10 || urls.some((v) => !validLink(v))) {
        setError(
          "Nhập tối đa 10 liên kết HTTP/HTTPS hợp lệ, mỗi dòng một địa chỉ.",
        );
        return;
      }
      onApply({ links: [...new Set(urls)] });
      return;
    }
    if (screen === "schedule") {
      const date = new Date(localDate);
      if (
        !localDate ||
        !Number.isFinite(date.getTime()) ||
        date.getTime() <= Date.now()
      ) {
        setError("Chọn thời gian trong tương lai.");
        return;
      }
      onApply({ scheduled_at: date.toISOString() });
      return;
    }
    if (screen === "poll") {
      const poll = value.extras.poll;
      if (
        !poll?.question.trim() ||
        poll.options.length < 2 ||
        poll.options.some((o) => !o.trim()) ||
        new Set(poll.options.map((o) => o.trim().toLowerCase())).size !==
          poll.options.length
      ) {
        setError("Nhập câu hỏi và từ 2 đến 10 lựa chọn khác nhau.");
        return;
      }
    }
    if (
      screen === "milestone" &&
      (!value.extras.milestone?.title.trim() || !value.extras.milestone.date)
    ) {
      setError("Nhập tên cột mốc và ngày diễn ra.");
      return;
    }
    onApply({ extras: value.extras });
  }
  const poll = value.extras.poll ?? {
    question: "",
    options: ["", ""],
    days: 7,
    multiple: false,
  };
  const milestone = value.extras.milestone ?? {
    kind: milestoneKinds[0],
    title: "",
    date: "",
    organization: "",
    description: "",
  };
  return (
    <div className="community-composer-panel">
      {screen === "discard" ? (
        <>
          <p>
            Bạn có thể lưu nháp để tiếp tục sau. Tệp đính kèm sẽ được tải lên
            khi lưu.
          </p>
          <div className="community-discard-actions">
            <button
              type="button"
              className="button button-primary"
              onClick={onSaveClose}
            >
              Lưu nháp và đóng
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={onDiscard}
            >
              Hủy bài viết
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={onBack}
            >
              Tiếp tục chỉnh sửa
            </button>
          </div>
        </>
      ) : (
        <>
          {["tags", "events", "jobs", "location", "feeling"].includes(
            screen,
          ) && (
            <label className="community-panel-search">
              <FeedIcon name="search" />
              <input
                aria-label={
                  screen === "tags"
                    ? "Tìm theo họ tên hoặc mã Alumni"
                    : "Tìm kiếm"
                }
                placeholder={
                  screen === "tags" ? "Tìm họ tên hoặc mã Alumni…" : "Tìm kiếm…"
                }
                value={query}
                maxLength={120}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          )}
          {screen === "tags" && (
            <>
              <div className="community-selected-tags">
                {value.extras.tagged_people?.map((person) => (
                  <button
                    type="button"
                    key={person.id}
                    onClick={() =>
                      extra({
                        tags: value.extras.tags.filter(
                          (id) => id !== person.id,
                        ),
                        tagged_people: value.extras.tagged_people?.filter(
                          (p) => p.id !== person.id,
                        ),
                      })
                    }
                  >
                    {person.full_name} <FeedIcon name="close" />
                  </button>
                ))}
              </div>
              <div className="community-panel-list">
                {people.map((person) => (
                  <button
                    type="button"
                    key={person.id}
                    aria-pressed={value.extras.tags.includes(person.id)}
                    onClick={() => {
                      if (value.extras.tags.includes(person.id)) {
                        extra({
                          tags: value.extras.tags.filter(
                            (id) => id !== person.id,
                          ),
                          tagged_people: value.extras.tagged_people?.filter(
                            (p) => p.id !== person.id,
                          ),
                        });
                      } else if (value.extras.tags.length < 20)
                        extra({
                          tags: [...value.extras.tags, person.id],
                          tagged_people: [
                            ...(value.extras.tagged_people ?? []),
                            person,
                          ],
                        });
                    }}
                  >
                    {person.avatar ? (
                      <img
                        src={person.avatar}
                        alt=""
                        className="community-picker-avatar"
                      />
                    ) : (
                      <span className="community-picker-avatar">
                        {person.full_name
                          .split(" ")
                          .slice(-2)
                          .map((p) => p[0])
                          .join("")}
                      </span>
                    )}
                    <span>
                      <strong>{person.full_name}</strong>
                      <small>
                        {[person.faculty, person.cohort]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                    {value.extras.tags.includes(person.id) && (
                      <FeedIcon name="check" />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
          {screen === "feeling" && (
            <>
              <div className="community-picker-tabs">
                <button
                  type="button"
                  aria-pressed={tab === "feelings"}
                  onClick={() => setTab("feelings")}
                >
                  Cảm xúc
                </button>
                <button
                  type="button"
                  aria-pressed={tab === "activities"}
                  onClick={() => setTab("activities")}
                >
                  Hoạt động
                </button>
              </div>
              <div className="community-panel-list">
                {(tab === "feelings" ? feelings : activities)
                  .filter((s) =>
                    s.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
                  )
                  .map((s) => (
                    <button
                      type="button"
                      key={s}
                      aria-pressed={value.extras.feeling === s}
                      onClick={() => extra({ feeling: s })}
                    >
                      {s}
                      {value.extras.feeling === s && <FeedIcon name="check" />}
                    </button>
                  ))}
              </div>
              <button
                type="button"
                className="community-text-button"
                onClick={() => extra({ feeling: "" })}
              >
                Xóa trạng thái
              </button>
            </>
          )}
          {screen === "location" && (
            <>
              <div className="community-panel-list">
                {campuses
                  .filter((s) =>
                    s.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
                  )
                  .map((s) => (
                    <button
                      type="button"
                      key={s}
                      aria-pressed={value.extras.location === s}
                      onClick={() => extra({ location: s })}
                    >
                      <FeedIcon name="pin" />
                      {s}
                    </button>
                  ))}
              </div>
              <label>
                Hoặc nhập địa điểm
                <input
                  value={value.extras.location}
                  maxLength={200}
                  placeholder="Tên địa điểm…"
                  onChange={(e) => extra({ location: e.target.value })}
                />
              </label>
              <p className="community-muted">
                Không cần cấp quyền truy cập vị trí.
              </p>
            </>
          )}
          {screen === "poll" && (
            <>
              <label>
                Câu hỏi
                <input
                  maxLength={300}
                  value={poll.question}
                  onChange={(e) =>
                    extra({ poll: { ...poll, question: e.target.value } })
                  }
                />
              </label>
              {poll.options.map((option, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: controlled input rows have no independent state and are never reordered.
                <div className="community-poll-option" key={`option-${index}`}>
                  <input
                    aria-label={`Lựa chọn ${index + 1}`}
                    maxLength={160}
                    placeholder={`Lựa chọn ${index + 1}`}
                    value={option}
                    onChange={(e) =>
                      extra({
                        poll: {
                          ...poll,
                          options: poll.options.map((o, i) =>
                            i === index ? e.target.value : o,
                          ),
                        },
                      })
                    }
                  />
                  <button
                    type="button"
                    aria-label={`Xóa lựa chọn ${index + 1}`}
                    disabled={poll.options.length <= 2}
                    onClick={() =>
                      extra({
                        poll: {
                          ...poll,
                          options: poll.options.filter((_, i) => i !== index),
                        },
                      })
                    }
                  >
                    <FeedIcon name="close" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="button button-outline"
                disabled={poll.options.length >= 10}
                onClick={() =>
                  extra({ poll: { ...poll, options: [...poll.options, ""] } })
                }
              >
                + Thêm lựa chọn
              </button>
              <label>
                Thời hạn tính từ lúc hiển thị
                <select
                  value={poll.days}
                  onChange={(e) =>
                    extra({ poll: { ...poll, days: Number(e.target.value) } })
                  }
                >
                  {[1, 3, 7, 14, 30].map((d) => (
                    <option key={d} value={d}>
                      {d} ngày
                    </option>
                  ))}
                </select>
              </label>
              <label className="community-checkbox">
                <input
                  type="checkbox"
                  checked={poll.multiple}
                  onChange={(e) =>
                    extra({ poll: { ...poll, multiple: e.target.checked } })
                  }
                />
                Cho phép chọn nhiều đáp án
              </label>
            </>
          )}
          {screen === "links" && (
            <label>
              Liên kết, mỗi dòng một địa chỉ
              <textarea
                rows={4}
                maxLength={20000}
                value={links}
                placeholder="https://…"
                onChange={(e) => setLinks(e.target.value)}
              />
            </label>
          )}
          {screen === "background" && (
            <>
              <p>
                Áp dụng cho bài văn bản tối đa 300 ký tự, không có ảnh, video,
                tài liệu hoặc poll.
              </p>
              <div className="community-background-swatches">
                {Object.entries(backgroundColors).map(([key, color]) => (
                  <button
                    type="button"
                    key={key}
                    title={color.label}
                    aria-label={color.label}
                    aria-pressed={value.extras.background === key}
                    style={{ background: color.background, color: color.color }}
                    onClick={() => extra({ background: key })}
                  >
                    {value.extras.background === key && (
                      <FeedIcon name="check" />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
          {(screen === "events" || screen === "jobs") && (
            <div className="community-panel-list">
              {items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={
                    (screen === "events"
                      ? value.extras.event
                      : value.extras.job) === item.id
                  }
                  onClick={() =>
                    extra(
                      screen === "events"
                        ? {
                            event: item.id,
                            event_preview: { ...item, slug: item.id },
                          }
                        : { job: item.id, job_preview: item },
                    )
                  }
                >
                  {screen === "events" && item.uploaded_cover ? (
                    <img
                      alt=""
                      src={`/api/events-content/${item.id}/image`}
                      className="community-share-thumbnail"
                    />
                  ) : screen === "jobs" && item.logo ? (
                    <img
                      alt=""
                      src={item.logo}
                      className="community-share-thumbnail"
                    />
                  ) : (
                    <FeedIcon
                      name={screen === "events" ? "calendar" : "briefcase"}
                    />
                  )}
                  <span>
                    <strong>{item.title}</strong>
                    <small>
                      {item.company}
                      {item.starts_at &&
                        new Date(item.starts_at).toLocaleString("vi-VN")}{" "}
                      · {item.location}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {screen === "milestone" && (
            <>
              <label>
                Loại cột mốc
                <select
                  value={milestone.kind}
                  onChange={(e) =>
                    extra({ milestone: { ...milestone, kind: e.target.value } })
                  }
                >
                  {milestoneKinds.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Tên cột mốc
                <input
                  maxLength={160}
                  value={milestone.title}
                  onChange={(e) =>
                    extra({
                      milestone: { ...milestone, title: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Ngày diễn ra
                <input
                  type="date"
                  value={milestone.date}
                  onChange={(e) =>
                    extra({ milestone: { ...milestone, date: e.target.value } })
                  }
                />
              </label>
              <label>
                Đơn vị / tổ chức
                <input
                  maxLength={160}
                  value={milestone.organization}
                  onChange={(e) =>
                    extra({
                      milestone: { ...milestone, organization: e.target.value },
                    })
                  }
                />
              </label>
              <label>
                Nội dung chia sẻ
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={milestone.description}
                  onChange={(e) =>
                    extra({
                      milestone: { ...milestone, description: e.target.value },
                    })
                  }
                />
              </label>
              <p className="community-muted">
                Thêm ảnh minh họa bằng nút Ảnh/video sau khi xác nhận.
              </p>
            </>
          )}
          {screen === "schedule" && (
            <>
              <label>
                Ngày và giờ đăng
                <input
                  type="datetime-local"
                  value={localDate}
                  onChange={(e) => setLocalDate(e.target.value)}
                />
              </label>
              <p>
                Giờ địa phương:{" "}
                {Intl.DateTimeFormat().resolvedOptions().timeZone}. Bài chỉ hiển
                thị khi được Admin duyệt và tới giờ hẹn. Nếu duyệt trễ, bài hiển
                thị lúc duyệt.
              </p>
              {draft.scheduled_at && (
                <button
                  type="button"
                  className="community-text-button"
                  onClick={() => onApply({ scheduled_at: null })}
                >
                  Hủy lịch đăng
                </button>
              )}
            </>
          )}
          {loading && <p role="status">Đang tải…</p>}
          {!loading &&
            !error &&
            ((screen === "tags" && !people.length) ||
              (["events", "jobs"].includes(screen) && !items.length)) && (
              <p>Không tìm thấy kết quả phù hợp.</p>
            )}
          {error && (
            <p role="alert" className="community-panel-error">
              {error}
            </p>
          )}
          <footer className="community-panel-footer">
            <button
              type="button"
              className="button button-outline"
              onClick={onBack}
            >
              Hủy
            </button>
            <button
              type="button"
              className="button button-primary"
              onClick={confirm}
            >
              Xác nhận
            </button>
          </footer>
        </>
      )}
    </div>
  );
}
