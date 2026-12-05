/**
 * VAI TRÒ: Khung bố cục dùng chung trong khu vực ..
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteDescription, siteName } from "../lib/toi-uu-tim-kiem";
import "./giao-dien-co-ban.css";
import "./su-kien.css";

export const metadata: Metadata = {
  title: { default: siteName, template: "%s | Alumni Hub" },
  description: siteDescription,
  icons: "/images/thuong-hieu/bieu-tuong-tab.svg",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <a className="skip-link" href="#main">
          Đến nội dung chính
        </a>
        {children}
      </body>
    </html>
  );
}
