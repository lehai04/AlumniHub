import { DetailFields, DetailSection } from "../chi-tiet-ban-ghi";
/**
 * VAI TRÒ: Kiểm duyệt nội dung và tương tác cộng đồng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import "../../(public)/community/cong-dong.css";
import Link from "next/link";
import type { SocialPost } from "../../../lib/cong-dong";
import {
  eventDate,
  readBackend,
  readStaffSession,
} from "../../../lib/ket-noi-may-chu";
import { PostExtrasPreview } from "../../(public)/community/noi-dung-bo-sung";
import { CommunityForm } from "../../(public)/community/thao-tac-tuong-tac";
import { PostMedia } from "../../(public)/community/the-bai-viet";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import "../../(public)/community/soan-bai-cong-dong.css";

export async function SocialAdmin({
  tab,
  page,
}: {
  tab: "posts" | "reports";
  page: number;
}) {
  const session = await readStaffSession();
  if (session.account?.role !== "admin")
    return (
      <section className="page-section">
        <h1>Quản trị cộng đồng</h1>
        <Link href="/admin/login">Đăng nhập quản trị</Link>
      </section>
    );
  const response = await readBackend(
    `/api/admin/community/${tab}?page=${page}`,
    true,
  );
  if (!response.ok) throw new Error("Community review unavailable");
  const rows = await response.json();
  return (
    <section className="cms-manage">
      <h1>Quản trị cộng đồng</h1>
      <nav className="community-tabs" aria-label="Quản trị cộng đồng">
        {(
          [
            ["posts", "Kiểm duyệt bài viết"],
            ["roles", "Gắn kết và Đại sứ"],
            ["collaborations", "Hợp tác"],
          ] as const
        ).map(([id, label]) => (
          <Link
            href={`/admin/community?tab=${id}`}
            key={id}
            aria-current={tab === id ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
        <Link href="/admin/community?tab=members">Hiệu lực thành viên</Link>
        <Link href="/admin/career">Kiểm duyệt tuyển dụng</Link>
      </nav>
      {rows.length === 0 && <p>Chưa có nội dung trong trang này.</p>}
      <CmsDataTable
        label={tab === "posts" ? "Bài viết cộng đồng" : "Báo cáo cộng đồng"}
        partial
        columns={["Nội dung", "Ngày gửi", "Trạng thái"]}
        statuses={
          tab === "posts"
            ? {
                pending: "Chờ duyệt",
                approved: "Đã duyệt",
                rejected: "Từ chối",
              }
            : {
                pending: "Chờ xử lý",
                resolved: "Đã xử lý",
                dismissed: "Không có căn cứ",
              }
        }
        rows={
          tab === "posts"
            ? (rows as SocialPost[]).map((post) => ({
                id: post.id,
                title: post.author_name,
                subtitle: post.body.slice(0, 100),
                status: post.review_status,
                search: post.body,
                cells: [
                  eventDate(post.created_at),
                  <CmsStatus
                    key="status"
                    tone={
                      post.review_status === "pending"
                        ? "warning"
                        : post.review_status === "approved"
                          ? "success"
                          : "neutral"
                    }
                  >
                    {post.review_status === "pending"
                      ? "Chờ duyệt"
                      : post.review_status === "rejected"
                        ? "Đã từ chối"
                        : "Đã duyệt"}
                  </CmsStatus>,
                ],
                detail: (
                  <>
                    <DetailSection title="Nội dung gửi duyệt">
                      <DetailFields
                        fields={[
                          {
                            label: "Phiên bản gửi duyệt",
                            value: post.revision,
                          },
                          {
                            label: "Quyền xem",
                            value:
                              post.audience === "private"
                                ? "Chỉ mình tôi"
                                : post.audience === "connections"
                                  ? "Người đã kết nối"
                                  : "Cộng đồng Alumni",
                          },
                          {
                            label: "Bản công khai",
                            value: post.published_revision
                              ? `${post.published_revision} · ${post.status === "visible" ? (post.published_at && Date.parse(post.published_at) > Date.now() ? "Chờ giờ đăng" : "Đang hiển thị") : "Đã ẩn"}`
                              : "Chưa công bố",
                          },
                          {
                            label: "Hẹn đăng",
                            value: post.scheduled_at
                              ? eventDate(post.scheduled_at)
                              : "Không hẹn giờ",
                          },
                        ]}
                      />
                      <p className="community-copy cms-detail-posttext">
                        {post.body}
                      </p>{" "}
                      {post.extras && (
                        <PostExtrasPreview extras={post.extras} />
                      )}
                      {post.links?.map((link) => (
                        <p key={link}>
                          <a href={link} target="_blank" rel="noreferrer">
                            {link}
                          </a>
                        </p>
                      ))}
                      <PostMedia ids={post.media_ids ?? []} admin />
                    </DetailSection>
                    <DetailSection
                      title="Kết quả kiểm duyệt"
                      description="Kiểm tra nội dung trước khi lưu quyết định"
                      action
                    >
                      <CommunityForm
                        endpoint={`/api/admin/community/posts/${post.id}`}
                        method="PATCH"
                        fixed={{ revision: post.revision }}
                        label="Lưu kết quả kiểm duyệt"
                      >
                        <label>
                          Thao tác
                          <select name="action">
                            {post.review_status === "pending" && (
                              <>
                                <option value="approve">Duyệt bản gửi</option>
                                <option value="reject">Từ chối bản gửi</option>
                              </>
                            )}
                            {post.published_revision &&
                              (post.status === "visible" ? (
                                <option value="hide">Ẩn bài đã công bố</option>
                              ) : (
                                <option value="show">
                                  Hiện lại bản đã duyệt
                                </option>
                              ))}
                          </select>
                        </label>
                        <label>
                          Lý do (bắt buộc khi từ chối hoặc ẩn)
                          <textarea name="note" maxLength={1500} />
                        </label>
                      </CommunityForm>
                    </DetailSection>
                  </>
                ),
              }))
            : (
                rows as {
                  id: string;
                  post_id: string | null;
                  comment_id: string | null;
                  body: string;
                  reason: string;
                  status: string;
                  note: string;
                  created_at: string;
                }[]
              ).map((report) => ({
                id: report.id,
                title: report.comment_id
                  ? "Báo cáo bình luận"
                  : "Báo cáo bài viết",
                subtitle: report.body.slice(0, 100),
                search: report.reason,
                status: report.status,
                cells: [
                  eventDate(report.created_at),
                  <CmsStatus
                    key="status"
                    tone={report.status === "pending" ? "warning" : "neutral"}
                  >
                    {report.status}
                  </CmsStatus>,
                ],
                detail: (
                  <DetailSection title="Nội dung báo cáo">
                    <h2>
                      {report.comment_id
                        ? "Báo cáo bình luận"
                        : "Báo cáo bài viết"}
                    </h2>
                    <p className="community-copy">{report.body}</p>
                    <p>Lý do báo cáo: {report.reason}</p>
                    <p>
                      {report.status} · {eventDate(report.created_at)}
                    </p>
                    {report.status === "pending" ? (
                      <CommunityForm
                        endpoint={`/api/admin/community/reports/${report.id}`}
                        method="PATCH"
                        label="Lưu xử lý"
                      >
                        <label>
                          Kết quả
                          <select name="action">
                            <option value="hide">Ẩn nội dung vi phạm</option>
                            <option value="dismiss">
                              Không có căn cứ, giữ nội dung
                            </option>
                          </select>
                        </label>
                        <label>
                          Lý do xử lý
                          <textarea name="note" maxLength={1500} required />
                        </label>
                      </CommunityForm>
                    ) : (
                      <p>Kết quả: {report.note}</p>
                    )}
                  </DetailSection>
                ),
              }))
        }
      />
      <nav className="community-pagination" aria-label="Phân trang kiểm duyệt">
        {page > 1 && (
          <Link href={`?tab=${tab}&page=${page - 1}`}>Trang trước</Link>
        )}
        <span>Trang {page}</span>
        {rows.length === 20 && (
          <Link href={`?tab=${tab}&page=${page + 1}`}>Trang sau</Link>
        )}
      </nav>
    </section>
  );
}
