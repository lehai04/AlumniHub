/**
 * VAI TRÒ: Tìm kiếm và lọc dữ liệu việc làm.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import {
  careerText,
  jobSelectSql,
  liveJobSql,
} from "./nghe-nghiep-dung-chung.ts";
import { ApiError } from "./su-kien.ts";

export function careerSearchQuery(search: URLSearchParams) {
  const values: unknown[] = [];
  const conditions = [liveJobSql];
  const add = (sql: string, value: unknown) => {
    values.push(value);
    conditions.push(sql.replaceAll("?", `$${values.length}`));
  };
  const q = careerText(search.get("q") ?? "", 160, false);
  if (q)
    add(
      "strpos(lower(j.title || ' ' || j.company || ' ' || j.description || ' ' || COALESCE(j.details->>'skills','')),lower(?))>0",
      q,
    );
  const location = careerText(search.get("location") ?? "", 160, false).replace(
    /^(tỉnh|thành phố|tp\.?)\s+/iu,
    "",
  );
  const provinceCode = search.get("provinceCode") ?? "",
    wardCode = search.get("wardCode") ?? "";
  if (
    (provinceCode && !/^\d{2}$/.test(provinceCode)) ||
    (wardCode && !/^\d{5}$/.test(wardCode))
  )
    throw new ApiError(400, "invalid_career_fields");
  if (provinceCode && location) {
    values.push(provinceCode, location);
    conditions.push(
      `(j.details->>'provinceCode'=$${values.length - 1} OR strpos(lower(j.location),lower($${values.length}))>0)`,
    );
  } else if (location) add("strpos(lower(j.location),lower(?))>0", location);
  else if (provinceCode) add("j.details->>'provinceCode'=?", provinceCode);
  if (wardCode) add("j.details->>'wardCode'=?", wardCode);
  const address = careerText(search.get("district") ?? "", 160, false);
  if (address)
    add(
      "strpos(lower(COALESCE(j.details->>'address','')),lower(?))>0",
      address,
    );
  for (const [key, column] of [
    ["category", "j.details->>'category'"],
    ["industry", "j.details->>'category'"],
    ["experience", "j.details->>'experience'"],
    ["level", "j.details->>'level'"],
    ["employment", "j.details->>'employment'"],
    ["education", "j.details->>'education'"],
    ["mode", "j.mode"],
    ["company", "j.company"],
  ]) {
    const value = careerText(search.get(key) ?? "", 160, false);
    if (value) add(`${column}=?`, value);
  }
  for (const [key, column] of [
    ["salaryMin", "salaryMax"],
    ["salaryMax", "salaryMin"],
  ]) {
    const raw = search.get(key);
    if (raw) {
      const number = Number(raw);
      if (!Number.isSafeInteger(number) || number < 0 || number > 1e9)
        throw new ApiError(400, "invalid_career_fields");
      add(
        `NULLIF(j.details->>'${column}','')::numeric ${key === "salaryMin" ? ">=" : "<="} ?`,
        number,
      );
    }
  }
  const currency = search.get("currency") ?? "VND";
  if (!["VND", "USD"].includes(currency))
    throw new ApiError(400, "invalid_career_fields");
  if (
    search.get("salaryMin") ||
    search.get("salaryMax") ||
    search.get("sort") === "salary"
  )
    add("COALESCE(j.details->>'currency','VND')=?", currency);
  if (
    search.get("salaryMin") &&
    search.get("salaryMax") &&
    Number(search.get("salaryMin")) > Number(search.get("salaryMax"))
  )
    throw new ApiError(400, "invalid_career_fields");
  const days = search.get("days");
  if (days) {
    const n = Number(days);
    if (![1, 3, 7, 14, 30].includes(n))
      throw new ApiError(400, "invalid_career_fields");
    add("j.published_at>=now()-make_interval(days=>?::int)", n);
  }
  if (search.get("noExperience") === "1")
    conditions.push(
      "(j.details->>'experience' IN ('Không yêu cầu','Chưa có kinh nghiệm','0 năm'))",
    );
  if (search.get("alumni") === "1")
    conditions.push(
      "EXISTS(SELECT 1 FROM public.alumni_cards ac WHERE ac.account_id=j.owner_id)",
    );
  if (search.get("urgent") === "1")
    conditions.push("j.details->>'urgent'='true'");
  const sort = search.get("sort") ?? "newest";
  const orders: Record<string, string> = {
    newest: "j.published_at DESC,j.id",
    salary:
      "NULLIF(j.details->>'salaryMax','')::numeric DESC NULLS LAST,j.published_at DESC,j.id",
    deadline: "NULLIF(j.details->>'deadline','')::date ASC NULLS LAST,j.id",
    relevance: q
      ? "(strpos(lower(j.title),lower($1))>0) DESC,j.published_at DESC,j.id"
      : "j.published_at DESC,j.id",
  };
  if (!orders[sort]) throw new ApiError(400, "invalid_career_fields");
  const page = Number(search.get("page") ?? 1);
  const size = Number(search.get("pageSize") ?? 12);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 10000 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 50
  )
    throw new ApiError(400, "invalid_career_fields");
  return {
    values,
    where: conditions.join(" AND "),
    order: orders[sort],
    page,
    size,
  };
}
export function careerSearchStore(pool: Pool) {
  return {
    async searchJobs(search: URLSearchParams) {
      const query = careerSearchQuery(search);
      const from = `FROM public.career_jobs j  WHERE ${query.where}`;
      const [count, data] = await Promise.all([
        pool.query(`SELECT count(*)::int AS total ${from}`, query.values),
        pool.query(
          `SELECT ${jobSelectSql} ${from} ORDER BY ${query.order} LIMIT $${query.values.length + 1} OFFSET $${query.values.length + 2}`,
          [...query.values, query.size, (query.page - 1) * query.size],
        ),
      ]);
      return {
        jobs: data.rows,
        total: count.rows[0].total,
        page: query.page,
        pageSize: query.size,
      };
    },
    async topIndustries() {
      return (
        await pool.query(`
          SELECT btrim(j.details->>'category') AS category, count(*)::int AS count
          FROM public.career_jobs j
          WHERE ${liveJobSql}
            AND NULLIF(btrim(j.details->>'category'), '') IS NOT NULL
          GROUP BY btrim(j.details->>'category')
          ORDER BY count(*) DESC, category ASC
          LIMIT 5
        `)
      ).rows;
    },
    async catalogs() {
      return (
        await pool.query(
          "SELECT * FROM public.career_catalogs WHERE active ORDER BY kind,name",
        )
      ).rows;
    },
  };
}
