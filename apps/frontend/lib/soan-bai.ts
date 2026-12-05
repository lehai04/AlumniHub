export type PostMedia = {
  id: string;
  mime: string;
  name?: string;
  bytes?: number;
};
export type Poll = {
  question: string;
  options: string[];
  days: number;
  multiple: boolean;
};
export type Milestone = {
  kind: string;
  title: string;
  date: string;
  organization: string;
  description: string;
};
export type SharedItem = {
  id?: string;
  slug?: string;
  title: string;
  company?: string;
  location: string;
  starts_at?: string;
  uploaded_cover?: boolean;
  logo?: string;
};
export type TaggedPerson = {
  id: string;
  full_name: string;
  faculty?: string;
  cohort?: string;
  avatar?: string;
};
export type PostExtras = {
  tags: string[];
  tagged_people?: TaggedPerson[];
  feeling: string;
  location: string;
  background: string;
  poll?: Poll;
  event?: string;
  job?: string;
  event_preview?: SharedItem;
  job_preview?: SharedItem;
  milestone?: Milestone;
};
export type PostDraft = {
  body: string;
  links: string[];
  media_ids: string[];
  audience: string;
  scheduled_at: string | null;
  extras: PostExtras;
  submission_key: string;
};
export type ComposerScreen =
  | "conflict"
  | "compose"
  | "more"
  | "tags"
  | "feeling"
  | "location"
  | "poll"
  | "links"
  | "background"
  | "events"
  | "jobs"
  | "milestone"
  | "schedule"
  | "discard";
export const backgroundColors: Record<
  string,
  { background: string; color: string; label: string }
> = {
  white: { background: "#ffffff", color: "#171c32", label: "Mặc định" },
  red: { background: "#b51230", color: "#ffffff", label: "Đỏ Văn Lang" },
  navy: { background: "#17233d", color: "#ffffff", label: "Xanh đậm" },
  cream: { background: "#f5ebd9", color: "#3d3528", label: "Kem" },
  blue: { background: "#e8f0fa", color: "#203c61", label: "Xanh nhạt" },
  green: { background: "#e6f1e9", color: "#254331", label: "Xanh lá nhạt" },
};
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
export const composerTools = [
  { screen: "media", label: "Ảnh/video", icon: "image", color: "red" },
  { screen: "tags", label: "Gắn thẻ", icon: "add-person", color: "blue" },
  {
    screen: "feeling",
    label: "Cảm xúc/Hoạt động",
    icon: "smile",
    color: "gold",
  },
  { screen: "location", label: "Check-in", icon: "pin", color: "red" },
  { screen: "poll", label: "Thăm dò ý kiến", icon: "chart", color: "purple" },
  { screen: "links", label: "Liên kết", icon: "link", color: "slate" },
  {
    screen: "documents",
    label: "Đính kèm tài liệu",
    icon: "board",
    color: "blue",
  },
  {
    screen: "background",
    label: "Màu nền bài viết",
    icon: "palette",
    color: "pink",
  },
  {
    screen: "events",
    label: "Chia sẻ sự kiện",
    icon: "calendar",
    color: "red",
  },
  {
    screen: "jobs",
    label: "Chia sẻ việc làm",
    icon: "briefcase",
    color: "gold",
  },
  { screen: "gif", label: "GIF", icon: "image", color: "teal" },
  {
    screen: "milestone",
    label: "Cột mốc đáng nhớ",
    icon: "cap",
    color: "slate",
  },
] as const;
export function validLink(value: string) {
  try {
    const url = new URL(value);
    return (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
export const documentMime: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
};
export function fileMime(file: File) {
  return (
    file.type ||
    documentMime[file.name.split(".").pop()?.toLowerCase() ?? ""] ||
    ""
  );
}
export function emptyDraft(): PostDraft {
  return {
    body: "",
    links: [],
    media_ids: [],
    audience: "community",
    scheduled_at: null,
    submission_key: crypto.randomUUID(),
    extras: { tags: [], feeling: "", location: "", background: "white" },
  };
}
