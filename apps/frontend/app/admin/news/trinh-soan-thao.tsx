/**
 * VAI TRÒ: Trình soạn thảo nội dung bài tin có định dạng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useEffect, useRef, useState } from "react";
import type suneditor from "suneditor";
import {
  cleanNewsHtmlClient,
  plainNewsHtml,
} from "../../../lib/noi-dung-html-trinh-duyet";
import { cmsMessage } from "../ngon-ngu-quan-tri";
import { importNewsWord, persistPastedImages } from "./nhap-noi-dung-word";
import "suneditor/css/editor";
import "suneditor/css/contents";
import "./trinh-soan-thao.css";

type Editor = ReturnType<typeof suneditor.create>;
export function NewsRichEditor({
  value,
  format,
  slug,
  disabled,
  onChange,
  onBusy,
}: {
  value: string;
  format?: string;
  slug: string;
  disabled: boolean;
  onChange: (html: string) => void;
  onBusy: (busy: boolean) => void;
}) {
  const target = useRef<HTMLTextAreaElement>(null),
    instance = useRef<Editor | null>(null),
    changeRef = useRef(onChange),
    busyRef = useRef(onBusy);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [wordMode, setWordMode] = useState("append");
  const initial = useRef(format === "html" ? value : plainNewsHtml(value));
  changeRef.current = onChange;
  busyRef.current = onBusy;
  async function upload(file: Blob) {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2097152
    )
      throw new Error(
        "Mỗi ảnh trong bài cần là JPG, PNG hoặc WebP tối đa 2 MB.",
      );
    const response = await fetch(
      `/api/admin/news-content/${slug}/inline-images`,
      { method: "POST", headers: { "content-type": file.type }, body: file },
    );
    if (!response.ok)
      throw new Error(
        "Chưa tải được ảnh trong bài. Kiểm tra quyền đăng nhập và thử lại.",
      );
    return (await response.json()).url as string;
  }
  const uploadRef = useRef(upload);
  uploadRef.current = upload;
  useEffect(() => {
    let cancelled = false;
    import("suneditor")
      .then(({ default: sun, plugins, langs }) => {
        if (cancelled || !target.current) return;
        const editor = sun.create(target.current, {
          value: initial.current,
          height: "480px",
          plugins: [
            plugins.font,
            plugins.fontSize,
            plugins.fontColor,
            plugins.backgroundColor,
            plugins.align,
            plugins.list,
            plugins.link,
            plugins.table,
            plugins.lineHeight,
            plugins.blockStyle,
            plugins.blockquote,
          ],
          lang: langs.en,
          buttonList: [
            ["undo", "redo"],
            ["font", "fontSize"],
            [
              "bold",
              "italic",
              "underline",
              "strike",
              "subscript",
              "superscript",
            ],
            ["fontColor", "backgroundColor"],
            ["align", "list", "lineHeight", "blockStyle", "blockquote"],
            ["link", "table", "removeFormat"],
          ],
          strictMode: {
            tagFilter: true,
            formatFilter: true,
            classFilter: true,
            textStyleTagFilter: false,
            attrFilter: false,
            styleFilter: false,
          },
          events: {
            onChange: ({ data }) => {
              changeRef.current(cleanNewsHtmlClient(data));
            },
            onPaste: async ({ event: rawEvent }) => {
              const event = rawEvent as ClipboardEvent;
              const html = event.clipboardData?.getData("text/html");
              const files = Array.from(event.clipboardData?.files ?? []);
              if (!html && !files.length) return;
              setWorking(true);
              busyRef.current(true);
              setMessage("Đang dán nội dung có định dạng…");
              try {
                let result = html
                  ? await persistPastedImages(
                      html,
                      (file) => uploadRef.current(file),
                      files,
                    )
                  : "";
                if (!html)
                  for (const file of files.filter((f) =>
                    f.type.startsWith("image/"),
                  ))
                    result += `<p><img src="${await uploadRef.current(file)}" alt=""></p>`;
                setMessage("Đã dán nội dung và giữ định dạng.");
                return result;
              } catch (error) {
                setMessage(
                  error instanceof Error
                    ? cmsMessage(error.message)
                    : "Chưa dán được nội dung.",
                );
                return false;
              } finally {
                setWorking(false);
                busyRef.current(false);
              }
            },
          },
        });
        instance.current = editor;
        setLoading(false);
      })
      .catch(() => {
        setMessage("Không tải được bộ soạn thảo. Tải lại trang để thử lại.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
      instance.current?.destroy();
      instance.current = null;
    };
  }, []);
  useEffect(() => {
    const editor = instance.current;
    if (!editor) return;
    if (disabled || working) editor.$.ui.disable();
    else editor.$.ui.enable();
  }, [disabled, working]);
  async function run(action: () => Promise<void>) {
    setWorking(true);
    onBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? cmsMessage(error.message)
          : "Thao tác chưa thành công.",
      );
    } finally {
      setWorking(false);
      onBusy(false);
    }
  }
  function emit() {
    if (instance.current)
      changeRef.current(
        cleanNewsHtmlClient(String(instance.current.$.html.get())),
      );
  }
  return (
    <div
      className="news-rich-editor"
      onPasteCapture={(event) => {
        const files = Array.from(event.clipboardData.files).filter((file) =>
          file.type.startsWith("image/"),
        );
        if (event.clipboardData.getData("text/html") || !files.length) return;
        event.preventDefault();
        event.stopPropagation();
        if (disabled || working) return;
        void run(async () => {
          for (const file of files) {
            const src = await upload(file);
            instance.current?.$.html.insert(
              `<p><img src="${src}" alt="Ảnh dán từ clipboard" style="max-width:100%;height:auto;"></p>`,
            );
          }
          emit();
          setMessage("Đã dán ảnh vào nội dung bài.");
        });
      }}
    >
      <div className="news-import-actions">
        <select
          aria-label="Cách nhập Word"
          value={wordMode}
          disabled={disabled || working || loading}
          onChange={(event) => setWordMode(event.target.value)}
        >
          <option value="append">Word: thêm vào cuối bài</option>
          <option value="replace">Word: thay toàn bộ nội dung</option>
        </select>
        <label className="button button-outline">
          Nhập từ Word
          <input
            type="file"
            accept=".docx"
            disabled={disabled || working || loading}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              void run(async () => {
                const html = await importNewsWord(file, upload);
                if (wordMode === "replace") instance.current?.$.html.set(html);
                else instance.current?.$.html.add(html);
                emit();
                setMessage(
                  "Đã nhập Word, gồm định dạng chữ, bảng, ảnh và liên kết.",
                );
              });
            }}
          />
        </label>
        <label className="button button-outline">
          Chèn ảnh trong bài
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={disabled || working || loading}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              void run(async () => {
                for (const file of files) {
                  const src = await upload(file);
                  instance.current?.$.html.insert(
                    `<p><img src="${src}" alt="${file.name.replace(/[&<>"']/g, "")}" style="max-width:100%;height:auto;"></p>`,
                  );
                }
                emit();
                setMessage("Đã chèn ảnh vào nội dung bài.");
              });
            }}
          />
        </label>
      </div>
      <p className="news-editor-help">
        Dán bằng Ctrl+V để giữ định dạng; Ctrl+Shift+V để dán văn bản thuần.
        Word: tệp .docx tối đa 20 MB.
      </p>
      {loading && <p>Đang tải bộ soạn thảo…</p>}
      <textarea
        ref={target}
        aria-label="Nội dung bài viết có định dạng"
        defaultValue=""
      />
      <output aria-live="polite">{message}</output>
    </div>
  );
}
