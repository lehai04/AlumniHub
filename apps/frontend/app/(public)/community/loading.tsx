/**
 * VAI TRÒ: Giao diện chờ tải trong khu vực (public)/community.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
export default function LoadingCommunity() {
  return (
    <section className="community-space" aria-busy="true">
      <h1>Cộng đồng Alumni</h1>
      <p role="status">Đang tải nội dung cộng đồng…</p>
    </section>
  );
}
