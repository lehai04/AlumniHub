/**
 * VAI TRÒ: Thanh điều hướng đầu khu vực nghề nghiệp.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const links = [
  ["jobs", "Tìm việc làm", "/career"],
  ["matched", "Việc làm phù hợp", "/career/matched"],
  ["saved", "Việc làm đã lưu", "/career?tab=saved"],
  ["history", "Việc làm đã ứng tuyển", "/career?tab=history"],
  ["profile", "Hồ sơ & CV", "/career?tab=profile"],
  ["recruit", "Đăng tin tuyển dụng", "/career?tab=recruit"],
] as const;
export function CareerTopNavigation() {
  const path = usePathname(),
    search = useSearchParams();
  const active = path.startsWith("/career/matched")
    ? "matched"
    : path.startsWith("/career/recruiter")
      ? "recruit"
      : (search.get("tab") ?? "jobs");
  return (
    <nav className="career-top-navigation" aria-label="Điều hướng việc làm">
      {links.map(([key, label, href]) => (
        <Link
          key={key}
          href={href}
          aria-current={key === active ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
