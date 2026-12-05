/**
 * VAI TRÒ: Chuẩn hóa dữ liệu và trình bày luồng đăng tuyển.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Job, JobDetails } from "./viec-lam";

export const emptyJobDetails: JobDetails = {
  version: 1,
  category: "",
  level: "Nhân viên",
  experience: "Không yêu cầu",
  employment: "full-time",
  vacancies: 1,
  salaryMode: "negotiable",
  salaryMin: null,
  salaryMax: null,
  deadline: "",
  requirements: "",
  benefits: "",
  companyIntro: "",
  website: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
};
export type JobPosting = Pick<
  Job,
  "title" | "company" | "location" | "mode" | "description"
> & { details: JobDetails };
export function postingFromJob(job?: Job, previous?: Job): JobPosting {
  const company = previous?.details;
  return {
    title: job?.title ?? "",
    company: job?.company ?? previous?.company ?? "",
    location: job?.location ?? "",
    mode: job?.mode ?? "onsite",
    description: job?.description ?? "",
    details: {
      ...emptyJobDetails,
      ...(company?.version
        ? {
            companyIntro: company.companyIntro,
            website: company.website,
            contactName: company.contactName,
            contactEmail: company.contactEmail,
            contactPhone: company.contactPhone,
          }
        : {}),
      ...(job?.details?.version ? job.details : {}),
    },
  };
}
export function jobSalary(details?: JobDetails) {
  if (!details?.version) return "Chưa cập nhật";
  return details.salaryMode === "negotiable"
    ? "Thỏa thuận"
    : `${new Intl.NumberFormat("vi-VN").format(details.salaryMin ?? 0)} – ${new Intl.NumberFormat("vi-VN").format(details.salaryMax ?? 0)} ${details.currency === "USD" ? "USD" : "VNĐ"}/tháng`;
}
export function postingErrors(data: JobPosting, all: boolean, today: string) {
  const errors: string[] = [];
  if (!data.title.trim() || !data.company.trim() || !data.location.trim())
    errors.push("Nhập tên vị trí, công ty và địa điểm làm việc.");
  const d = data.details;
  if (
    d.salaryMode === "range" &&
    (!d.salaryMin || !d.salaryMax || d.salaryMin > d.salaryMax)
  )
    errors.push("Nhập khoảng lương hợp lệ, từ thấp đến cao.");
  if (all) {
    if (
      !d.category ||
      !data.description.trim() ||
      !d.requirements.trim() ||
      !d.benefits.trim()
    )
      errors.push("Bổ sung ngành nghề, mô tả, yêu cầu và quyền lợi.");
    if (
      !d.contactName.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contactEmail)
    )
      errors.push("Nhập người liên hệ và email hợp lệ.");
    if (!d.deadline || d.deadline < today)
      errors.push("Chọn hạn nhận hồ sơ từ hôm nay trở đi.");
  }
  return errors;
}
