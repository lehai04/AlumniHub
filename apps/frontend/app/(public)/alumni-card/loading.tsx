export default function LoadingAlumniCard() {
  return (
    <div
      className="hub-container hub-content"
      role="status"
      aria-busy="true"
      aria-label="Đang tải thông tin thẻ Alumni"
    >
      <div className="hub-skeleton" />
      <div className="hub-skeleton" />
      <p>Đang tải thông tin thẻ và dịch vụ…</p>
    </div>
  );
}
