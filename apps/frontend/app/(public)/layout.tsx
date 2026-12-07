/**
 * VAI TRÒ: Khung bố cục dùng chung trong khu vực (public).
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { readSession, readUnitSession } from "../../lib/ket-noi-may-chu";
import { BrandMark } from "../components/nhan-dien-thuong-hieu";
import { CareerIcon } from "./career/bieu-tuong-viec-lam";
import { PublicFooter } from "./chan-trang";
import { PublicNav } from "./dieu-huong-cong-khai";
import { HeaderAccount } from "./tai-khoan-dau-trang";
import { PublicExperience } from "./tuong-tac-trang-cong-khai";
import "./giao-dien-cong-khai.css";
import "./news/tin-tuc.css";
import "./career/viec-lam.css";
import "./community/cong-dong.css";
import "./nhan-dien-van-lang.css";

export default async function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [{ account }, { unit }] = await Promise.all([
    readSession(),
    readUnitSession(),
  ]);
  return (
    <div className="public-site">
      <PublicExperience />
      <header className="site-header">
        <div className="site-utility">
          <div className="shell site-utility-inner">
            <span className="header-default-title">
              Alumni Hub · Cộng đồng cựu sinh viên Văn Lang
            </span>
            <span className="header-job-title">
              Alumni Hub – Kết nối cựu sinh viên Văn Lang
            </span>
            <a href="https://www.vlu.edu.vn/">Trường Đại học Văn Lang</a>
            <Link className="header-job-support" href="/services">
              Hỗ trợ
            </Link>
            <span className="header-job-language">
              <CareerIcon name="globe" /> VI
            </span>
          </div>
        </div>
        <div className="shell header-inner">
          <Link className="brand" href="/" aria-label="Alumni Hub, trang chủ">
            <BrandMark />
          </Link>
          <PublicNav unit={Boolean(unit)} />
          <HeaderAccount account={account} unit={unit} />
        </div>
      </header>
      <main id="main" className="shell public-main" tabIndex={-1}>
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
