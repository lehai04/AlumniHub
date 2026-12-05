/**
 * VAI TRÒ: Ghép cơ hội nghề nghiệp với hồ sơ ứng viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
const normal = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
type MatchJob = {
  id: string;
  title: string;
  location: string;
  description: string;
  details: Record<string, unknown>;
};
export function matchCareerJobs(
  jobs: MatchJob[],
  profile: Record<string, string>,
  signals: string[] = [],
) {
  const wanted = normal(
    `${profile.desiredTitle ?? ""} ${profile.specialty ?? ""}`,
  )
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 3);
  const skills = normal(profile.skills)
    .split(/[,;\n]+/)
    .map((skill) => skill.trim())
    .filter((skill) => skill.length > 1);
  const history = signals.map(normal).filter((signal) => signal.length > 3);
  return jobs
    .map((job) => {
      const content = normal(
        `${job.title} ${job.description} ${job.details.skills ?? ""} ${job.details.category ?? ""}`,
      );
      const reasons: string[] = [];
      let score = 0;
      if (wanted.some((word) => content.includes(word))) {
        score += 4;
        reasons.push("Phù hợp với ngành học hoặc vị trí mong muốn");
      }
      if (skills.some((skill) => content.includes(skill))) {
        score += 5;
        reasons.push("Phù hợp với kỹ năng trong hồ sơ");
      }
      if (
        profile.desiredLocation &&
        normal(job.location).includes(normal(profile.desiredLocation))
      ) {
        score += 3;
        reasons.push("Đúng địa điểm mong muốn");
      }
      if (
        profile.experience &&
        job.details.experience &&
        normal(job.details.experience) === normal(profile.experience)
      ) {
        score += 2;
        reasons.push("Phù hợp với kinh nghiệm đã khai báo");
      }
      const salary = Number(profile.desiredSalary);
      if (
        salary > 0 &&
        (job.details.currency ?? "VND") === "VND" &&
        Number(job.details.salaryMax) >= salary
      ) {
        score += 2;
        reasons.push("Đáp ứng mức lương mong muốn");
      }
      if (history.some((signal) => content.includes(signal))) {
        score += 1;
        reasons.push("Gần với các cơ hội bạn đã quan tâm");
      }
      return { ...job, match_reasons: reasons, score };
    })
    .filter((job) => job.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .map(({ score: _, ...job }) => job);
}
