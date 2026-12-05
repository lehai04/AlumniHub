/**
 * VAI TRÒ: Giao diện xử lý lỗi trong khu vực (public)/community.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
export default function CommunityError({ reset }: { reset: () => void }) {
  return (
    <section className="page-section">
      <h1>Chưa tải được Cộng đồng</h1>
      <p role="alert">Kiểm tra kết nối và thử tải lại nội dung.</p>
      <button className="button button-primary" type="button" onClick={reset}>
        Thử lại
      </button>
    </section>
  );
}
