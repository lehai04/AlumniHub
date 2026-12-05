/**
 * VAI TRÒ: Dữ liệu và quy tắc quản lý nội dung trang chủ.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Pool } from "pg";
import sharp from "sharp";
import {
  alumniImageIsPublic,
  publicAlumniHub,
  validateAlumniHub,
} from "./noi-dung-the-alumni.ts";
import { ApiError } from "./su-kien.ts";
import { newsTags } from "./tin-tuc.ts";
import { newsHtmlText, sanitizeNewsHtml } from "./xu-ly-noi-dung-dinh-dang.ts";

const imageSlots = [
  "hero",
  "event",
  "career1",
  "career2",
  "career3",
  "career4",
] as const;
export type HomepageImage = (typeof imageSlots)[number] | `alumni${string}`;
export function isHomepageImage(slot: unknown): slot is HomepageImage {
  return (
    imageSlots.some((name) => name === slot) ||
    (typeof slot === "string" && /^alumni[a-f0-9]{32}$/.test(slot))
  );
}
const imageFields = (document: string) =>
  imageSlots.map((slot) => `${document} ? '${slot}' AS ${slot}`).join(", ");
export type ItemKind = "news" | "events";
const draftFields = `revision, COALESCE(draft->'content', '{}'::jsonb) AS content, ${imageFields("draft")}`;

function requireRevision(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 2147483647
  )
    throw new ApiError(400, "invalid_homepage_revision");
  return value;
}

function validLink(value: string) {
  if (value === "") return true;
  if (value !== value.trim() || /[\\\s\p{Cc}]/u.test(value)) return false;
  if (value.startsWith("#")) return value.length > 1;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function homepageStore(pool: Pool, page?: string, item?: ItemKind) {
  const article = item === "news";
  const table = article
    ? "public.news_articles"
    : item
      ? "public.events"
      : page
        ? "public.website_page_cms"
        : "public.homepage_cms";
  const key = item ? "slug" : "id";
  const id = page ?? true;
  const visible = item
    ? ` AND published_at IS NOT NULL${article ? " AND withdrawn_at IS NULL" : ""}`
    : "";
  const defaults = article
    ? "jsonb_build_object('title', title, 'summary', summary, 'body', body, 'bodyFormat', COALESCE(published->'content'->>'bodyFormat', 'text'), 'tags', array_to_string(tags, ', '), 'author', COALESCE(published->'content'->>'author', ''))"
    : item
      ? "jsonb_build_object('title', title, 'body', description)"
      : "'{}'::jsonb";
  const publishContent = article
    ? `, title=COALESCE(draft->'content'->>'title', title),
    summary=COALESCE(draft->'content'->>'summary', summary),
    body=COALESCE(draft->'content'->>'body', body),
    tags=CASE WHEN draft->'content' ? 'tags' THEN COALESCE(string_to_array(NULLIF(draft->'content'->>'tags', ''), ', '), '{}'::text[]) ELSE tags END,
    published_at=CASE WHEN withdrawn_at IS NULL THEN COALESCE(published_at, now()) ELSE now() END,
    withdrawn_at=NULL`
    : item
      ? `, title=COALESCE(draft->'content'->>'title', title),
    description=COALESCE(draft->'content'->>'body', description),
    published_at=COALESCE(published_at, now())`
      : "";
  return {
    async read(admin: boolean) {
      const { rows } = await pool.query(
        `SELECT revision, ${article ? "defaults || COALESCE(doc->'content', '{}'::jsonb)" : "COALESCE(doc->'content', defaults)"} AS content,
         ${imageFields("doc")}
         FROM (SELECT revision, ${admin ? "draft" : "published"} AS doc, ${defaults} AS defaults
           FROM ${table} WHERE ${key}=$1 ${admin ? "" : visible}) state`,
        [id],
      );
      if (!rows[0]) throw new ApiError(404, "cms_content_not_found");
      if (!admin && page === "alumni-card" && rows[0].content.alumniHub)
        rows[0].content.alumniHub = publicAlumniHub(rows[0].content.alumniHub);
      return rows[0];
    },
    async save(input: Record<string, unknown>) {
      const { content, revision } = input;
      if (!content || typeof content !== "object" || Array.isArray(content))
        throw new ApiError(400, "invalid_homepage_content");
      const values = Object.entries(content);
      if (
        values.length > 100 ||
        values.some(
          ([key, value]) =>
            !/^[a-z][a-zA-Z0-9]{0,39}$/.test(key) ||
            typeof value !== "string" ||
            value.length >
              (page === "alumni-card" && !item && key === "alumniHub"
                ? 90000
                : item && (key === "body" || (article && key === "bodyText"))
                  ? article
                    ? 1000000
                    : 4000
                  : 1200),
        )
      )
        throw new ApiError(400, "invalid_homepage_content");
      if (page && !item) {
        const fields = new Map(values);
        const href = fields.get("linkUrl");
        const label = fields.get("linkLabel");
        if (
          typeof href !== "string" ||
          typeof label !== "string" ||
          !validLink(href) ||
          Boolean(href) !== Boolean(label.trim())
        )
          throw new ApiError(400, "invalid_page_link");
        if (page === "alumni-card" && fields.has("alumniHub"))
          validateAlumniHub(String(fields.get("alumniHub")));
      }
      // Các thẻ nghề nghiệp chỉ nhận đường dẫn an toàn, không chấp nhận mã JavaScript.
      if (
        !page &&
        !item &&
        values.some(
          ([key, value]) =>
            /^career[1-4]Url$/.test(key) && !validLink(value as string),
        )
      )
        throw new ApiError(400, "invalid_page_link");
      if (item) {
        const fields = new Map(values);
        const title = fields.get("title");
        const body = fields.get("body");
        const summary = fields.get("summary");
        if (
          typeof title !== "string" ||
          !title.trim() ||
          title.trim().length > 160 ||
          typeof body !== "string" ||
          (article && !body.trim()) ||
          (article &&
            (typeof summary !== "string" || summary.trim().length > 280))
        )
          throw new ApiError(400, "invalid_item_content");
        const href = String(fields.get("linkUrl") ?? "");
        const label = String(fields.get("linkLabel") ?? "");
        if (!validLink(href) || Boolean(href) !== Boolean(label.trim()))
          throw new ApiError(400, "invalid_page_link");
        if (article) {
          const document = content as Record<string, string>;
          if (document.bodyFormat === "html") {
            document.body = sanitizeNewsHtml(document.body);
            document.bodyText = newsHtmlText(document.body);
            if (!document.bodyText && !document.body.includes("<img"))
              throw new ApiError(400, "invalid_item_content");
          } else {
            document.bodyFormat = "text";
            delete document.bodyText;
          }

          const author = fields.get("author");
          if (
            author !== undefined &&
            (typeof author !== "string" || author.trim().length > 120)
          )
            throw new ApiError(400, "invalid_article_author");
          const tags = fields.get("tags");
          if (tags !== undefined) {
            const normalized = newsTags(
              String(tags)
                .split(",")
                .map((tag) => tag.trim())
                .filter(Boolean),
            );
            (content as Record<string, string>).tags = normalized.join(", ");
          }
        }
      }
      const result = await pool.query(
        `UPDATE ${table} SET draft=jsonb_set(draft, '{content}', $1::jsonb), revision=revision+1
         WHERE ${key}=$3 AND revision=$2 RETURNING ${draftFields}`,
        [JSON.stringify(content), requireRevision(revision), id],
      );
      if (!result.rowCount) throw new ApiError(409, "homepage_changed");
      return result.rows[0];
    },
    async publish(revision: unknown) {
      if (page === "alumni-card" && !item) {
        const current = await this.read(true);
        if (current.content.alumniHub)
          validateAlumniHub(current.content.alumniHub, true);
      }
      if (article) {
        const current = await this.read(true);
        const body = current.content.body ?? "";
        if (
          !(current.content.bodyFormat === "html"
            ? newsHtmlText(body) || body.includes("<img")
            : body.trim())
        )
          throw new ApiError(400, "invalid_item_content");
      }
      const result = await pool.query(
        `UPDATE ${table} SET published=draft, revision=revision+1 ${publishContent}
         WHERE ${key}=$2 AND revision=$1 RETURNING ${draftFields}`,
        [requireRevision(revision), id],
      );
      if (!result.rowCount) throw new ApiError(409, "homepage_changed");
      return result.rows[0];
    },
    async writeInlineImage(type: string, bytes: Buffer) {
      if (!article) throw new ApiError(404, "not_found");
      const valid =
        (type === "image/jpeg" &&
          bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) ||
        (type === "image/png" &&
          bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
        (type === "image/webp" &&
          bytes.subarray(0, 4).toString() === "RIFF" &&
          bytes.subarray(8, 12).toString() === "WEBP");
      if (!valid || !bytes.length || bytes.length > 2097152)
        throw new ApiError(415, "invalid_homepage_image");
      const { rows } = await pool.query(
        `INSERT INTO public.news_inline_images(article_slug,content_type,bytes)
        SELECT slug,$2,$3 FROM public.news_articles WHERE slug=$1 AND (SELECT count(*) FROM public.news_inline_images WHERE article_slug=$1)<100 RETURNING id`,
        [id, type, bytes],
      );
      if (!rows[0]) throw new ApiError(400, "news_image_limit");
      return { url: `/api/news-content/${id}/inline-images/${rows[0].id}` };
    },
    async inlineImage(imageId: string, admin: boolean) {
      if (!article) throw new ApiError(404, "not_found");
      const url = `/api/news-content/${id}/inline-images/${imageId}`;
      const { rows } = await pool.query(
        `SELECT i.content_type AS type,i.bytes FROM public.news_inline_images i JOIN public.news_articles n ON n.slug=i.article_slug WHERE i.article_slug=$1 AND i.id=$2 AND ($3::boolean OR (n.published_at IS NOT NULL AND n.withdrawn_at IS NULL AND strpos(n.body,$4)>0))`,
        [id, imageId, admin, url],
      );
      if (!rows[0]) throw new ApiError(404, "news_image_not_found");
      return rows[0] as { type: string; bytes: Buffer };
    },
    async writeImage(
      slot: HomepageImage,
      type: string,
      bytes: Buffer,
      revision: unknown,
    ) {
      const valid =
        (type === "image/jpeg" &&
          bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) ||
        (type === "image/png" &&
          bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
        (type === "image/webp" &&
          bytes.subarray(0, 4).toString() === "RIFF" &&
          bytes.subarray(8, 12).toString() === "WEBP");
      if (!valid || !bytes.length || bytes.length > 2097152)
        throw new ApiError(415, "invalid_homepage_image");
      if (slot.startsWith("alumni") && (page !== "alumni-card" || item))
        throw new ApiError(400, "invalid_homepage_image");
      if (page === "alumni-card" && !item) {
        try {
          const decoded = sharp(bytes, {
            limitInputPixels: 40000000,
            failOn: "warning",
          });
          const metadata = await decoded.metadata();
          if (
            `image/${metadata.format}` !== type ||
            (metadata.pages && metadata.pages > 1)
          )
            throw new Error("Invalid image");
          await decoded.stats();
        } catch {
          throw new ApiError(415, "invalid_homepage_image");
        }
      }
      const result = await pool.query(
        `UPDATE ${table} SET draft=jsonb_set(draft, ARRAY[$1], $2::jsonb), revision=revision+1 WHERE ${key}=$4 AND revision=$3 AND (draft ? $1 OR (SELECT count(*) FROM jsonb_object_keys(draft)) < 210) RETURNING ${draftFields}`,
        [
          slot,
          JSON.stringify({ type, data: bytes.toString("base64") }),
          requireRevision(revision),
          id,
        ],
      );
      if (!result.rowCount) throw new ApiError(409, "homepage_changed");
      return result.rows[0];
    },
    async removeImage(slot: HomepageImage, revision: unknown) {
      const result = await pool.query(
        `UPDATE ${table} SET draft=draft-$1::text, revision=revision+1 WHERE ${key}=$3 AND revision=$2 RETURNING ${draftFields}`,
        [slot, requireRevision(revision), id],
      );
      if (!result.rowCount) throw new ApiError(409, "homepage_changed");
      return result.rows[0];
    },
    async image(slot: HomepageImage, admin: boolean) {
      const { rows } = await pool.query<{
        image: { type: string; data: string } | null;
        hub: string | null;
      }>(
        `SELECT ${admin ? "draft" : "published"}->$1::text AS image, ${admin ? "draft" : "published"}->'content'->>'alumniHub' AS hub FROM ${table} WHERE ${key}=$2 ${admin ? "" : visible}`,
        [slot, id],
      );
      const image = rows[0]?.image;
      if (!image) throw new ApiError(404, "homepage_image_not_found");
      if (
        !admin &&
        slot.startsWith("alumni") &&
        !alumniImageIsPublic(rows[0]?.hub ?? undefined, slot)
      )
        throw new ApiError(404, "homepage_image_not_found");
      return { type: image.type, bytes: Buffer.from(image.data, "base64") };
    },
  };
}
