/**
 * VAI TRÒ: Kiểm thử: làm sạch và chuẩn hóa nội dung bài tin định dạng HTML.
 * CÁCH ĐỌC: Mỗi test mô tả một hành vi cần giữ đúng; chạy npm test ở gốc alumni-hub sau khi sửa logic.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  newsHtmlText,
  sanitizeNewsHtml,
} from "../src/xu-ly-noi-dung-dinh-dang.ts";

test("preserves article formatting, tables, links and uploaded images", () => {
  const src =
    "/api/news-content/example/inline-images/11111111-1111-4111-8111-111111111111";
  const html = sanitizeNewsHtml(
    `<h2 style="font-family:'Times New Roman';font-size:24pt;color:#b71430;text-align:center">Tiêu đề</h2><p><strong>Đậm</strong> <em>Nghiêng</em> <u>Gạch chân</u></p><table><tr><td colspan="2" style="background-color:#ffeeaa;border:1px solid #333">Ô bảng</td></tr></table><a href="https://www.vlu.edu.vn/">VLU</a><img src="${src}" alt="Ảnh">`,
  );
  for (const part of [
    "font-family",
    "24pt",
    "#b71430",
    "text-align:center",
    "<strong>",
    "<em>",
    "<u>",
    'colspan="2"',
    src,
    "noopener noreferrer",
  ])
    assert.ok(html.includes(part), part);
  assert.equal(
    newsHtmlText("<p>Văn &amp; Lang</p><p>Thế hệ mới</p>"),
    "Văn & Lang Thế hệ mới",
  );
});
test("removes executable HTML, CSS overlays, tracking schemes and embedded files", () => {
  const clean = sanitizeNewsHtml(
    '<script>alert(1)</script><iframe src="https://evil.test"></iframe><p onclick="alert(1)" style="color:red;position:fixed;inset:0;background-image:url(https://evil.test)">An toàn</p><a href="javascript:alert(1)">Link</a><img src="data:image/svg+xml;base64,AA"><img src="file:///secret"><svg onload="alert(1)"></svg>',
  );
  for (const forbidden of [
    "script",
    "iframe",
    "onclick",
    "position",
    "inset",
    "background-image",
    "javascript:",
    "data:",
    "file:",
    "svg",
  ])
    assert.equal(clean.includes(forbidden), false, forbidden);
  assert.ok(clean.includes("color:red"));
  assert.ok(clean.includes("An toàn"));
});
