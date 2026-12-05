/**
 * VAI TRÒ: Hiển thị phần thân bài tin theo định dạng đã lưu.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import "./noi-dung-co-dinh-dang.css";
export function ArticleBody({
  body,
  format,
}: {
  body: string;
  format?: string;
}) {
  if (format !== "html") return <div className="news-body">{body}</div>;
  return (
    <div
      className="news-body article-rich-body"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: Public HTML is sanitized on the server; draft HTML is sanitized before entering the preview frame.
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}
