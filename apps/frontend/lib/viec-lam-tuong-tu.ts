/**
 * VAI TRÒ: Tìm các công việc có nội dung hoặc điều kiện tương tự.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import {
  type CareerListing,
  jobCategory,
  jobEmployment,
  normalizeCareerText,
} from "./du-lieu-xem-thu-viec-lam";

export function similarJobs(
  current: CareerListing,
  jobs: CareerListing[],
  limit = 4,
) {
  const category = jobCategory(current);
  const words = new Set(
    normalizeCareerText(current.title)
      .split(/[^a-z0-9]+/)
      .filter(
        (word) =>
          word.length > 2 &&
          ![
            "nhan",
            "vien",
            "chuyen",
            "thuc",
            "tap",
            "senior",
            "junior",
          ].includes(word),
      ),
  );
  return jobs
    .filter(
      (job) =>
        job.id !== current.id &&
        !job.closed_at &&
        !job.expired &&
        Boolean(job.demo) === Boolean(current.demo),
    )
    .map((job) => {
      const sameCategory = category !== "Khác" && jobCategory(job) === category;
      const overlap = new Set(
        normalizeCareerText(job.title)
          .split(/[^a-z0-9]+/)
          .filter((word) => words.has(word)),
      ).size;
      return {
        job,
        relevant: sameCategory || overlap > 0,
        score:
          (sameCategory ? 10 : 0) +
          overlap * 3 +
          (job.location === current.location ? 2 : 0) +
          (job.mode === current.mode ? 1 : 0) +
          (jobEmployment(job) === jobEmployment(current) ? 1 : 0),
      };
    })
    .filter((item) => item.relevant)
    .sort(
      (a, b) =>
        b.score - a.score || a.job.title.localeCompare(b.job.title, "vi"),
    )
    .slice(0, limit)
    .map((item) => item.job);
}
