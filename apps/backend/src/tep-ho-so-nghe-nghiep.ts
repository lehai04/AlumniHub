/**
 * VAI TRÒ: Quản lý tệp hồ sơ và CV nghề nghiệp.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { unzipSync } from "fflate";
import { ApiError } from "./su-kien.ts";

const key = randomBytes(32);
export const cvTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
export function careerCvPolicy() {
  const max = Number(process.env.CAREER_CV_MAX_BYTES ?? 5242880);
  return {
    maxBytes: Number.isInteger(max) && max >= 1024 && max <= 5242880 ? max : 0,
    mimeTypes: cvTypes,
  };
}
export function validateCareerFile(data: Buffer, mime: string, name: string) {
  const max = careerCvPolicy().maxBytes;
  if (
    !Number.isInteger(max) ||
    max < 1024 ||
    max > 5242880 ||
    !data.length ||
    data.length > max
  )
    throw new ApiError(413, "request_too_large");
  if (
    !name.trim() ||
    name.length > 120 ||
    /[\p{Cc}\\/]/u.test(name) ||
    !cvTypes.includes(mime)
  )
    throw new ApiError(415, "cv_format_required");
  if (mime === "application/pdf") {
    if (
      data.subarray(0, 5).toString() !== "%PDF-" ||
      !data.subarray(-1024).toString().includes("%%EOF")
    )
      throw new ApiError(415, "cv_format_required");
  } else if (mime === "application/msword") {
    if (
      data.length < 512 ||
      data.subarray(0, 8).toString("hex") !== "d0cf11e0a1b11ae1" ||
      data.readUInt16LE(28) !== 0xfffe
    )
      throw new ApiError(415, "cv_format_required");
  } else {
    // Inspect central-directory sizes before decompression to reject zip bombs/macros.
    let total = 0,
      entries = 0;
    for (let index = 0; index <= data.length - 46; index++)
      if (data.readUInt32LE(index) === 0x02014b50) {
        const length = data.readUInt16LE(index + 28),
          extra = data.readUInt16LE(index + 30),
          comment = data.readUInt16LE(index + 32);
        if (index + 46 + length + extra + comment > data.length)
          throw new ApiError(415, "cv_format_required");
        total += data.readUInt32LE(index + 24);
        entries++;
        const entry = data.subarray(index + 46, index + 46 + length).toString();
        if (
          total > 20 * 1024 * 1024 ||
          entries > 512 ||
          /vbaProject|\.exe$|\.js$|\.bin$|\.\./i.test(entry)
        )
          throw new ApiError(415, "cv_format_required");
        index += 45 + length + extra + comment;
      }
    if (!entries) throw new ApiError(415, "cv_format_required");
    try {
      const files = unzipSync(data, {
        filter: (file) =>
          file.name === "word/document.xml" &&
          file.originalSize < 2 * 1024 * 1024,
      });
      if (!files["word/document.xml"]) throw new Error();
    } catch {
      throw new ApiError(415, "cv_format_required");
    }
  }
  return { data, name: name.trim(), mime_type: mime };
}
export function careerFileToken(
  account: string,
  id: string,
  expires = Date.now() + 300000,
) {
  return {
    expires,
    token: createHmac("sha256", key)
      .update(`${account}:${id}:${expires}`)
      .digest("hex"),
  };
}
export function checkCareerFileToken(
  account: string,
  id: string,
  expires: string,
  token: string,
) {
  const time = Number(expires);
  if (
    !Number.isSafeInteger(time) ||
    time < Date.now() ||
    time > Date.now() + 300000 ||
    !/^[a-f0-9]{64}$/.test(token)
  )
    throw new ApiError(403, "file_link_expired");
  const expected = careerFileToken(account, id, time).token;
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(token)))
    throw new ApiError(403, "file_link_expired");
}
