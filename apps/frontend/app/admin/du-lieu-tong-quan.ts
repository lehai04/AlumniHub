import type { ServiceContent } from "../../lib/dich-vu";
import { type Event, readBackend } from "../../lib/ket-noi-may-chu";
import type { Article } from "../../lib/tin-tuc";

type Application = {
  created_at: string;
  code: string | null;
  issued_at: string | null;
  revoked_at: string | null;
};
export type DashboardData = {
  applications: { created: string; issued: string | null }[];
  totals: {
    applications: number | null;
    active: number | null;
    pending: number | null;
    revoked: number | null;
    events: number | null;
    registrations: number | null;
  };
  content: {
    label: string;
    published: number;
    draft: number;
    other: number;
    href: string;
  }[];
  events: {
    slug: string;
    title: string;
    date: string;
    capacity: number;
    registered: number;
  }[];
  unavailable: string[];
  updatedAt: string;
};

// Chỉ chuyển ngày và số liệu tổng hợp sang trình duyệt, không chuyển thông tin cá nhân.
export async function readDashboard(reviewer: boolean): Promise<DashboardData> {
  const unavailable: string[] = [];
  async function load<T>(path: string, name: string): Promise<T | null> {
    try {
      const response = await readBackend(path, true);
      if (response.ok) return await response.json();
    } catch {
      /* Nguồn lỗi được ghi nhận riêng, không thay bằng số 0. */
    }
    unavailable.push(name);
    return null;
  }
  const [profiles, events, news, services] = await Promise.all([
    reviewer
      ? null
      : load<{ applications: Application[] }>(
          "/api/admin/applications",
          "Hồ sơ và thẻ",
        ),
    reviewer ? null : load<Event[]>("/api/admin/events", "Sự kiện"),
    reviewer ? null : load<Article[]>("/api/admin/news", "Tin tức"),
    load<ServiceContent[]>("/api/admin/services", "Ưu đãi và Thư viện"),
  ]);
  const applications = profiles?.applications;
  const now = new Date();
  return {
    applications:
      applications?.map((row) => ({
        created: row.created_at,
        issued: row.issued_at,
      })) ?? [],
    totals: {
      applications: applications?.length ?? null,
      active:
        applications?.filter((row) => row.code && !row.revoked_at).length ??
        null,
      pending: applications?.filter((row) => !row.code).length ?? null,
      revoked: applications?.filter((row) => row.revoked_at).length ?? null,
      events:
        events?.filter(
          (row) => row.published_at && new Date(row.starts_at) >= now,
        ).length ?? null,
      registrations:
        events?.reduce((sum, row) => sum + row.registered_people, 0) ?? null,
    },
    content: [
      ...(news
        ? [
            {
              label: "Tin tức",
              published: news.filter(
                (row) => row.published_at && !row.withdrawn_at,
              ).length,
              draft: news.filter(
                (row) => !row.published_at && !row.withdrawn_at,
              ).length,
              other: news.filter((row) => row.withdrawn_at).length,
              href: "/admin/news",
            },
          ]
        : []),
      ...(events
        ? [
            {
              label: "Sự kiện",
              published: events.filter((row) => row.published_at).length,
              draft: events.filter((row) => !row.published_at).length,
              other: 0,
              href: "/admin/events",
            },
          ]
        : []),
      ...(services
        ? (["benefits", "library"] as const).map((category) => {
            const rows = services.filter((row) => row.category === category);
            return {
              label: category === "benefits" ? "Ưu đãi" : "Thư viện",
              published: rows.filter((row) => row.status === "published")
                .length,
              draft: rows.filter((row) => row.status === "draft").length,
              other: rows.filter(
                (row) =>
                  row.status === "submitted" || row.status === "withdrawn",
              ).length,
              href: "/admin/services",
            };
          })
        : []),
    ],
    events:
      events
        ?.filter((row) => row.published_at && new Date(row.starts_at) >= now)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .slice(0, 4)
        .map((row) => ({
          slug: row.slug,
          title: row.title,
          date: row.starts_at,
          capacity: row.capacity,
          registered: row.registered_people,
        })) ?? [],
    unavailable,
    updatedAt: now.toISOString(),
  };
}
