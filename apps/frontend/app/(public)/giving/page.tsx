import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "Đồng hành & Tài trợ",
  description:
    "Cùng cựu sinh viên Văn Lang đóng góp cho học bổng, hoạt động và những giá trị bền vững.",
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
    <>
      <header className="giving-hero">
        <div>
          <p className="giving-eyebrow">VĂN LANG ALUMNI · GIVING</p>
          <h1>
            Đồng hành hôm nay.
            <br />
            Tiếp nối những ước mơ.
          </h1>
          <p>
            Mỗi đóng góp mở thêm một cơ hội học tập, một hoạt động ý nghĩa và
            một kết nối bền lâu với Văn Lang.
          </p>
          <div className="giving-actions">
            <a className="giving-button" href="#programs">
              Khám phá chương trình ↓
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
          <span>CÙNG VĂN LANG</span>
          <strong>
            Trao cơ hội.
            <br />
            Gắn kết dài lâu.
          </strong>
          <p>Học bổng · Hoạt động · Nghiên cứu · Cộng đồng</p>
          <Link href="/unit/login">Dành cho đơn vị Khoa/Trường ↗</Link>
        </aside>
      </header>
      <section className="giving-steps" aria-label="Cách thức tài trợ">
        <p>
          <b>01</b>
          <strong>Chọn chương trình</strong>
          <span>Tìm hiểu mục đích và hồ sơ kêu gọi.</span>
        </p>
        <p>
          <b>02</b>
          <strong>Đăng ký đồng hành</strong>
          <span>Chọn tài trợ bằng tiền hoặc hiện vật.</span>
        </p>
        <p>
          <b>03</b>
          <strong>Được ghi nhận</strong>
          <span>Nhận 50 điểm sau khi xác nhận tiếp nhận.</span>
        </p>
      </section>
      <section id="programs">
        <div className="giving-section-title">
          <div>
            <p className="giving-eyebrow">NHỮNG ĐIỀU TA CÙNG LÀM</p>
            <h2>Chương trình kêu gọi tài trợ</h2>
          </div>
          <span>{visible.length} chương trình</span>
        </div>
        <form className="giving-filters" method="get">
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
        </form>
        {visible.length ? (
          <div className="giving-grid">
            {visible.map((c) => (
              <article className="giving-card" key={c.id}>
                <div
                  className={`giving-category giving-category-${c.content.category}`}
                >
                  <span>{givingCategories[c.content.category]}</span>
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
                    <Link href={`/giving/${c.id}`}>Xem chương trình ↗</Link>
                  </footer>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="giving-empty">
            <h3>Chưa có chương trình phù hợp</h3>
            <p>
              Các chương trình được công khai sau khi Admin kiểm duyệt nội dung
              và hồ sơ.
            </p>
            <Link href="/giving">Xem tất cả chương trình</Link>
          </div>
        )}
      </section>
    </>
  );
}
