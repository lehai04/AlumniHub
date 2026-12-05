/**
 * VAI TRÒ: Nghiệp vụ và giao diện việc làm của cựu sinh viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export const workModes = {
  onsite: "Tại văn phòng",
  hybrid: "Kết hợp",
  remote: "Từ xa",
};

export type Job = {
  company_profile?: Partial<
    Pick<
      Job,
      | "company_id"
      | "company_verified"
      | "company_logo"
      | "company_cover"
      | "company_industry"
      | "company_size"
      | "company_address"
      | "company_website"
      | "company_description"
    >
  > | null;
  poster?: {
    id: string;
    full_name: string;
    faculty?: string | null;
    cohort?: string | null;
    job_title?: string;
    avatar?: string;
  } | null;
  id: string;
  title: string;
  company: string;
  location: string;
  mode: keyof typeof workModes;
  description: string;
  published_at: string | null;
  closed_at: string | null;
  created_at?: string;
  application_count?: number;
  details?: JobDetails;
  expired?: boolean;
  company_id?: string;
  company_cover?: string;
  company_verified?: boolean;
  company_logo?: string;
  company_industry?: string;
  company_size?: string;
  company_address?: string;
  company_website?: string;
  company_description?: string;
  moderation_status?: string;
  pending_status?: string;
  pending_note?: string;
  updated_at?: string;
  pending_content?: Pick<
    Job,
    "title" | "company" | "location" | "mode" | "description" | "details"
  >;
  review_note?: string;
  unread_count?: number;
  view_count?: number;
  save_count?: number;
};
export type JobDetails = {
  provinceCode?: string;
  provinceName?: string;
  wardCode?: string;
  wardName?: string;
  version: 1;
  category: string;
  level: string;
  experience: string;
  employment: "full-time" | "part-time" | "intern" | "freelance";
  vacancies: number;
  salaryMode: "negotiable" | "range";
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string;
  requirements: string;
  benefits: string;
  companyIntro: string;
  website: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  skills?: string;
  education?: string;
  schedule?: string;
  address?: string;
  process?: string;
  urgent?: boolean;
  currency?: "VND" | "USD";
  screeningQuestions?: { id: string; label: string; required: boolean }[];
};
export type Profile = { profile: Record<string, string>; looking: boolean };
export type Cv = {
  id: string;
  name: string;
  mime_type?: string;
  is_default?: boolean;
  created_at?: string;
  size?: number;
};
export type Candidate = {
  fullName: string;
  specialty?: string | null;
  cohort?: string | null;
  intro?: string | null;
  experience?: string | null;
  certificates?: string | null;
  email?: string;
  phone?: string;
  skills?: string;
  education?: string;
};
export type Application = {
  id: string;
  cv_name: string;
  submitted_at: string;
  candidate: Candidate;
  status: ApplicationStatus;
  status_updated_at: string;
  interview_at: string | null;
  recruiter_note: string;
  contact_url: string;
  cover_letter?: string;
  answers?: Record<string, string>;
  history?: {
    id: number;
    status: string;
    previous_status: string | null;
    created_at: string;
    note: string;
  }[];
  interviews?: Interview[];
  notes?: { id: string; body: string; starred: boolean; created_at: string }[];
  allowed_statuses?: ApplicationStatus[];
};
export const applicationStatuses = {
  pending: "Đang chờ",
  viewed: "Đã xem",
  reviewing: "Đang xem xét",
  screened: "Qua vòng sàng lọc",
  interview: "Phỏng vấn",
  interviewed: "Đã phỏng vấn",
  offered: "Đề nghị nhận việc",
  accepted: "Trúng tuyển",
  rejected: "Không trúng tuyển",
  withdrawn: "Đã rút hồ sơ",
} as const;
export type ApplicationStatus = keyof typeof applicationStatuses;
export type AlertPreferences = {
  keyword: string;
  location: string;
  mode: string;
  frequency: string;
};
export type Company = {
  id: string;
  tax_code: string;
  legal_name: string;
  brand_name: string;
  industry: string;
  size: string;
  address: string;
  website: string;
  description: string;
  logo: string;
  cover: string;
  status: string;
  review_note: string;
  member_status?: string;
  member_review_note?: string;
  followed?: boolean;
  jobs_count?: number;
};
export type Interview = {
  id: string;
  starts_at: string;
  mode: string;
  location: string;
  contact: string;
  message: string;
  preparation: string;
  response: string;
  response_note: string;
};
export type CareerNotification = {
  id: string;
  title: string;
  body: string;
  href: string;
  read_at: string | null;
  created_at: string;
  kind?:
    | "reaction"
    | "comment"
    | "reply"
    | "share"
    | "repost"
    | "tag"
    | "post"
    | "card"
    | "job"
    | "event"
    | "system";
  category?: "interactions" | "system";
  actor?: { name: string; avatar: string | null } | null;
};
export type NotificationInbox = {
  items: CareerNotification[];
  unreadCount: number;
  nextCursor: string | null;
  preferences: { interactions: boolean; system: boolean };
};
export type CareerAlerts = {
  preferences: AlertPreferences;
  read_ids: string[];
};
export type History = Omit<Application, "candidate"> & {
  job_id: string;
  title: string;
  company: string;
};
