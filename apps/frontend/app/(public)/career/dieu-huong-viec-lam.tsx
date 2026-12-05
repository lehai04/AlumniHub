/**
 * VAI TRÒ: Các mục điều hướng trong cổng nghề nghiệp.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { CareerIcon } from "./bieu-tuong-viec-lam";

const links = [
  ["jobs", "Tổng quan", "home"],
  ["profile", "Hồ sơ nghề nghiệp", "file"],
  ["saved", "Việc làm đã lưu", "bookmark"],
  ["history", "Việc làm đã ứng tuyển", "send"],
  ["recruit", "Đăng tin tuyển dụng", "briefcase"],
] as const;

export function CareerNavigation({
  active,
  preview = false,
}: {
  active: string;
  preview?: boolean;
}) {
  return (
    <nav className="saved-sidebar" aria-label="Khu vực nghề nghiệp">
      {links.map(([tab, label, icon]) => (
        <Link
          key={tab}
          href={
            tab === "jobs"
              ? "/career"
              : `/career?tab=${tab}${preview ? "&preview=1" : ""}`
          }
          aria-current={active === tab ? "page" : undefined}
        >
          <CareerIcon name={icon} />
          {label}
        </Link>
      ))}
      <Link href="/account">
        <CareerIcon name="gear" />
        Cài đặt tài khoản
      </Link>
    </nav>
  );
}
