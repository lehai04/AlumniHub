import type { SocialComment } from "../../../lib/cong-dong";

// Kiểm tra API của nội dung gốc: một số trang trả HTTP 200 cho màn hình không khả dụng.
export async function notificationDestination(href: string) {
  const destination = new URL(href, window.location.origin);
  if (destination.origin !== window.location.origin || !href.startsWith("/"))
    throw new Error("invalid_notification_destination");
  const post = destination.pathname.match(
    /^\/community\/posts\/([a-f0-9-]{36})$/,
  );
  const detail = destination.pathname.match(/^\/(events|news)\/([a-z0-9-]+)$/);
  const job = destination.pathname.match(/^\/career\/jobs\/([a-f0-9-]{36})$/);
  const endpoint = post
    ? `/api/community/posts/${post[1]}`
    : detail
      ? `/api/${detail[1]}/${detail[2]}`
      : job
        ? `/api/career/jobs/${job[1]}`
        : destination.pathname + destination.search;
  const options = {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  } as const;
  let response = await fetch(endpoint, options);
  if (job && [401, 403].includes(response.status))
    response = await fetch(`/api/career-public/jobs/${job[1]}`, options);
  if ([401, 403, 404, 410].includes(response.status)) return false;
  if (!response.ok) throw new Error("notification_destination_unavailable");
  const comment = destination.searchParams.get("comment");
  if (post && comment) {
    const comments = await fetch(
      `/api/community/posts/${post[1]}/comments?focus=${encodeURIComponent(comment)}`,
      options,
    );
    if ([400, 401, 403, 404, 410].includes(comments.status)) return false;
    if (!comments.ok) throw new Error("notification_destination_unavailable");
    const rows: SocialComment[] = await comments.json();
    return rows.some(
      (row) => row.id === comment && !row.unavailable && !row.hidden,
    );
  }
  return true;
}
