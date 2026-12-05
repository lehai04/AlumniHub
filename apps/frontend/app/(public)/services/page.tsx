import Link from "next/link";
import { ServicesRedirect } from "./chuyen-trang-dich-vu";
export const metadata = {
  title: "Dịch vụ Alumni",
  robots: { index: false },
  alternates: { canonical: "/alumni-card" },
};
/** Giữ hash ưu đãi/thư viện của các liên kết cũ khi chuyển sang trang tổng hợp. */
export default function ServicesPage() {
  return (
    <section className="page-section">
      <ServicesRedirect />
      <h1>Dịch vụ dành cho Alumni</h1>
      <p>Dịch vụ được tích hợp tại trang Thẻ Alumni.</p>
      <Link href="/alumni-card#services">Mở Dịch vụ Alumni →</Link>
      <p>
        <Link href="/alumni-card#benefits">Ưu đãi Alumni</Link> ·{" "}
        <Link href="/alumni-card#library">Thư viện</Link>
      </p>
    </section>
  );
}
