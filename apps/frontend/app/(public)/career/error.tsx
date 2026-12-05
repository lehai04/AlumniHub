/**
 * VAI TRÒ: Giao diện xử lý lỗi trong khu vực (public)/career.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import Link from "next/link";
export default function CareerError({ reset }: { reset: () => void }) {
  return (
    <section className="career-platform">
      <h1>Chưa tải được thông tin nghề nghiệp</h1>
      <p>
        Vui lòng thử lại sau ít phút. Dữ liệu hồ sơ của bạn vẫn được giữ nguyên.
      </p>
      <div className="career-platform-actions">
        <button type="button" className="button button-primary" onClick={reset}>
          Thử lại
        </button>
        <Link href="/career">Về trang việc làm</Link>
      </div>
    </section>
  );
}
