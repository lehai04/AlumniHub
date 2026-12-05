/**
 * VAI TRÒ: Chuẩn hóa nội dung HTML phía trình duyệt.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import DOMPurify from "dompurify";
import {
  newsHtmlStyles,
  newsHtmlTags,
  safeNewsImage,
} from "../../backend/src/quy-tac-noi-dung-dinh-dang";

export function plainNewsHtml(text: string) {
  return text
    .split(/\n\s*\n/)
    .map(
      (p) =>
        `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`,
    )
    .join("");
}
export function cleanNewsHtmlClient(html: string, temporaryImages = false) {
  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: newsHtmlTags,
    ALLOWED_ATTR: [
      "style",
      "href",
      "title",
      "target",
      "rel",
      "src",
      "alt",
      "width",
      "height",
      "start",
      "type",
      "value",
      "colspan",
      "rowspan",
      "scope",
      "span",
    ],
    RETURN_DOM_FRAGMENT: true,
  });
  for (const node of fragment.querySelectorAll<HTMLElement>("*")) {
    for (const property of Array.from(node.style))
      if (
        !newsHtmlStyles[property]?.some((pattern) =>
          pattern.test(node.style.getPropertyValue(property).trim()),
        )
      )
        node.style.removeProperty(property);
    if (
      node.tagName === "IMG" &&
      !safeNewsImage(node.getAttribute("src") ?? "") &&
      !(
        temporaryImages &&
        /^(data:image\/(png|jpeg|webp);base64,|blob:)/.test(
          node.getAttribute("src") ?? "",
        )
      )
    )
      node.remove();
    if (node.tagName === "A") node.setAttribute("rel", "noopener noreferrer");
  }
  const container = document.createElement("div");
  container.append(fragment);
  return container.innerHTML;
}
