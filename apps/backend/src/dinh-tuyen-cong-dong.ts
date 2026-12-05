/**
 * VAI TRÒ: Tiếp nhận yêu cầu HTTP cho các chức năng cộng đồng.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Pool } from "pg";
import { ApiError } from "./su-kien.ts";
import {
  communityMediaUrl,
  uploadCommunityMedia,
} from "./tep-truyen-thong-cong-dong.ts";
import { communitySocialStore } from "./tuong-tac-cong-dong.ts";
import { linkMetadata } from "./xem-truoc-lien-ket.ts";

export function communityHttp(pool: Pool) {
  const social = communitySocialStore(pool);
  return {
    member: social.member,
    async hasCard(account: string) {
      return Boolean(
        (
          await pool.query(
            "SELECT 1 FROM public.alumni_cards WHERE account_id=$1",
            [account],
          )
        ).rowCount,
      );
    },
    async handle(
      request: IncomingMessage,
      response: ServerResponse,
      account: string,
      admin: boolean,
      read: () => Promise<Record<string, unknown>>,
    ) {
      const url = new URL(request.url ?? "/", "http://localhost");
      const method = request.method;
      const parts = url.pathname
        .split("/")
        .filter(Boolean)
        .slice(admin ? 3 : 2);
      const [resource, id, action] = parts;
      if (
        parts.length > 3 ||
        (id && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))
      )
        throw new ApiError(404, "not_found");
      const send = (data: unknown, status = 200) => {
        response.writeHead(status, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        });
        response.end(JSON.stringify(data));
      };
      if (admin) {
        if (
          resource === "comments" &&
          id &&
          action === "visibility" &&
          method === "PATCH"
        )
          return send(
            await social.hideComment(
              account,
              id,
              (await read()).hidden === true,
              true,
            ),
          );
        if (resource === "members" && !id && method === "GET")
          return send(await social.members(url.searchParams));
        if (resource === "members" && id && !action && method === "PATCH")
          return send(await social.membership(account, id, await read()));
        if (resource === "posts" && !id && method === "GET")
          return send(await social.reviewPosts(url.searchParams));
        if (resource === "posts" && id && !action && method === "PATCH")
          return send(await social.reviewPost(account, id, await read()));
        if (resource === "reports" && !id && method === "GET")
          return send(await social.reports(url.searchParams));
        if (resource === "reports" && id && !action && method === "PATCH")
          return send(await social.reviewReport(account, id, await read()));
      } else {
        if (resource === "link-preview" && !id && method === "GET")
          return send(await linkMetadata(url.searchParams.get("url") ?? ""));
        if (resource === "draft" && !id) {
          if (method === "GET") return send(await social.draft(account));
          if (method === "PUT")
            return send(await social.draft(account, await read()));
          if (method === "DELETE")
            return send(await social.draft(account, null));
        }
        if (resource === "attachments" && !id && method === "GET")
          return send(await social.attachments(account, url.searchParams));
        if (resource === "board" && !id && method === "GET")
          return send(await social.feed(account, url.searchParams));
        if (resource === "posts" && !id && method === "GET")
          return send(await social.myPosts(account, url.searchParams));
        if (resource === "posts" && !id && method === "POST")
          return send(await social.savePost(account, null, await read()), 201);
        if (resource === "posts" && id) {
          if (action === "reactions" && method === "GET")
            return send(await social.reactors(account, id, url.searchParams));
          if (
            action === "reaction" &&
            (method === "PUT" || method === "DELETE")
          )
            return send(
              await social.react(
                account,
                id,
                method === "DELETE" ? null : (await read()).reaction,
              ),
            );
          if (action === "comment-settings" && method === "PATCH")
            return send(
              await social.commentSettings(account, id, await read()),
            );
          if (action === "quote" && method === "POST")
            return send(await social.quote(account, id, await read()), 201);
          if (action === "poll" && (method === "GET" || method === "POST"))
            return send(
              await social.poll(
                account,
                id,
                method === "POST" ? await read() : undefined,
              ),
            );
          if (!action && method === "GET")
            return send(await social.post(account, id));
          if (!action && method === "PATCH")
            return send(await social.savePost(account, id, await read()));
          if (!action && method === "DELETE")
            return send(await social.deletePost(account, id));
          if (
            (action === "like" || action === "repost") &&
            (method === "POST" || method === "DELETE")
          )
            return send(
              await social.toggle(account, id, action, method === "POST"),
            );
          if (action === "comments" && method === "GET")
            return send(await social.comments(account, id, url.searchParams));
          if (action === "comments" && method === "POST")
            return send(await social.comment(account, id, await read()), 201);
        }
        if (
          resource === "comments" &&
          id &&
          action === "like" &&
          (method === "POST" || method === "DELETE")
        )
          return send(await social.commentLike(account, id, method === "POST"));
        if (
          resource === "comments" &&
          id &&
          action === "visibility" &&
          method === "PATCH"
        )
          return send(
            await social.hideComment(
              account,
              id,
              (await read()).hidden === true,
            ),
          );
        if (
          resource === "comments" &&
          id &&
          !action &&
          (method === "PATCH" || method === "DELETE")
        )
          return send(
            await social.editComment(
              account,
              id,
              method === "PATCH" ? await read() : null,
            ),
          );
        if (resource === "people" && !id && method === "GET")
          return send(await social.people(account, url.searchParams));
        if (resource === "profiles" && id && method === "GET")
          return send(await social.profile(account, id, url.searchParams));
        if (resource === "connections" && !id && method === "GET")
          return send(await social.connections(account, url.searchParams));
        if (resource === "connections" && !id && method === "POST") {
          const target = String((await read()).target_id ?? "");
          if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target))
            throw new ApiError(400, "invalid_target");
          return send(await social.connect(account, target), 201);
        }
        if (resource === "connections" && id && !action && method === "PATCH")
          return send(
            await social.connectionAction(
              account,
              id,
              String((await read()).action ?? ""),
            ),
          );
        if (
          resource === "follows" &&
          id &&
          !action &&
          (method === "POST" || method === "DELETE")
        )
          return send(await social.follow(account, id, method === "POST"));
        if (resource === "reports" && !id && method === "POST")
          return send(await social.report(account, await read()), 201);
        if (resource === "media" && !id && method === "POST")
          return send(await uploadCommunityMedia(pool, account, request), 201);
      }
      if (resource === "media" && id && !action && method === "GET") {
        const media = await social.media(account, id, admin);
        if (url.searchParams.get("metadata") === "1")
          return send({
            mime: media.mime,
            name: media.name,
            bytes: Number(media.bytes),
          });
        const location = await communityMediaUrl(
          media.object_key,
          media.name,
          media.mime,
        );
        response.writeHead(307, {
          Location: location,
          "Cache-Control": "private, no-store",
        });
        response.end();
        return;
      }
      throw new ApiError(404, "not_found");
    },
  };
}
