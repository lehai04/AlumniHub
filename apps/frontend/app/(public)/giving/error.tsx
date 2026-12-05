"use client";

export default function GivingError({ reset }: { reset: () => void }) {
  return (
    <section className="giving-empty">
      <h1>Chưa tải được thông tin tài trợ</h1>
      <p>Vui lòng thử lại sau ít phút.</p>
      <button type="button" className="giving-button" onClick={reset}>
        Thử lại
      </button>
    </section>
  );
}
