import { unzipSync } from "fflate";
import sharp from "sharp";
import { ApiError } from "./su-kien.ts";

export const documentTypes = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
];
export async function validatePostFile(data: Buffer, mime: string) {
  const invalid = () => {
    throw new ApiError(415, "invalid_document");
  };
  if (mime.startsWith("image/")) {
    try {
      const image = sharp(data, {
        animated: true,
        limitInputPixels: 40_000_000,
      });
      const info = await image.metadata();
      if (
        `image/${info.format}` !== mime ||
        (info.pages ?? 1) > 200 ||
        (info.width ?? 0) * (info.height ?? 0) * (info.pages ?? 1) > 40_000_000
      )
        invalid();
      await image.stats();
    } catch {
      throw new ApiError(415, "invalid_media_type");
    }
    return;
  }
  if (mime === "text/plain") {
    try {
      const value = new TextDecoder("utf-8", { fatal: true }).decode(data);
      if (
        [...value].some((character) => {
          const code = character.charCodeAt(0);
          return code < 32 && ![9, 10, 13].includes(code);
        })
      )
        invalid();
    } catch {
      invalid();
    }
    return;
  }
  if (mime === "application/pdf") {
    const raw = data.toString("latin1");
    if (
      !raw.startsWith("%PDF-") ||
      !raw.slice(-1024).includes("%%EOF") ||
      /\/(?:JavaScript|JS|Launch|EmbeddedFile|RichMedia|OpenAction|AA)\b/i.test(
        raw,
      )
    )
      invalid();
    return;
  }
  const entry =
    mime === documentTypes[1]
      ? "word/document.xml"
      : mime === documentTypes[2]
        ? "xl/workbook.xml"
        : mime === documentTypes[3]
          ? "ppt/presentation.xml"
          : null;
  if (!entry || data.readUInt32LE(0) !== 0x04034b50) invalid();
  // Check sizes and executable/embedded content before decompressing an Office archive.
  let size = 0,
    count = 0;
  for (let i = 0; i <= data.length - 46; i++) {
    if (data.readUInt32LE(i) !== 0x02014b50) continue;
    const length = data.readUInt16LE(i + 28),
      extra = data.readUInt16LE(i + 30),
      comment = data.readUInt16LE(i + 32);
    if (i + 46 + length + extra + comment > data.length) invalid();
    const name = data.subarray(i + 46, i + 46 + length).toString();
    size += data.readUInt32LE(i + 24);
    count++;
    if (
      size > 40 * 1024 * 1024 ||
      count > 1500 ||
      /vbaProject|\.exe$|\.js$|\.bin$|\.\.|embeddings\/|activeX\//i.test(name)
    )
      invalid();
    i += 45 + length + extra + comment;
  }
  if (!count) invalid();
  try {
    const files = unzipSync(data, {
      filter: (f) =>
        (f.name === entry ||
          f.name === "[Content_Types].xml" ||
          f.name.endsWith(".rels")) &&
        f.originalSize < 2 * 1024 * 1024,
    });
    if (!files[entry as string] || !files["[Content_Types].xml"]) invalid();
    for (const [name, content] of Object.entries(files))
      if (
        name.endsWith(".rels") &&
        /TargetMode\s*=\s*["']External/i.test(new TextDecoder().decode(content))
      )
        invalid();
  } catch {
    invalid();
  }
}
