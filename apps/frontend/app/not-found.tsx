/**
 * VAI TRÒ: Giao diện không tìm thấy trang trong khu vực ..
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { BackButton, LostAnimation } from "./components/minh-hoa-lac-trang";
import { BrandMark } from "./components/nhan-dien-thuong-hieu";
import "./giao-dien-khong-tim-thay.css";

export default function NotFound() {
  return (
    <main className="lost-page" id="main" tabIndex={-1}>
      <Link
        className="lost-brand"
        href="/"
        aria-label="Về trang chủ Alumni Hub"
      >
        <BrandMark />
      </Link>
      <div className="lost-content">
        <p className="lost-code">404</p>
        <LostAnimation />
        <h1>Ối! Có vẻ bạn đi lạc rồi.</h1>
        <p className="lost-description">
          Trang bạn đang tìm kiếm không tồn tại hoặc đã được chuyển đến một địa
          chỉ khác.
        </p>
        <div className="lost-actions">
          <Link className="button button-primary" href="/">
            Về trang chủ
          </Link>
          <BackButton />
        </div>
      </div>
    </main>
  );
}
