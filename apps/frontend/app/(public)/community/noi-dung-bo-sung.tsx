"use client";
import { useEffect, useState } from "react";
import { mutate } from "../../../lib/gui-thay-doi-du-lieu";
import type { PostExtras } from "../../../lib/soan-bai";
import { FeedIcon } from "./bieu-tuong-bang-tin";

export function PostExtrasPreview({
  extras,
  onRemove,
  onEdit,
  postId,
}: {
  extras: PostExtras;
  onRemove?: (key: keyof PostExtras) => void;
  onEdit?: (screen: string) => void;
  postId?: string;
}) {
  function actions(key: keyof PostExtras, screen: string) {
    return (
      onRemove && (
        <span className="community-preview-actions">
          <button
            type="button"
            aria-label="Chỉnh sửa nội dung bổ sung"
            onClick={() => onEdit?.(screen)}
          >
            <FeedIcon name="edit" />
          </button>
          <button
            type="button"
            aria-label="Gỡ nội dung bổ sung"
            onClick={() => onRemove(key)}
          >
            <FeedIcon name="close" />
          </button>
        </span>
      )
    );
  }
  return (
    <div className="community-extras-preview">
      {extras.tags?.length > 0 && (
        <div className="community-extra-chip">
          <FeedIcon name="people" />
          <span>
            Cùng{" "}
            {extras.tagged_people?.map((p) => p.full_name).join(", ") ||
              `${extras.tags.length} cựu sinh viên`}
          </span>
          {actions("tags", "tags")}
        </div>
      )}
      {extras.feeling && (
        <div className="community-extra-chip">
          <span>{extras.feeling}</span>
          {actions("feeling", "feeling")}
        </div>
      )}
      {extras.location && (
        <div className="community-extra-chip">
          <FeedIcon name="pin" />
          <span>{extras.location}</span>
          {actions("location", "location")}
        </div>
      )}
      {extras.poll && (
        <section className="community-attached-preview">
          <strong>{extras.poll.question}</strong>
          {postId ? (
            <PollVoting
              postId={postId}
              options={extras.poll.options}
              multiple={extras.poll.multiple}
            />
          ) : (
            <>
              <ul>
                {extras.poll.options.map((option) => (
                  <li key={option}>{option}</li>
                ))}
              </ul>
              <small>
                {extras.poll.multiple ? "Chọn nhiều đáp án" : "Chọn một đáp án"}{" "}
                · {extras.poll.days} ngày từ lúc hiển thị
              </small>
            </>
          )}
          {actions("poll", "poll")}
        </section>
      )}
      {extras.event_preview && (
        <section className="community-attached-preview">
          <FeedIcon name="calendar" />
          <a href={`/events/${extras.event}`}>
            <strong>{extras.event_preview.title}</strong>
            <small>
              {extras.event_preview.starts_at &&
                new Date(extras.event_preview.starts_at).toLocaleString(
                  "vi-VN",
                )}{" "}
              · {extras.event_preview.location}
            </small>
          </a>
          {actions("event", "events")}
        </section>
      )}
      {extras.job_preview && (
        <section className="community-attached-preview">
          <FeedIcon name="briefcase" />
          <a href={`/career/jobs/${extras.job}`}>
            <strong>{extras.job_preview.title}</strong>
            <small>
              {extras.job_preview.company} · {extras.job_preview.location}
            </small>
          </a>
          {actions("job", "jobs")}
        </section>
      )}
      {extras.milestone && (
        <section className="community-attached-preview community-milestone">
          <FeedIcon name="cap" />
          <span>
            <small>{extras.milestone.kind}</small>
            <strong>{extras.milestone.title}</strong>
            <small>
              {new Date(`${extras.milestone.date}T12:00:00`).toLocaleDateString(
                "vi-VN",
              )}{" "}
              · {extras.milestone.organization}
            </small>
            <p>{extras.milestone.description}</p>
          </span>
          {actions("milestone", "milestone")}
        </section>
      )}
    </div>
  );
}
type Results = {
  counts: number[];
  total: number;
  mine: number[];
  ends_at: string;
};
function PollVoting({
  postId,
  options,
  multiple,
}: {
  postId: string;
  options: string[];
  multiple: boolean;
}) {
  const [results, setResults] = useState<Results | null>(null),
    [choices, setChoices] = useState<number[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const endpoint = `/api/community/posts/${postId}/poll`;
  useEffect(() => {
    const controller = new AbortController();
    void fetch(endpoint, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        setResults(await r.json());
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Chưa tải được kết quả bình chọn.");
      });
    return () => controller.abort();
  }, [endpoint]);
  const closed = Boolean(results && Date.parse(results.ends_at) <= Date.now());
  async function vote() {
    if (busy) return;
    setBusy(true);
    setError("");
    const message = await mutate(endpoint, "POST", { choices });
    if (message) setError(message);
    try {
      const response = await fetch(endpoint);
      if (response.ok) setResults(await response.json());
    } catch {
      setError("Chưa tải được kết quả mới.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="community-poll-voting" aria-busy={busy}>
      {options.map((option, index) => (
        <label key={option} className="community-vote-option">
          <input
            type={multiple ? "checkbox" : "radio"}
            name={`poll-${postId}`}
            checked={
              results?.mine.length
                ? results.mine.includes(index)
                : choices.includes(index)
            }
            disabled={
              !results || busy || closed || Boolean(results.mine.length)
            }
            onChange={(e) =>
              setChoices(
                multiple
                  ? e.target.checked
                    ? [...choices, index]
                    : choices.filter((i) => i !== index)
                  : [index],
              )
            }
          />
          <span>{option}</span>
          {results && (
            <small>
              {results.total
                ? Math.round((results.counts[index] / results.total) * 100)
                : 0}
              % · {results.counts[index]} phiếu
            </small>
          )}
        </label>
      ))}
      <small>
        {results?.total ?? 0} người bình chọn
        {results &&
          ` · ${closed ? "Đã kết thúc" : "Kết thúc " + new Date(results.ends_at).toLocaleString("vi-VN")}`}
      </small>
      {results && !results.mine.length && !closed && (
        <button
          type="button"
          className="button button-outline"
          disabled={busy || !choices.length}
          onClick={vote}
        >
          {busy ? "Đang gửi…" : "Bình chọn"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
