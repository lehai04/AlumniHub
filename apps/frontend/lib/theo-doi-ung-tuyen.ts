/**
 * VAI TRÒ: Theo dõi tiến độ ứng tuyển và thông báo liên quan.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */

import {
  type CareerListing,
  jobCategory,
  normalizeCareerText,
  previewJobs,
} from "./du-lieu-xem-thu-viec-lam";
import type { AlertPreferences, History } from "./viec-lam";

// Dữ liệu minh họa chỉ đưa vào trang có preview=1, không ghi vào cơ sở dữ liệu.
export function previewHistory(reference: string): History[] {
  return previewJobs.slice(0, 5).map((job, index) => ({
    id: `application-demo-${index}`,
    job_id: job.id,
    title: job.title,
    company: job.company,
    cv_name: "CV_minh_hoa.pdf",
    submitted_at: new Date(
      Date.parse(reference) - index * 86400000,
    ).toISOString(),
    status: (
      ["pending", "viewed", "interview", "accepted", "rejected"] as const
    )[index],
    status_updated_at: reference,
    interview_at:
      index === 2
        ? new Date(Date.parse(reference) + 3 * 86400000).toISOString()
        : null,
    recruiter_note: [
      "",
      "",
      "Phỏng vấn trực tuyến. Nhà tuyển dụng sẽ gửi hướng dẫn qua kênh liên hệ đã xác nhận.",
      "Chúc mừng bạn đã trúng tuyển! Đây là kết quả minh họa.",
      "Cảm ơn bạn đã quan tâm. Đây là kết quả minh họa.",
    ][index],
    contact_url: "",
  }));
}

export type CareerNotice = {
  id: string;
  kind: "jobs" | "views" | "system";
  title: string;
  body: string;
  time: string;
  job?: CareerListing;
};
export const defaultAlertPreferences: AlertPreferences = {
  keyword: "",
  location: "",
  mode: "",
  frequency: "daily",
};
export function careerNotices(
  jobs: CareerListing[],
  history: History[],
  preferences: AlertPreferences,
  reference: string,
): CareerNotice[] {
  const notices: CareerNotice[] = history
    .filter((item) => item.status !== "pending")
    .map((item) => ({
      id: `application:${item.id}:${item.status_updated_at}`,
      kind: item.status === "viewed" ? "views" : "system",
      title:
        item.status === "viewed"
          ? `Nhà tuyển dụng đã xem đơn: ${item.title}`
          : `Tiến độ ứng tuyển: ${item.title}`,
      body: `${item.company} · ${item.status === "interview" ? "Mời phỏng vấn" : item.status === "accepted" ? "Trúng tuyển" : item.status === "rejected" ? "Không trúng tuyển" : "Đã xem hồ sơ ứng tuyển"}. ${item.recruiter_note}`,
      time: item.status_updated_at,
    }));
  if (preferences.frequency !== "off") {
    const since =
      Date.parse(reference) -
      (preferences.frequency === "weekly" ? 7 : 1) * 86400000;
    for (const job of jobs) {
      const published = job.published_at ?? (job.demo ? reference : "");
      if (
        job.closed_at ||
        job.expired ||
        Date.parse(published) < since ||
        !published ||
        !normalizeCareerText(
          `${job.title} ${job.company} ${jobCategory(job)} ${job.description}`,
        ).includes(normalizeCareerText(preferences.keyword)) ||
        (preferences.location && job.location !== preferences.location) ||
        (preferences.mode && job.mode !== preferences.mode)
      )
        continue;
      notices.push({
        id: `job:${job.id}:${published}`,
        kind: "jobs",
        title: `Việc làm phù hợp: ${job.title}`,
        body: `${job.company} · ${job.location}${job.salary ? ` · ${job.salary}` : ""}`,
        time: published,
        job,
      });
    }
  }
  notices.push({
    id: "career-tracking-v1",
    kind: "system",
    title: "Theo dõi nghề nghiệp tại một nơi",
    body: "Bạn có thể lưu việc làm, cập nhật hồ sơ và theo dõi trạng thái ứng tuyển tại Career Hub.",
    time: "2026-11-26T00:00:00Z",
  });
  return notices.sort((a, b) => b.time.localeCompare(a.time)).slice(0, 200);
}
