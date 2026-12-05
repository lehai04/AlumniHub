import { careerText as text } from "./nghe-nghiep-dung-chung.ts";
import { ApiError } from "./su-kien.ts";

export const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const backgrounds = ["white", "red", "navy", "cream", "blue", "green"];
export const milestoneKinds = [
  "Tốt nghiệp",
  "Bắt đầu công việc mới",
  "Thăng chức",
  "Thành lập doanh nghiệp",
  "Nhận giải thưởng",
  "Hoàn thành chứng chỉ",
  "Thành tựu học thuật",
  "Hoạt động cộng đồng",
  "Quay trở lại Văn Lang",
  "Cột mốc khác",
];
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new ApiError(400, "invalid_post_extras");
  return value as Record<string, unknown>;
}
export function composerInput(input: Record<string, unknown>, draft = false) {
  const audience = input.audience ?? "community";
  if (!["community", "connections", "private"].includes(String(audience)))
    throw new ApiError(400, "invalid_audience");
  const scheduled = input.scheduled_at ? String(input.scheduled_at) : null;
  if (
    scheduled &&
    (!Number.isFinite(Date.parse(scheduled)) ||
      (!draft && Date.parse(scheduled) <= Date.now()) ||
      Date.parse(scheduled) > Date.now() + 366 * 86400000)
  )
    throw new ApiError(400, "invalid_schedule");
  const raw = object(input.extras ?? {});
  const tags = raw.tags ?? [];
  if (
    !Array.isArray(tags) ||
    tags.length > 20 ||
    tags.some((id) => typeof id !== "string" || !uuid.test(id)) ||
    new Set(tags).size !== tags.length
  )
    throw new ApiError(400, "invalid_tags");
  const extras: Record<string, unknown> = {
    tags,
    feeling: text(raw.feeling ?? "", 100, false),
    location: text(raw.location ?? "", 200, false),
    background: raw.background ?? "white",
  };
  if (!backgrounds.includes(String(extras.background)))
    throw new ApiError(400, "invalid_background");
  if (raw.event) {
    const event = String(raw.event);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event) || event.length > 80)
      throw new ApiError(400, "invalid_event");
    extras.event = event;
  }
  if (raw.job) {
    if (!uuid.test(String(raw.job))) throw new ApiError(400, "invalid_job");
    extras.job = raw.job;
  }
  if (raw.poll) {
    const poll = object(raw.poll),
      options = poll.options;
    if (
      !Array.isArray(options) ||
      options.length < 2 ||
      options.length > 10 ||
      typeof poll.multiple !== "boolean"
    )
      throw new ApiError(400, "invalid_poll");
    const clean = options.map((option) => text(option, 160));
    if (
      new Set(clean.map((option) => option.toLocaleLowerCase())).size !==
        clean.length ||
      !Number.isInteger(poll.days) ||
      Number(poll.days) < 1 ||
      Number(poll.days) > 30
    )
      throw new ApiError(400, "invalid_poll");
    extras.poll = {
      question: text(poll.question, 300),
      options: clean,
      multiple: poll.multiple,
      days: poll.days,
    };
  }
  if (raw.milestone) {
    const milestone = object(raw.milestone);
    if (
      !milestoneKinds.includes(String(milestone.kind)) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(String(milestone.date)) ||
      !Number.isFinite(Date.parse(String(milestone.date))) ||
      new Date(String(milestone.date)).toISOString().slice(0, 10) !==
        milestone.date
    )
      throw new ApiError(400, "invalid_milestone");
    extras.milestone = {
      kind: milestone.kind,
      title: text(milestone.title, 160),
      date: milestone.date,
      organization: text(milestone.organization ?? "", 160, false),
      description: text(milestone.description ?? "", 2000, false),
    };
  }
  if (
    extras.background !== "white" &&
    (String(input.body ?? "").length > 300 ||
      (Array.isArray(input.media_ids) && input.media_ids.length) ||
      extras.poll)
  )
    throw new ApiError(400, "background_conflict");
  return {
    audience,
    scheduled_at: scheduled ? new Date(scheduled).toISOString() : null,
    extras,
  };
}

// Use the published version for every permission decision, including comments and files.
export function postVisibility(viewer: string) {
  return `p.status='visible' AND p.deleted_at IS NULL AND p.published_at<=now()
 AND EXISTS(SELECT 1 FROM public.alumni_cards ac WHERE ac.account_id=p.author_id AND ac.revoked_at IS NULL)
 AND EXISTS(SELECT 1 FROM public.community_post_versions pv WHERE pv.post_id=p.id AND pv.revision=p.published_revision AND
 (p.author_id=${viewer} OR pv.audience='community' OR (pv.audience='connections' AND EXISTS(SELECT 1 FROM public.alumni_cards reader WHERE reader.account_id=${viewer} AND reader.revoked_at IS NULL) AND EXISTS(SELECT 1 FROM public.community_connections n WHERE n.status='accepted' AND ((n.requester_id=${viewer} AND n.recipient_id=p.author_id) OR (n.recipient_id=${viewer} AND n.requester_id=p.author_id))))))`;
}
