import Link from "next/link";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { MemberIdentity } from "./nhan-dien-thanh-vien";
import { CommunityAction } from "./thao-tac-tuong-tac";
import "./mang-luoi-ket-noi.css";

export function NetworkHeading({ tab }: { tab: "people" | "connections" }) {
  return (
    <>
      <header className="connections-heading">
        <span>
          <FeedIcon name="network" /> VĂN LANG ALUMNI
        </span>
        <h1>Mạng lưới kết nối</h1>
        <p>
          Gặp lại bạn học, mở rộng kết nối và đồng hành trên hành trình mới.
        </p>
      </header>
      <nav className="connections-navigation" aria-label="Mạng lưới kết nối">
        <Link
          href="/community?tab=people"
          aria-current={tab === "people" ? "page" : undefined}
        >
          <FeedIcon name="people" /> Khám phá Alumni
        </Link>
        <Link
          href="/community?tab=connections"
          aria-current={tab === "connections" ? "page" : undefined}
        >
          <FeedIcon name="add-person" /> Lời mời và kết nối
        </Link>
      </nav>
    </>
  );
}

export type ConnectionRow = {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: string;
  full_name: string;
  person_id: string;
};

export function ConnectionsDirectory({
  rows,
  account,
  page,
}: {
  rows: ConnectionRow[];
  account: string;
  page: number;
}) {
  const incoming = rows.filter(
    (row) => row.status === "pending" && row.requester_id !== account,
  );
  const outgoing = rows.filter(
    (row) => row.status === "pending" && row.requester_id === account,
  );
  const accepted = rows.filter((row) => row.status === "accepted");
  function action(row: ConnectionRow, value: string, label: string) {
    return (
      <CommunityAction
        endpoint={`/api/community/connections/${row.id}`}
        method="PATCH"
        body={{ action: value }}
        confirm={
          value === "disconnect"
            ? "Hủy kết nối và bỏ theo dõi ở cả hai phía?"
            : undefined
        }
      >
        {label}
      </CommunityAction>
    );
  }
  function group(
    title: string,
    description: string,
    items: ConnectionRow[],
    kind: "incoming" | "outgoing" | "accepted",
    empty: string,
  ) {
    return (
      <section className={`connections-group connections-group-${kind}`}>
        <header>
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <span>{items.length} trên trang</span>
        </header>
        {items.length ? (
          <div className="connections-card-grid">
            {items.map((row) => (
              <article className="connections-person" key={row.id}>
                <Link
                  className="connections-person-identity"
                  href={`/community/profiles/${row.person_id}`}
                >
                  <MemberIdentity name={row.full_name} />
                  <span>
                    <strong>{row.full_name}</strong>
                    <small>
                      {kind === "incoming"
                        ? "Muốn kết nối với bạn"
                        : kind === "outgoing"
                          ? "Đang chờ phản hồi"
                          : "Đã kết nối trong mạng lưới Alumni"}
                    </small>
                  </span>
                </Link>
                <div className="connections-person-actions">
                  {kind === "incoming" ? (
                    <>
                      {action(row, "accept", "Chấp nhận")}
                      {action(row, "reject", "Bỏ qua")}
                    </>
                  ) : kind === "outgoing" ? (
                    <>
                      <span className="connections-waiting">
                        <FeedIcon name="check" /> Đã gửi lời mời
                      </span>
                      {action(row, "cancel", "Rút lời mời")}
                    </>
                  ) : (
                    <>
                      <Link
                        className="button button-outline"
                        href={`/community/profiles/${row.person_id}`}
                      >
                        Xem hồ sơ <FeedIcon name="arrow" />
                      </Link>
                      <details>
                        <summary>Tùy chọn</summary>
                        {action(row, "disconnect", "Hủy kết nối")}
                      </details>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="connections-group-empty">{empty}</p>
        )}
      </section>
    );
  }
  return (
    <div className="connections-main">
      <NetworkHeading tab="connections" />
      {group(
        "Lời mời đã nhận",
        "Những lời chào đang chờ bạn hồi đáp.",
        incoming,
        "incoming",
        "Chưa có lời mời mới trên trang này.",
      )}
      {group(
        "Kết nối của bạn",
        "Giữ liên lạc với những người bạn trong cộng đồng.",
        accepted,
        "accepted",
        "Chưa có kết nối trên trang này. Khám phá Alumni để bắt đầu một cuộc trò chuyện.",
      )}
      {group(
        "Lời mời đã gửi",
        "Theo dõi những kết nối bạn đã chủ động bắt đầu.",
        outgoing,
        "outgoing",
        "Bạn chưa có lời mời đang chờ phản hồi trên trang này.",
      )}
      <aside className="connections-discover-note">
        <span>
          <FeedIcon name="people" />
        </span>
        <div>
          <h2>Thêm một kết nối, thêm một cơ hội</h2>
          <p>
            Tìm bạn cùng khoa, cùng khóa hoặc người đồng hành trong công việc.
          </p>
        </div>
        <Link href="/community?tab=people">
          Khám phá Alumni <FeedIcon name="arrow" />
        </Link>
      </aside>
      <NetworkPagination
        page={page}
        hasMore={rows.length === 20}
        href={(value) => `/community?tab=connections&page=${value}`}
      />
    </div>
  );
}

export function NetworkPagination({
  page,
  hasMore,
  href,
}: {
  page: number;
  hasMore: boolean;
  href: (page: number) => string;
}) {
  return (
    <nav className="connections-pagination" aria-label="Phân trang mạng lưới">
      {page > 1 ? <Link href={href(page - 1)}>← Trang trước</Link> : <span />}
      <span>Trang {page}</span>
      {hasMore ? <Link href={href(page + 1)}>Trang sau →</Link> : <span />}
    </nav>
  );
}
