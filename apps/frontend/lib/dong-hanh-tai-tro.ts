export const givingCategories: Record<string, string> = {
  scholarship: "Học bổng",
  events: "Hoạt động & sự kiện",
  facilities: "Cơ sở vật chất",
  research: "Nghiên cứu",
  community: "Cộng đồng",
};
export const givingStatuses: Record<string, string> = {
  draft: "Bản nháp",
  pending: "Chờ kiểm duyệt",
  changes: "Cần chỉnh sửa",
  published: "Đã công khai",
  closed: "Đã kết thúc",
  registered: "Đã đăng ký",
  reported: "Chờ đối soát",
  received: "Đã tiếp nhận",
  cancelled: "Đã hủy",
};
export type GivingContent = {
  title: string;
  summary: string;
  description: string;
  category: string;
  deadline: string;
  target: number;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
};
export type GivingCampaign = {
  id: string;
  unit_name: string;
  content: GivingContent;
  status: string;
  revision: number;
  review_note: string;
  received_total: string;
  received_count: number;
  acknowledgements?: {
    id: string;
    name: string;
    kind: "money" | "in_kind";
    received_at: string | null;
  }[];
  documents: { id: string; name: string; size: number }[];
};
export type GivingUnit = { account_id: string; name: string; active: boolean };
export type GivingRegistration = {
  id: string;
  campaign_id: string;
  account_id: string;
  title?: string;
  status: string;
  received_amount: string;
  receipt_note: string;
  created_at: string;
  received_at?: string | null;
  bank_name?: string;
  bank_account?: string;
  bank_holder?: string;
  details: {
    fullName: string;
    email: string;
    phone: string;
    organization: string;
    kind: "money" | "in_kind";
    amount: number;
    description: string;
    publicName: boolean;
  };
};
export type GivingOwn = {
  registrations: GivingRegistration[];
  totalPoints: number;
  points: {
    registration_id: string;
    points: number;
    title: string;
    created_at: string;
  }[];
};
export const givingMoney = (amount: number | string) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(Number(amount));
export const givingDate = (date: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    dateStyle: "medium",
  }).format(new Date(date));
export function givingOpen(campaign: GivingCampaign) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return campaign.status === "published" && campaign.content.deadline >= today;
}
