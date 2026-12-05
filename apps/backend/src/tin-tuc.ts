/**
 * VAI TRÒ: Dữ liệu, ảnh và nghiệp vụ tin tức.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import { ApiError, editorialFields, slugPattern } from "./su-kien.ts";
import { sanitizeNewsHtml } from "./xu-ly-noi-dung-dinh-dang.ts";

const fields =
  "slug, title, summary, body, cover, tags, published_at, withdrawn_at, COALESCE(draft->'content'->>'author', published->'content'->>'author', '') AS author_name";
const publicFilter = "published_at IS NOT NULL AND withdrawn_at IS NULL";

export function newsTags(value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    value.length > 8 ||
    value.some(
      (tag) => typeof tag !== "string" || !tag.trim() || tag.trim().length > 48,
    )
  )
    throw new ApiError(400, "invalid_article_tags");
  const unique = new Map<string, string>();
  for (const tag of value as string[]) {
    const label = tag.trim().replace(/\s+/g, " ").normalize("NFC");
    unique.set(label.toLocaleLowerCase("vi"), label);
  }
  return [...unique.values()];
}

function articleInput(input: Record<string, unknown>, allowEmptyBody = false) {
  const { title, summary, body, cover } = input;
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.trim().length > 160 ||
    typeof body !== "string" ||
    (!allowEmptyBody && !body.trim()) ||
    body.trim().length > 6500 ||
    (summary !== undefined &&
      (typeof summary !== "string" || summary.trim().length > 280)) ||
    (cover !== undefined &&
      cover !== null &&
      cover !== "community" &&
      cover !== "event")
  )
    throw new ApiError(400, "invalid_article");
  return [
    title.trim(),
    typeof summary === "string" ? summary.trim() : "",
    body.trim(),
    cover ?? null,
  ];
}

export function newsStore(pool: Pool) {
  return {
    async listPublic() {
      const { rows } = await pool.query(
        `SELECT slug, title, COALESCE(NULLIF(summary, ''), left(COALESCE(published->'content'->>'bodyText',body), 200)) AS summary,
          cover, tags, published_at, published->'content'->>'author' AS author_name, COALESCE(published->'content'->>'bodyFormat','text') AS body_format, ${editorialFields}
         FROM public.news_articles WHERE ${publicFilter}
         ORDER BY published_at DESC, slug`,
      );
      return rows;
    },
    async readPublic(slug: string) {
      const { rows } = await pool.query(
        `SELECT slug, title, summary, body, cover, tags, published_at, published->'content'->>'author' AS author_name, COALESCE(published->'content'->>'bodyFormat','text') AS body_format, ${editorialFields}
         FROM public.news_articles WHERE slug = $1 AND ${publicFilter}`,
        [slug],
      );
      if (!rows[0]) throw new ApiError(404, "article_not_found");
      if (rows[0].body_format === "html")
        rows[0].body = sanitizeNewsHtml(rows[0].body);
      return rows[0];
    },
    async listAdmin() {
      const { rows } = await pool.query(
        `SELECT ${fields} FROM public.news_articles ORDER BY created_at DESC, slug`,
      );
      return rows;
    },
    async create(input: Record<string, unknown>) {
      const { slug } = input;
      const author = input.author ?? "";
      if (typeof author !== "string" || author.trim().length > 120)
        throw new ApiError(400, "invalid_article_author");
      if (
        typeof slug !== "string" ||
        slug.length > 80 ||
        !slugPattern.test(slug)
      )
        throw new ApiError(400, "invalid_slug");
      const { rows } = await pool.query(
        `INSERT INTO public.news_articles (slug, title, summary, body, cover, tags, draft)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT (slug) DO NOTHING RETURNING ${fields}`,
        [
          slug,
          ...articleInput(input, input.draftOnly === true),
          newsTags(input.tags ?? []),
          JSON.stringify({ content: { author: author.trim() } }),
        ],
      );
      if (!rows[0]) throw new ApiError(409, "slug_taken");
      return rows[0];
    },
    async update(slug: string, input: Record<string, unknown>) {
      const { rows } = await pool.query(
        `UPDATE public.news_articles SET title=$2, summary=$3, body=$4, cover=$5
         WHERE slug=$1 RETURNING ${fields}`,
        [slug, ...articleInput(input)],
      );
      if (!rows[0]) throw new ApiError(404, "article_not_found");
      return rows[0];
    },
    async publish(slug: string) {
      const current = await pool.query(
        "SELECT body FROM public.news_articles WHERE slug=$1",
        [slug],
      );
      if (!current.rows[0]) throw new ApiError(404, "article_not_found");
      if (!current.rows[0].body.trim())
        throw new ApiError(400, "invalid_article");
      const { rows } = await pool.query(
        `UPDATE public.news_articles
         SET published_at = CASE WHEN withdrawn_at IS NULL THEN COALESCE(published_at, now()) ELSE now() END,
             withdrawn_at = NULL
         WHERE slug=$1 RETURNING ${fields}`,
        [slug],
      );
      if (!rows[0]) throw new ApiError(404, "article_not_found");
      return rows[0];
    },
    async updateTags(slug: string, input: Record<string, unknown>) {
      const { rows } = await pool.query(
        `UPDATE public.news_articles SET tags=$2 WHERE slug=$1 RETURNING ${fields}`,
        [slug, newsTags(input.tags)],
      );
      if (!rows[0]) throw new ApiError(404, "article_not_found");
      return rows[0];
    },
    async withdraw(slug: string) {
      const { rows } = await pool.query(
        `UPDATE public.news_articles SET withdrawn_at=COALESCE(withdrawn_at, now())
         WHERE slug=$1 AND published_at IS NOT NULL RETURNING ${fields}`,
        [slug],
      );
      if (!rows[0]) throw new ApiError(404, "article_not_published");
      return rows[0];
    },
  };
}
