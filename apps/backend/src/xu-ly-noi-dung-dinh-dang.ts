/**
 * VAI TRÒ: Làm sạch và chuẩn hóa nội dung bài tin định dạng HTML.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { decodeHTML } from "entities";
import sanitizeHtml from "sanitize-html";
import {
  newsHtmlStyles,
  newsHtmlTags,
  safeNewsImage,
} from "./quy-tac-noi-dung-dinh-dang.ts";

export function sanitizeNewsHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: newsHtmlTags,
    allowedAttributes: {
      "*": ["style"],
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      ol: ["start", "type"],
      li: ["value"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      col: ["span", "width"],
    },
    allowedStyles: { "*": newsHtmlStyles },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a: (_tag, attrs) => ({
        tagName: "a",
        attribs: { ...attrs, rel: "noopener noreferrer" },
      }),
    },
    exclusiveFilter: (frame) =>
      frame.tag === "img" && !safeNewsImage(frame.attribs.src ?? ""),
    nestingLimit: 60,
  });
}
export function newsHtmlText(html: string) {
  return decodeHTML(
    sanitizeHtml(html.replace(/<\/(?:p|div|h[1-6]|li|tr)>/gi, "$& "), {
      allowedTags: [],
      allowedAttributes: {},
    }),
  )
    .replace(/\s+/g, " ")
    .trim();
}
