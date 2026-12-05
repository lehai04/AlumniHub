import type { Pool } from "pg";
import { careerTransaction } from "./nghe-nghiep-dung-chung.ts";
import { postVisibility } from "./noi-dung-bo-sung-bai-viet.ts";

export async function deliverPostTags(pool: Pool) {
  return careerTransaction(pool, async (db) => {
    const lock = await db.query(
      "SELECT pg_try_advisory_xact_lock(724024) AS locked",
    );
    if (!lock.rows[0].locked) return;
    // Delivery records make retries and multiple server processes safe.
    await db.query(`WITH due AS (
   SELECT p.id,p.published_revision,tag.account_id::uuid AS account_id
   FROM public.alumni_community_posts p
   JOIN public.community_post_versions v ON v.post_id=p.id AND v.revision=p.published_revision
   CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE(v.extras->'tags','[]')) AS tag(account_id)
   WHERE ${postVisibility("tag.account_id::uuid")} AND NOT EXISTS(SELECT 1 FROM public.community_tag_deliveries d WHERE d.post_id=p.id AND d.revision=p.published_revision AND d.account_id=tag.account_id::uuid)
   LIMIT 100
  ), delivered AS (
   INSERT INTO public.community_tag_deliveries(post_id,revision,account_id)
   SELECT id,published_revision,account_id FROM due ON CONFLICT DO NOTHING RETURNING *
  ) INSERT INTO public.career_notifications(account_id,event_key,title,body,href)
   SELECT account_id,'post-tag:'||post_id||':'||revision,'Bạn được gắn thẻ trong một bài viết','','/community/posts/'||post_id FROM delivered ON CONFLICT DO NOTHING`);
  });
}
export function startPostTagWorker(pool: Pool) {
  let running = false;
  const tick = () => {
    if (running) return;
    running = true;
    void deliverPostTags(pool)
      .catch(() => {})
      .finally(() => {
        running = false;
      });
  };
  const timer = setInterval(tick, 15000);
  timer.unref();
  tick();
  return () => clearInterval(timer);
}
