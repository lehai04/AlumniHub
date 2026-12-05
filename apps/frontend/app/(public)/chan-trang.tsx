/** Footer dùng chung theo bố cục Văn Lang; các liên kết mạng xã hội đối chiếu trên vlu.edu.vn. */
import Link from "next/link";
import { BrandMark } from "../components/nhan-dien-thuong-hieu";
import "./chan-trang.css";

const networks = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/truongdaihocvanlang",
    path: "M13.5 22v-9h3l.5-4h-3.5V6.5c0-1 .3-1.5 1.8-1.5H17V1.4A20 20 0 0 0 14.4 1C11.7 1 10 2.7 10 5.8V9H7v4h3v9Z",
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@vanlanguniversity",
    path: "M22 7a3 3 0 0 0-2-2C17 4 7 4 4 5a3 3 0 0 0-2 2c-1 3-1 7 0 10a3 3 0 0 0 2 2c3 1 13 1 16 0a3 3 0 0 0 2-2c1-3 1-7 0-10ZM10 16V8l7 4Z",
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/vanlanguniversity/",
    path: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5-4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Z",
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@vanlanguniversity",
    path: "M14 2h4c0 3 2 5 5 5v4a10 10 0 0 1-5-2v8a7 7 0 1 1-7-7v4a3 3 0 1 0 3 3Z",
  },
];

export function PublicFooter() {
  return (
    <footer className="site-footer vlu-footer">
      <svg
        className="vlu-footer-building"
        viewBox="0 0 360 190"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        aria-hidden="true"
      >
        <path d="M12 177 350 156M29 170V56L163 13l143 34v117M29 56l134 32 143-41M163 88v83M29 75l134 30 143-40M29 95l134 27 143-39M29 115l134 24 143-39M29 135l134 21 143-38M29 155l134 18 143-36M163 13v75M42 52v119M58 47v123M74 42v129M90 37v134M106 32v140M122 27v145M138 22v150M179 84v86M195 79v90M211 74v94M227 70v97M243 65v101M259 61v104M275 56v108M291 52v111M306 79l33 10v72M306 99l33 9M306 119l33 8M306 139l33 6" />
        <path d="m199 99 19-4-1 28-9 12-10-10Z" strokeWidth="2" />
        <path d="m202 109 6 7 7-15" strokeWidth="2" />
      </svg>
      <div className="shell footer-inner">
        <div className="footer-identity">
          <Link
            className="brand footer-brand"
            href="/"
            aria-label="Alumni Hub, trang chủ"
          >
            <BrandMark />
          </Link>
          <p>
            Alumni Hub – Kết nối tri thức,
            <br />
            lan tỏa giá trị VLU.
          </p>
        </div>
        <nav className="footer-links" aria-label="Liên kết nhanh">
          <strong>Khám phá</strong>
          <Link href="/news">Tin tức</Link>
          <Link href="/events">Sự kiện</Link>
          <Link href="/career">Việc làm</Link>
          <Link href="/community">Cộng đồng</Link>
          <Link href="/alumni-card#services">Dịch vụ</Link>
          <Link href="/alumni-card">Thẻ Alumni</Link>
        </nav>
        <nav className="footer-links" aria-label="Hỗ trợ Alumni">
          <strong>Hỗ trợ</strong>
          <Link href="/alumni-card#faq">Câu hỏi thường gặp</Link>
          <Link href="/alumni-card#about-card">Hướng dẫn sử dụng</Link>
          <a
            href="https://vhub.vlu.edu.vn/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Liên hệ hỗ trợ qua VHub
          </a>
          <Link href="/alumni-card#services">Ưu đãi &amp; thư viện</Link>
        </nav>
        <nav className="footer-connect" aria-label="Kết nối với chúng tôi">
          <strong>Kết nối với chúng tôi</strong>
          <div>
            {networks.map((network) => (
              <a
                key={network.name}
                href={network.href}
                aria-label={`${network.name} Trường Đại học Văn Lang`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d={network.path} />
                </svg>
                <span className="footer-social-label">{network.name}</span>
              </a>
            ))}
          </div>
          <a className="footer-university" href="https://www.vlu.edu.vn/">
            Trường Đại học Văn Lang ↗
          </a>
        </nav>
      </div>
    </footer>
  );
}
