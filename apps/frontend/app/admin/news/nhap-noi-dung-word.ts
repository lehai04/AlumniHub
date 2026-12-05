/**
 * VAI TRÒ: Đọc nội dung Word vào màn biên tập tin.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { newsHtmlStyles } from "../../../../backend/src/quy-tac-noi-dung-dinh-dang";
import { cleanNewsHtmlClient } from "../../../lib/noi-dung-html-trinh-duyet";

export type UploadNewsImage = (file: Blob) => Promise<string>;
export async function persistPastedImages(
  html: string,
  upload: UploadNewsImage,
  files: File[] = [],
) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  for (const font of doc.querySelectorAll("font")) {
    const span = doc.createElement("span");
    span.style.fontFamily = font.face;
    span.style.color = font.color;
    span.innerHTML = font.innerHTML;
    font.replaceWith(span);
  }
  for (const style of doc.querySelectorAll("style")) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(style.textContent ?? "");
      for (const rule of sheet.cssRules) {
        if (!(rule instanceof CSSStyleRule)) continue;
        for (const el of doc.querySelectorAll<HTMLElement>(rule.selectorText)) {
          for (const property of Array.from(rule.style)) {
            const value = rule.style.getPropertyValue(property);
            if (
              !el.style.getPropertyValue(property) &&
              newsHtmlStyles[property]?.some((re) => re.test(value))
            )
              el.style.setProperty(property, value);
          }
        }
      }
    } catch {
      /* Ignore unsupported Office selectors; inline formatting is preserved. */
    }
  }
  const localFiles = files.filter((file) => file.type.startsWith("image/"));
  let index = 0;
  await Promise.all(
    Array.from(doc.images).map(async (image) => {
      if (/^(data:image\/(png|jpeg|webp);base64,|blob:)/.test(image.src)) {
        const blob = await (await fetch(image.src)).blob();
        image.src = await upload(blob);
      } else if (/^file:/.test(image.src) && localFiles[index])
        image.src = await upload(localFiles[index++]);
    }),
  );
  return cleanNewsHtmlClient(doc.body.innerHTML);
}

export async function importNewsWord(file: File, upload: UploadNewsImage) {
  if (!/\.docx$/i.test(file.name) || file.size > 20 * 1024 * 1024)
    throw new Error(
      "Chọn tệp Word .docx tối đa 20 MB. Với tệp .doc, hãy lưu thành .docx trong Word.",
    );
  const { renderAsync } = await import("docx-preview");
  const host = document.createElement("div");
  host.style.cssText =
    "position:fixed;left:-20000px;top:0;width:900px;visibility:hidden;pointer-events:none";
  document.body.append(host);
  try {
    const model = await renderAsync(file, host, undefined, {
      className: "news-word-import",
      inWrapper: false,
      ignoreHeight: true,
      ignoreWidth: false,
      breakPages: false,
      renderHeaders: false,
      renderFooters: false,
      useBase64URL: true,
      renderAltChunks: false,
    });
    await Promise.all(
      Array.from(host.querySelectorAll("img")).map((image) =>
        image.decode().catch(() => {}),
      ),
    );
    const paragraphs = host.querySelectorAll<HTMLElement>("p");
    const counters = new Map<string, number>();
    for (const p of paragraphs) {
      const cls = Array.from(p.classList).find((c) => c.includes("-num-"));
      if (!cls) continue;
      const num = model.numberingPart?.domNumberings?.find(
        (n: { id: string; level: number }) =>
          cls === `news-word-import-num-${n.id}-${n.level}`,
      );
      if (!num) continue;
      const key = `${num.id}-${num.level}`;
      const count = (counters.get(key) ?? Number(num.start ?? 1) - 1) + 1;
      counters.set(key, count);
      const span = document.createElement("span");
      const prefix =
        num.format === "bullet"
          ? num.levelText || "•"
          : String(num.levelText || "%1.").replace(/%(\d+)/g, (_all, level) =>
              String(counters.get(`${num.id}-${Number(level) - 1}`) ?? 1),
            );
      span.textContent = `${prefix}\u00a0`;
      p.prepend(span);
    }
    const containers = Array.from(
      host.querySelectorAll<HTMLElement>("section.news-word-import > article"),
    );
    if (!containers.length)
      throw new Error(
        "Không đọc được nội dung Word. Hãy thử lưu lại tệp dưới dạng .docx.",
      );
    for (const root of containers)
      for (const el of Array.from(root.querySelectorAll<HTMLElement>("*"))) {
        const computed = getComputedStyle(el);
        for (const [property, patterns] of Object.entries(newsHtmlStyles)) {
          if (
            ["width", "height", "max-width", "min-width"].includes(property) &&
            !["IMG", "TABLE", "TD", "TH", "COL"].includes(el.tagName)
          )
            continue;
          const value = computed.getPropertyValue(property).trim();
          if (
            !value ||
            ["auto", "none", "normal", "0px", "rgba(0, 0, 0, 0)"].includes(
              value,
            )
          )
            continue;
          if (patterns.some((pattern) => pattern.test(value)))
            el.style.setProperty(property, value);
        }
      }
    const html = await persistPastedImages(
      containers.map((container) => container.innerHTML).join(""),
      upload,
    );
    if (!html.trim()) throw new Error("Tệp Word chưa có nội dung có thể nhập.");
    return html;
  } finally {
    host.remove();
  }
}
