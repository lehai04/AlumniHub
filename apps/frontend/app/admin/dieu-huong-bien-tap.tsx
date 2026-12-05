"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CmsIcon, type CmsIconName } from "./bieu-tuong-quan-tri";

type Entry = { href: string; label: string; icon: CmsIconName; also?: string };
const sections: { title: string; links: Entry[] }[] = [
  {
    title: "Nội dung",
    links: [
      {
        href: "/admin/news",
        label: "Tin tức",
        icon: "news",
        also: "/admin/items/news",
      },
      {
        href: "/admin/events",
        label: "Sự kiện",
        icon: "events",
        also: "/admin/items/events",
      },
      { href: "/admin/services", label: "Ưu đãi & Thư viện", icon: "services" },
      {
        href: "/admin/giving",
        label: "Đồng hành & Tài trợ",
        icon: "community",
      },
    ],
  },
  {
    title: "Thành viên & Thẻ",
    links: [
      {
        href: "/admin/applications",
        label: "Hồ sơ & Cấp thẻ",
        icon: "members",
      },
      { href: "/admin/card-tiers", label: "Hạng thẻ Alumni", icon: "card" },
    ],
  },
  {
    title: "Kiểm duyệt",
    links: [
      {
        href: "/admin/community",
        label: "Cộng đồng & Hợp tác",
        icon: "community",
      },
      { href: "/admin/career", label: "Việc làm & Tuyển dụng", icon: "career" },
    ],
  },
  {
    title: "Giao diện website",
    links: [{ href: "/admin/homepage", label: "Trang chủ", icon: "website" }],
  },
];
function matches(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
export function CmsNavigation({ reviewer }: { reviewer: boolean }) {
  const pathname = usePathname();
  const visible = reviewer
    ? [
        {
          title: "Nội dung",
          links: sections[0].links.filter(
            (row) =>
              row.href === "/admin/services" || row.href === "/admin/giving",
          ),
        },
      ]
    : sections;
  return (
    <nav className="cms-nav" aria-label="Điều hướng quản trị">
      <Link
        href="/admin"
        aria-current={pathname === "/admin" ? "page" : undefined}
      >
        <CmsIcon name="overview" />
        <span>Tổng quan</span>
      </Link>
      {visible.map((section) => (
        <div className="cms-nav-group" key={section.title}>
          <p>{section.title}</p>
          {section.links.map((entry) => (
            <Link
              href={entry.href}
              key={entry.href}
              aria-current={
                matches(pathname, entry.href) ||
                (entry.also && matches(pathname, entry.also))
                  ? "page"
                  : undefined
              }
            >
              <CmsIcon name={entry.icon} />
              <span>{entry.label}</span>
            </Link>
          ))}
          {section.title === "Giao diện website" && (
            <Link
              href="/admin/pages"
              aria-current={
                pathname === "/admin/pages" ||
                pathname.startsWith("/admin/pages/")
                  ? "page"
                  : undefined
              }
            >
              <CmsIcon name="website" />
              <span>Trang giới thiệu</span>
            </Link>
          )}
        </div>
      ))}
      <div className="cms-nav-group">
        <p>Tài khoản</p>
        <Link
          href="/admin/profile"
          aria-current={pathname === "/admin/profile" ? "page" : undefined}
        >
          <CmsIcon name="profile" />
          <span>Hồ sơ của tôi</span>
        </Link>
      </div>
    </nav>
  );
}
