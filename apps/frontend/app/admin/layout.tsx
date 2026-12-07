/**
 * VAI TRÒ: Khung bố cục dùng chung trong khu vực admin.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { readStaffSession, readUnitSession } from "../../lib/ket-noi-may-chu";
import { privateRobots } from "../../lib/toi-uu-tim-kiem";
import { SessionForm } from "../components/bieu-mau-dang-nhap";
import { BrandMark } from "../components/nhan-dien-thuong-hieu";
import { CmsIcon } from "./bieu-tuong-quan-tri";
import { CmsNavigation } from "./dieu-huong-bien-tap";
import "./quan-tri-noi-dung.css";
import "./bang-quan-tri.css";
import "./chi-tiet-ban-ghi.css";
import "./mau-cms-van-lang.css";
import "./cms-ro-rang.css";
import "./mau-tong-quan.css";
import "./responsive.css";

export const metadata: Metadata = {
  title: { default: "Quản trị Alumni Hub", template: "%s | CMS Alumni Hub" },
  description:
    "Quản lý nội dung, thành viên, sự kiện và dịch vụ cựu sinh viên Đại học Văn Lang.",
  robots: privateRobots,
};

export default async function CmsLayout({ children }: { children: ReactNode }) {
  const { account } = await readStaffSession();
  if (account?.role !== "admin" && (await readUnitSession()).account)
    redirect("/giving/manage");
  const admin = account?.role === "admin";
  const reviewer = account?.role === "reviewer";
  return (
    <div className={`cms-shell${admin || reviewer ? "" : " cms-shell-guest"}`}>
      <aside className="cms-sidebar">
        <Link className="cms-brand" href="/admin">
          <BrandMark />
          <span>
            <strong>Alumni Hub</strong>
            <small>Không gian quản trị</small>
          </span>
        </Link>
        {(admin || reviewer) && <CmsNavigation reviewer={reviewer} />}
        {(admin || reviewer) && (
          <div className="cms-institution">
            <span>Cộng đồng cựu sinh viên</span>
            <strong>
              {reviewer ? "Người duyệt nội dung" : "Quản trị viên Alumni"}
            </strong>
            <SessionForm signedIn portal="staff" />
          </div>
        )}
      </aside>
      <div className="cms-workspace">
        <header className="cms-topbar">
          <span className="cms-topbar-title">
            Trường Đại học Văn Lang <span>/ CMS</span>
          </span>
          <div className="cms-topbar-actions">
            {(admin || reviewer) && (
              <Link className="cms-profile-link" href="/admin/profile">
                <CmsIcon name="profile" />
                <span>Hồ sơ của tôi</span>
              </Link>
            )}
            <Link href="/">
              <span>Xem website</span>
              <CmsIcon name="external" />
            </Link>
          </div>
        </header>
        <main className="cms-content" id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
