/**
 * VAI TRÒ: Giao diện chờ tải trong khu vực (public)/career.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
export default function CareerLoading() {
  return (
    <section className="career-platform" role="status" aria-live="polite">
      <h1>Đang tải thông tin nghề nghiệp…</h1>
      <div className="career-platform-grid" aria-hidden="true">
        {[1, 2, 3, 4].map((id) => (
          <div
            className="career-platform-card"
            key={id}
            style={{ minHeight: 180, background: "#f3f4f7" }}
          />
        ))}
      </div>
    </section>
  );
}
