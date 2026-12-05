/**
 * VAI TRÒ: Kiểu dữ liệu và quy tắc cho tin tuyển dụng.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { ApiError } from "./su-kien.ts";

function text(value: unknown, max: number, required = false) {
  if (value === undefined && !required) return "";
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  )
    throw new ApiError(400, "invalid_career_fields");
  return value.trim();
}
export function jobValues(input: Record<string, unknown>, publish = false) {
  const raw = input.details;
  const structured = raw !== undefined;
  let details: Record<string, unknown> | null = null;
  if (structured) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw new ApiError(400, "invalid_career_fields");
    const source = raw as Record<string, unknown>;
    if (source.version !== 1) throw new ApiError(400, "invalid_career_fields");
    details = { version: 1 };
    for (const [key, max] of Object.entries({
      provinceCode: 2,
      provinceName: 160,
      wardCode: 5,
      wardName: 160,
      category: 80,
      level: 60,
      experience: 80,
      requirements: 6000,
      benefits: 6000,
      companyIntro: 2000,
      website: 300,
      contactName: 120,
      contactEmail: 254,
      contactPhone: 20,
      deadline: 10,
      skills: 1500,
      education: 120,
      schedule: 500,
      address: 500,
      process: 2000,
    }))
      details[key] = text(
        source[key],
        max,
        publish &&
          [
            "category",
            "requirements",
            "benefits",
            "contactName",
            "contactEmail",
            "deadline",
          ].includes(key),
      );
    if (
      (details.provinceCode && !/^\d{2}$/.test(String(details.provinceCode))) ||
      (details.wardCode &&
        (!details.provinceCode || !/^\d{5}$/.test(String(details.wardCode))))
    )
      throw new ApiError(400, "invalid_career_fields");
    const vacancies = source.vacancies;
    const employment = source.employment;
    const salaryMode = source.salaryMode;
    const salaryMin = source.salaryMin ?? null;
    const salaryMax = source.salaryMax ?? null;
    if (
      !Number.isInteger(vacancies) ||
      Number(vacancies) < 1 ||
      Number(vacancies) > 999 ||
      !["full-time", "part-time", "intern", "freelance"].includes(
        String(employment),
      ) ||
      !["negotiable", "range"].includes(String(salaryMode))
    )
      throw new ApiError(400, "invalid_career_fields");
    if (
      salaryMode === "range" &&
      (![salaryMin, salaryMax].every(
        (value) =>
          typeof value === "number" &&
          Number.isInteger(value) &&
          value > 0 &&
          value <= 1000000000,
      ) ||
        Number(salaryMin) > Number(salaryMax))
    )
      throw new ApiError(400, "invalid_career_fields");
    const date = String(details.deadline);
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
    if (
      date &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        date.startsWith("0000") ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        (publish && date < today))
    )
      throw new ApiError(400, "invalid_career_fields");
    if (
      details.contactEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(details.contactEmail))
    )
      throw new ApiError(400, "invalid_career_fields");
    if (
      details.contactPhone &&
      !/^[+\d ()-]{9,20}$/.test(String(details.contactPhone))
    )
      throw new ApiError(400, "invalid_career_fields");
    if (details.website) {
      try {
        const url = new URL(String(details.website));
        if (url.protocol !== "https:" || url.username || url.password)
          throw new Error();
      } catch {
        throw new ApiError(400, "invalid_career_fields");
      }
    }
    Object.assign(details, {
      vacancies,
      employment,
      salaryMode,
      salaryMin: salaryMode === "range" ? salaryMin : null,
      salaryMax: salaryMode === "range" ? salaryMax : null,
      currency: source.currency === "USD" ? "USD" : "VND",
      urgent: source.urgent === true,
    });
    const questions = source.screeningQuestions ?? [];
    if (!Array.isArray(questions) || questions.length > 10)
      throw new ApiError(400, "invalid_career_fields");
    const ids = new Set<string>();
    details.screeningQuestions = questions.map((question) => {
      if (
        !question ||
        typeof question !== "object" ||
        !/^[a-z0-9-]{1,40}$/.test(question.id) ||
        ids.has(question.id) ||
        typeof question.required !== "boolean"
      )
        throw new ApiError(400, "invalid_career_fields");
      ids.add(question.id);
      return {
        id: question.id,
        label: text(question.label, 300, true),
        required: question.required,
      };
    });
  }
  const mode = text(input.mode, 10, true);
  if (
    !["onsite", "hybrid", "remote"].includes(mode) ||
    (input.publish !== undefined && typeof input.publish !== "boolean")
  )
    throw new ApiError(400, "invalid_career_fields");
  return [
    text(input.title, 160, true),
    text(input.company, 160, true),
    text(input.location, 160, true),
    mode,
    text(input.description, 6000, !structured || publish),
    details,
  ];
}
