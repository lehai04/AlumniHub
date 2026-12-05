/**
 * VAI TRÒ: Thanh điều hướng các mục cộng đồng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import "./dieu-huong-cong-dong.css";
import { socialTabs } from "../../../lib/cong-dong";
import { FeedIcon } from "./bieu-tuong-bang-tin";

const mainItems = [
  ["posts", "Bảng tin"],
  ["people", "Tìm cựu sinh viên"],
  ["connections", "Kết nối"],
] as const;
const personalItems = ["mine", "roles", "collaborations"];

export function CommunityNavigation({
  tab,
  member,
}: {
  tab: string;
  member: boolean;
}) {
  const more = useRef<HTMLDetailsElement>(null);
  const main = useRef<HTMLDivElement>(null);
  const closeMore = () => {
    if (more.current) more.current.open = false;
  };
  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        more.current?.open &&
        !more.current.contains(event.target)
      )
        more.current.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  useEffect(() => {
    const active = main.current?.querySelector<HTMLElement>(
      `[data-tab="${tab}"]`,
    );
    if (active && main.current)
      main.current.scrollLeft = Math.max(
        0,
        active.offsetLeft - main.current.offsetLeft - 8,
      );
  }, [tab]);
  return (
    <nav className="community-navigation" aria-label="Điều hướng cộng đồng">
      <div className="community-navigation-main" ref={main}>
        {mainItems
          .filter(([id]) => member || id === "posts")
          .map(([id, label]) => (
            <Link
              key={id}
              data-tab={id}
              href={`/community?tab=${id}`}
              onClick={closeMore}
              aria-current={tab === id ? "page" : undefined}
            >
              <span>{label}</span>
            </Link>
          ))}
      </div>
      {member && (
        <details
          ref={more}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
          className="community-navigation-more"
          data-active={personalItems.includes(tab) || undefined}
        >
          <summary aria-label="Hoạt động cá nhân">
            <FeedIcon name="person" />
            <span>Cá nhân</span>
            <FeedIcon name="chevron" />
          </summary>
          <div className="community-navigation-dropdown">
            <p>Hoạt động của tôi</p>
            {socialTabs
              .filter(([id]) => personalItems.includes(id))
              .map(([id, label]) => (
                <Link
                  key={id}
                  href={`/community?tab=${id}`}
                  onClick={closeMore}
                  aria-current={tab === id ? "page" : undefined}
                >
                  {label}
                </Link>
              ))}
            <Link href="/career?tab=profile" onClick={closeMore}>
              <FeedIcon name="briefcase" />
              Hồ sơ nghề nghiệp
            </Link>
          </div>
        </details>
      )}
    </nav>
  );
}
