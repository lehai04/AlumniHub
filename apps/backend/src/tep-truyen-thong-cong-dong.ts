/**
 * VAI TRÒ: Quản lý ảnh và video trong bài viết cộng đồng.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import type { IncomingMessage } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import ffprobe from "ffprobe-static";
import type { Pool } from "pg";
import { documentTypes, validatePostFile } from "./kiem-tra-tep-bai-viet.ts";
import { ApiError } from "./su-kien.ts";
import { requireActiveMember } from "./tuong-tac-cong-dong.ts";

const run = promisify(execFile);
function storage() {
  const bucket = process.env.MEDIA_S3_BUCKET;
  if (!bucket || !process.env.MEDIA_S3_REGION)
    throw new ApiError(503, "media_storage_unconfigured");
  const endpoint = process.env.MEDIA_S3_ENDPOINT;
  if (endpoint) {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" && process.env.APP_ENV !== "dev")
      throw new ApiError(503, "media_storage_unconfigured");
  }
  return {
    bucket,
    client: new S3Client({
      region: process.env.MEDIA_S3_REGION,
      endpoint,
      requestChecksumCalculation: "WHEN_REQUIRED",
      forcePathStyle: process.env.MEDIA_S3_PATH_STYLE === "true",
    }),
  };
}
async function storeCommunityMedia(
  pool: Pool,
  account: string,
  request: IncomingMessage,
) {
  await requireActiveMember(pool, account);
  const { bucket, client } = storage();
  const mime = request.headers["content-type"]?.split(";")[0] ?? "";
  let filename = "Tệp đính kèm";
  try {
    filename = decodeURIComponent(
      String(request.headers["x-file-name"] ?? filename),
    )
      .split("")
      .filter(
        (character) =>
          character.charCodeAt(0) >= 32 &&
          character.charCodeAt(0) !== 127 &&
          !["/", "\\"].includes(character),
      )
      .join("")
      .slice(0, 200);
  } catch {
    throw new ApiError(400, "invalid_file_name");
  }
  const video = ["video/mp4", "video/webm"].includes(mime);
  if (
    !video &&
    ![
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      ...documentTypes,
    ].includes(mime)
  )
    throw new ApiError(415, "invalid_media_type");
  const limit = (video ? 500 : 10) * 1024 * 1024;
  const length = Number(request.headers["content-length"]);
  if (!Number.isSafeInteger(length) || length < 1 || length > limit)
    throw new ApiError(413, "invalid_media_size");
  // Serialize uploads per member and cap unattached uploads to limit abandoned files.
  const outstanding = await pool.query(
    "SELECT count(*)::int AS count FROM public.community_media m WHERE account_id=$1 AND NOT EXISTS(SELECT 1 FROM public.community_post_versions v WHERE m.id=ANY(v.media_ids)) AND NOT EXISTS(SELECT 1 FROM public.community_comments c WHERE m.id=ANY(c.media_ids))",
    [account],
  );
  if (outstanding.rows[0].count >= 30)
    throw new ApiError(409, "media_upload_limit");
  const dir = await mkdtemp(join(tmpdir(), "alumni-media-"));
  const path = join(dir, "upload");
  const key = `community/${account}/${randomUUID()}`;
  let uploaded = false;
  try {
    let size = 0;
    await pipeline(
      request,
      new Transform({
        transform(chunk, _encoding, callback) {
          size += chunk.length;
          callback(
            size > limit ? new ApiError(413, "invalid_media_size") : null,
            chunk,
          );
        },
      }),
      createWriteStream(path),
    );
    if ((await stat(path)).size !== length)
      throw new ApiError(400, "incomplete_upload");
    let duration: number | null = null;
    if (video) {
      let result: { stdout: string };
      try {
        result = await run(
          process.env.FFPROBE_PATH ?? ffprobe.path,
          [
            "-v",
            "error",
            "-protocol_whitelist",
            "file,pipe",
            "-show_entries",
            "format=duration,format_name:stream=codec_type",
            "-of",
            "json",
            path,
          ],
          { timeout: 30000, maxBuffer: 1024 * 1024 },
        );
      } catch {
        throw new ApiError(415, "invalid_video");
      }
      const probe = JSON.parse(result.stdout);
      duration = Number(probe.format?.duration);
      const format = String(probe.format?.format_name ?? "");
      if (
        !Number.isFinite(duration) ||
        duration <= 0 ||
        duration > 600 ||
        !probe.streams?.some(
          (stream: { codec_type: string }) => stream.codec_type === "video",
        ) ||
        !(mime === "video/mp4"
          ? format.includes("mp4")
          : format.includes("webm"))
      )
        throw new ApiError(415, "invalid_video");
    } else {
      const bytes = await readFile(path);
      await validatePostFile(bytes, mime);
    }
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: createReadStream(path),
        ContentType: mime,
        ContentLength: length,
      }),
    );
    uploaded = true;
    await requireActiveMember(pool, account);
    return (
      await pool.query(
        "INSERT INTO public.community_media(account_id,object_key,mime,bytes,duration,name) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,mime,bytes,duration,name",
        [account, key, mime, length, duration, filename],
      )
    ).rows[0];
  } catch (error) {
    if (uploaded)
      await client
        .send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
        .catch(() => {});
    throw error;
  } finally {
    await rm(dir, { recursive: true, force: true });
    client.destroy();
  }
}
export async function communityMediaUrl(key: string, name = "", mime = "") {
  const { bucket, client } = storage();
  try {
    return await getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
        ...(documentTypes.includes(mime)
          ? {
              ResponseContentDisposition: `attachment; filename="document"; filename*=UTF-8''${encodeURIComponent(name)}`,
              ResponseContentType: "application/octet-stream",
            }
          : {}),
      }),
      { expiresIn: 60 },
    );
  } finally {
    client.destroy();
  }
}

// Bound temporary disk usage to two 500 MiB videos, and one upload per member.
const uploads = new Set<string>();
export async function uploadCommunityMedia(
  pool: Pool,
  account: string,
  request: IncomingMessage,
) {
  if (uploads.has(account) || uploads.size >= 2) {
    request.resume();
    throw new ApiError(429, "media_upload_busy");
  }
  uploads.add(account);
  try {
    return await storeCommunityMedia(pool, account, request);
  } finally {
    uploads.delete(account);
  }
}
