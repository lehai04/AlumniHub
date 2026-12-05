/**
 * VAI TRÒ: Dữ liệu và chức năng cộng đồng cựu sinh viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export const communityTabs = [
  ["posts", "Bảng tin cộng đồng"],
  ["roles", "Gắn kết và Đại sứ"],
  ["collaborations", "Hợp tác với khoa, trường"],
] as const;

export const roleNames = { ambassador: "Đại sứ", engagement: "Gắn kết" };
export const topicNames = {
  intro: "Giới thiệu và kết nối",
  career: "Cơ hội nghề nghiệp",
};
export const communityStatus: Record<string, string> = {
  pending: "Chờ xử lý",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  visible: "Đang hiển thị",
  hidden: "Đã ẩn",
  forwarded: "Đã chuyển",
  closed: "Đã kết thúc",
};

type Item = { id: string; status: string; created_at: string };
export type RoleRequest = Item & {
  revision: number;
  confirmed_at: string | null;
  confirmed_by: string | null;
  confirming_unit: string | null;
  confirmation_note: string | null;
  university_reference: string | null;
  review_due_at: string | null;
  history: {
    id: number;
    action: string;
    actor: string;
    note: string;
    unit: string | null;
    university_reference: string | null;
    review_due_at: string | null;
    created_at: string;
  }[];
  role: keyof typeof roleNames;
  reason: string;
  evidence_url: string;
  target_name: string;
  target_code: string;
  requester_name: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  decision_note: string | null;
  ended_at: string | null;
  ended_by: string | null;
  end_note: string | null;
};
export type CommunityPost = Item & {
  body: string;
  topic: keyof typeof topicNames;
  author_name: string;
};
export type Collaboration = Item & {
  need: string;
  contact_email: string;
  requested_unit: string;
  assigned_unit: string | null;
  handling_note: string | null;
  sender_name: string;
};

export type SocialPost = {
  audience?: string;
  scheduled_at?: string | null;
  extras?: import("./soan-bai").PostExtras;
  id: string;
  author_id: string;
  author_name: string;
  body: string;
  topic: string;
  links: string[];
  media_ids: string[];
  published_at: string | null;
  created_at: string;
  status: string;
  revision: number;
  published_revision: number | null;
  decision_note: string;
  review_status?: string;
  review_note?: string;
  likes?: number;
  comments?: number;
  liked?: boolean;
  reposted?: boolean;
  reaction?: string | null;
  reactions?: Record<string, number>;
  reposts?: number;
  reposted_by?: string;
  reposted_by_id?: string;
  comments_closed?: boolean;
  original_post_id?: string | null;
  original?: Pick<
    SocialPost,
    | "id"
    | "author_id"
    | "author_name"
    | "body"
    | "media_ids"
    | "published_at"
    | "audience"
  > | null;
};
export type SocialComment = {
  id: string;
  author_id: string;
  author_name: string;
  parent_id: string | null;
  body: string;
  created_at: string;
  edited_at: string | null;
  unavailable: boolean;
  hidden?: boolean;
  likes?: number;
  liked?: boolean;
  media_ids?: string[];
  reply_count?: number;
};
export type FeedItem = {
  id: string;
  published_at: string;
  kind: "post";
  content: SocialPost;
};
export const socialTabs = [
  ["posts", "Bảng tin"],
  ["mine", "Bài của tôi"],
  ["people", "Tìm cựu sinh viên"],
  ["connections", "Kết nối"],
  ["roles", "Gắn kết và Đại sứ"],
  ["collaborations", "Hợp tác với khoa, trường"],
] as const;

export type MemberConnection = {
  id: string;
  status: string;
  requester_id: string;
  recipient_id: string;
};
export type CommunityPerson = {
  id: string;
  full_name: string;
  faculty: string;
  cohort: string;
  job_title?: string;
  location?: string;
  avatar?: string;
  followed: boolean;
  connection: MemberConnection | null;
};
export type CommunityProfile = CommunityPerson & {
  email: string;
  phone: string;
  intro: string;
  experience: string;
  education: string;
  skills: string;
  linkedin?: string;
  cover?: string;
  projects?: string;
  activities?: string;
  certificates?: string;
  follower_count: number;
  connection_count: number;
};
