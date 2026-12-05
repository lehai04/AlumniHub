"use client";

export default function CmsError({ reset }: { reset: () => void }) {
  return (
    <section className="cms-manage" role="alert">
      <h1>Chưa tải được nội dung</h1>
      <p>
        Kết nối tới hệ thống đang bị gián đoạn. Vui lòng thử lại sau ít phút.
      </p>
      <div>
        <button className="cms-export-button" type="button" onClick={reset}>
          Thử lại
        </button>
      </div>
    </section>
  );
}
