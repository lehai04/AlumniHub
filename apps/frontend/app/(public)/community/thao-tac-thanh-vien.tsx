/**
 * VAI TRÒ: Thao tác liên quan đến một thành viên cộng đồng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import type { CommunityPerson } from "../../../lib/cong-dong";
import { FeedIcon } from "./bieu-tuong-bang-tin";
import { CommunityAction } from "./thao-tac-tuong-tac";

export function MemberActions({
  person,
  accountId,
}: {
  person: CommunityPerson;
  accountId: string;
}) {
  if (person.id === accountId)
    return (
      <Link className="button button-outline" href="/career?tab=profile">
        <FeedIcon name="briefcase" />
        Chỉnh sửa hồ sơ nghề nghiệp
      </Link>
    );
  const connection = person.connection;
  return (
    <div className="member-actions">
      {connection?.status === "accepted" ? (
        <Link
          className="button button-outline member-connected"
          href="/community?tab=connections"
        >
          <FeedIcon name="check" />
          Đã kết nối
        </Link>
      ) : connection?.status === "pending" ? (
        connection.requester_id === accountId ? (
          <CommunityAction
            endpoint={`/api/community/connections/${connection.id}`}
            method="PATCH"
            body={{ action: "cancel" }}
          >
            Rút lời mời
          </CommunityAction>
        ) : (
          <Link
            className="button button-primary"
            href="/community?tab=connections"
          >
            Phản hồi lời mời
          </Link>
        )
      ) : (
        <CommunityAction
          endpoint="/api/community/connections"
          body={{ target_id: person.id }}
        >
          <FeedIcon name="add-person" />
          Kết nối
        </CommunityAction>
      )}
      <CommunityAction
        endpoint={`/api/community/follows/${person.id}`}
        method={person.followed ? "DELETE" : "POST"}
      >
        {person.followed ? "Bỏ theo dõi" : "Theo dõi"}
      </CommunityAction>
      {connection?.status === "pending" &&
        connection.requester_id === accountId && (
          <span className="member-pending">Đã gửi lời mời kết nối</span>
        )}
    </div>
  );
}
