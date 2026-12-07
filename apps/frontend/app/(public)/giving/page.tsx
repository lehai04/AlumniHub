import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  type GivingCampaign,
  givingCategories,
  givingDate,
  givingMoney,
  givingOpen,
} from "../../../lib/dong-hanh-tai-tro";
import { readBackend, readUnitSession } from "../../../lib/ket-noi-may-chu";
import "./dong-hanh.css";

export const metadata: Metadata = {
  title: "Đồng hành & Tài trợ",
  description:
    "Kết nối cựu sinh viên, doanh nghiệp và các đơn vị Văn Lang trong các chương trình hợp tác và tài trợ.",
};
export default async function GivingPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    unit?: string;
    status?: string;
    view?: string;
  }>;
}) {
  const [filters, unitSession] = await Promise.all([
    searchParams,
    readUnitSession(),
  ]);
  if (unitSession.account && filters.view !== "explore")
    redirect("/giving/manage");
  const response = await readBackend("/api/giving");
  if (!response.ok) throw new Error("Không tải được chương trình tài trợ.");
  const campaigns: GivingCampaign[] = await response.json();
  const units = [...new Set(campaigns.map((c) => c.unit_name))];
  const visible = campaigns.filter(
    (c) =>
      (!filters.category || c.content.category === filters.category) &&
      (!filters.unit || c.unit_name === filters.unit) &&
      (!filters.status ||
        (filters.status === "open" ? givingOpen(c) : !givingOpen(c))),
  );
  return (
    <div className="giving-explore">
      <header className="giving-hero">
        <div>
          <p className="giving-eyebrow">
            <GivingCategoryIcon category="community" /> KẾT NỐI & HỢP TÁC
          </p>
          <h1>
            Đồng hành &amp;
            <br />
            <span>Tài trợ</span>
          </h1>
          <p className="giving-hero-lead">
            Kết nối nguồn lực, phát triển cộng đồng.
          </p>
          <p>
            Kết nối cựu sinh viên, doanh nghiệp và các đơn vị Văn Lang qua những
            chương trình học bổng, nghiên cứu, sự kiện và phát triển cộng đồng.
          </p>
          <div className="giving-actions">
            <a className="giving-button" href="#programs">
              Khám phá chương trình <span aria-hidden="true">↓</span>
            </a>
            <Link
              className="giving-button giving-secondary"
              href={unitSession.account ? "/giving/manage" : "/giving/mine"}
            >
              {unitSession.account ? "Quản lý chương trình" : "Tài trợ của tôi"}
            </Link>
          </div>
        </div>
        <aside className="giving-hero-note">
          <Image
            src="/images/tai-tro/ket-noi-doanh-nghiep.svg"
            alt="Bắt tay hợp tác, kết nối doanh nghiệp, nhà trường và cộng đồng cựu sinh viên"
            width={540}
            height={260}
            preload
          />
          <strong>
            Thông tin rõ ràng.
            <br />
            Theo dõi thuận tiện.
          </strong>
          <p>
            Tìm hiểu chương trình, đăng ký tài trợ
            <br />
            và theo dõi trạng thái tiếp nhận.
          </p>
        </aside>
      </header>
      <div className="giving-how-heading">
        <span>QUY TRÌNH THAM GIA</span>
        <h2>Ba bước đăng ký tài trợ</h2>
      </div>
      <section className="giving-steps" aria-label="Cách thức tài trợ">
        <p>
          <b>01</b>
          <strong>Chọn chương trình</strong>
          <span>Xem mục tiêu, kế hoạch và nhu cầu tài trợ.</span>
        </p>
        <p>
          <b>02</b>
          <strong>Đăng ký tài trợ</strong>
          <span>Chọn tài trợ bằng tiền hoặc hiện vật.</span>
        </p>
        <p>
          <b>03</b>
          <strong>Xác nhận tiếp nhận</strong>
          <span>Theo dõi trạng thái đăng ký và kết quả đối soát.</span>
        </p>
      </section>
      <section id="programs" aria-labelledby="giving-programs-title">
        <div className="giving-section-title">
          <div>
            <p className="giving-eyebrow">CHƯƠNG TRÌNH TỪ CÁC ĐƠN VỊ</p>
            <h2 id="giving-programs-title">Các chương trình tài trợ</h2>
          </div>
          <span>{visible.length} chương trình</span>
        </div>
        <form className="giving-filters" method="get" action="/giving#programs">
          {unitSession.account && (
            <input type="hidden" name="view" value="explore" />
          )}
          <label>
            Hạng mục
            <select name="category" defaultValue={filters.category ?? ""}>
              <option value="">Tất cả hạng mục</option>
              {Object.entries(givingCategories).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Đơn vị
            <select name="unit" defaultValue={filters.unit ?? ""}>
              <option value="">Tất cả đơn vị</option>
              {units.map((unit) => (
                <option key={unit}>{unit}</option>
              ))}
            </select>
          </label>
          <label>
            Trạng thái
            <select name="status" defaultValue={filters.status ?? ""}>
              <option value="">Tất cả chương trình</option>
              <option value="open">Đang tiếp nhận</option>
              <option value="closed">Đã kết thúc</option>
            </select>
          </label>
          <button className="giving-button" type="submit">
            Lọc chương trình
          </button>
          {(filters.category || filters.unit || filters.status) && (
            <Link
              className="giving-clear-filters"
              href={
                unitSession.account
                  ? "/giving?view=explore#programs"
                  : "/giving#programs"
              }
            >
              Xóa bộ lọc
            </Link>
          )}
        </form>
        {visible.length ? (
          <div className="giving-grid">
            {visible.map((c) => (
              <article className="giving-card" key={c.id}>
                <div
                  className={`giving-category giving-category-${c.content.category}`}
                >
                  <span>
                    <GivingCategoryIcon category={c.content.category} />
                    {givingCategories[c.content.category]}
                  </span>
                  <b>{givingOpen(c) ? "Đang tiếp nhận" : "Đã kết thúc"}</b>
                </div>
                <div className="giving-card-body">
                  <p className="giving-eyebrow">{c.unit_name}</p>
                  <h3>
                    <Link href={`/giving/${c.id}`}>{c.content.title}</Link>
                  </h3>
                  <p>{c.content.summary}</p>
                  <div className="giving-progress">
                    <strong>{givingMoney(c.received_total)}</strong>
                    <span>đã tiếp nhận</span>
                    {c.content.target > 0 && (
                      <>
                        <progress
                          max={c.content.target}
                          value={Number(c.received_total)}
                          aria-label="Tiến độ tài trợ"
                        />
                        <small>Mục tiêu {givingMoney(c.content.target)}</small>
                      </>
                    )}
                  </div>
                  <footer>
                    <span>Đến {givingDate(c.content.deadline)}</span>
                    <Link href={`/giving/${c.id}`}>
                      Xem chương trình <span aria-hidden="true">→</span>
                    </Link>
                  </footer>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="giving-empty">
            <span className="giving-explore-empty-icon">
              <GivingCategoryIcon category="community" />
            </span>
            <h3>Chưa có chương trình phù hợp</h3>
            <p>
              Các chương trình được công khai sau khi Admin kiểm duyệt nội dung
              và hồ sơ.
            </p>
            {(filters.category || filters.unit || filters.status) && (
              <Link
                className="giving-button giving-secondary"
                href={
                  unitSession.account
                    ? "/giving?view=explore#programs"
                    : "/giving#programs"
                }
              >
                Xem tất cả chương trình
              </Link>
            )}
          </div>
        )}
      </section>
      <section
        className="giving-unit-invitation"
        aria-labelledby="giving-unit-invitation-title"
      >
        <div>
          <p className="giving-eyebrow">DÀNH CHO ĐƠN VỊ KHOA / TRƯỜNG</p>
          <h2 id="giving-unit-invitation-title">
            Giới thiệu chương trình, kết nối đối tác.
          </h2>
          <p>
            Đăng tải thông tin chương trình và nhu cầu tài trợ; quản lý đăng ký,
            theo dõi tiếp nhận trên cùng một hệ thống.
          </p>
        </div>
        <Link
          className="giving-button giving-secondary"
          href={unitSession.account ? "/giving/manage" : "/unit/login"}
        >
          {unitSession.account ? "Quản lý chương trình" : "Đăng nhập đơn vị"}
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}

function GivingCategoryIcon({ category }: { category: string }) {
  const paths: Record<string, string> = {
    scholarship: "m2 9 10-5 10 5-10 5L2 9Zm4 2v6c4 3 8 3 12 0v-6M22 9v7",
    events: "M5 5h14v16H5zM8 2v6M16 2v6M5 10h14M9 14h2M14 14h2M9 17h2",
    facilities:
      "M3 21h18M5 21V7l7-4 7 4v14M9 10h1M14 10h1M9 14h1M14 14h1M10 21v-4h4v4",
    research: "M9 3h6M10 3v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8",
    community: "M12 20S3 15 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 11-9 11Z",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[category] ?? paths.community} />
    </svg>
  );
}
