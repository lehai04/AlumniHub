import { DetailSection } from "../chi-tiet-ban-ghi";
import { CmsActionPanel } from "../khung-thao-tac";
/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/career.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */

import { redirect } from "next/navigation";
import { careerListing } from "../../../lib/du-lieu-xem-thu-viec-lam";
import { readBackend, readStaffSession } from "../../../lib/ket-noi-may-chu";
import type { Job } from "../../../lib/viec-lam";
import { JobDetailView } from "../../(public)/career/hien-thi-tin-tuyen-dung";
import { CareerActionForm } from "../../(public)/career/thao-tac-viec-lam";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import "../../(public)/career/nen-tang-nghe-nghiep.css";
import { auditAction, auditEntity, catalogKinds } from "../ngon-ngu-quan-tri";

type Overview = {
  jobs: Job[];
  reports: {
    id: string;
    title: string;
    reason: string;
    description: string;
    evidence: string;
    status: string;
    result: string;
  }[];
  audit: {
    id: number;
    actor_id: string;
    actor_name?: string | null;
    entity_title?: string | null;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
  }[];
  statistics: Record<string, number>;
  catalogs: { id: string; kind: string; name: string; active: boolean }[];
};
const jobStatus: Record<string, string> = {
  pending: "Chờ duyệt",
  published: "Đã công bố",
  needs_changes: "Cần chỉnh sửa",
  rejected: "Từ chối",
  hidden: "Tạm ẩn",
  suspended: "Đình chỉ",
};
const reportStatus: Record<string, string> = {
  pending: "Chờ xử lý",
  investigating: "Đang kiểm tra",
  resolved: "Đã xử lý",
  dismissed: "Không có căn cứ",
};
export default async function AdminCareer() {
  const session = await readStaffSession();
  if (session.account?.role !== "admin") redirect("/admin/login");
  const response = await readBackend("/api/admin/career", true);
  if (!response.ok) throw new Error("Career administration unavailable");
  const data: Overview = await response.json();
  return (
    <section className="cms-manage">
      <header>
        <div>
          <h1>Quản trị nghề nghiệp</h1>
          <p>Kiểm duyệt tin do cựu sinh viên đăng và xử lý báo cáo.</p>
        </div>
      </header>
      <div className="career-platform-statistics">
        {(
          [
            ["jobs", "Tổng tin"],
            ["pending_jobs", "Tin chờ duyệt"],
            ["applications", "Hồ sơ ứng tuyển"],
            ["pending_emails", "Email chờ kết nối dịch vụ gửi"],
          ] as const
        ).map(([key, label]) => (
          <p key={key}>
            <strong>{data.statistics[key]}</strong>
            {label}
          </p>
        ))}
      </div>
      <nav className="career-platform-actions">
        <a href="#career-admin-jobs">Tin tuyển dụng</a>
        <a href="#career-admin-reports">Báo cáo</a>
        <a href="#career-admin-catalogs">Danh mục</a>
        <a href="#career-admin-audit">Nhật ký</a>
      </nav>
      <section className="cms-manage" id="career-admin-jobs">
        <h2>Kiểm duyệt tin tuyển dụng</h2>
        <CmsDataTable
          label="Tin tuyển dụng"
          columns={["Tin tuyển dụng", "Trạng thái"]}
          statuses={jobStatus}
          rows={data.jobs.map((job) => ({
            id: String(job.id),
            title: job.title,
            subtitle: job.company,
            search: job.company,
            status: job.moderation_status,
            cells: [
              <CmsStatus
                key="status"
                tone={
                  job.moderation_status === "pending"
                    ? "warning"
                    : job.moderation_status === "published"
                      ? "success"
                      : "neutral"
                }
              >
                {jobStatus[job.moderation_status ?? ""] ?? "Chưa xác định"}
              </CmsStatus>,
            ],
            detail: (
              <>
                <DetailSection title="Nội dung tuyển dụng">
                  <JobDetailView
                    job={careerListing({ ...job, ...job.pending_content })}
                    compact
                    actions={<p>Kiểm tra nội dung trước khi công khai.</p>}
                  />
                </DetailSection>
                <DetailSection title="Quyết định kiểm duyệt" action>
                  <CareerActionForm
                    endpoint={`/api/admin/career/jobs/${job.id}`}
                    method="PATCH"
                    label="Lưu kết quả kiểm duyệt"
                  >
                    <input
                      type="hidden"
                      name="updated_at"
                      value={job.updated_at ?? ""}
                    />
                    <label>
                      Kết quả
                      <select name="status">
                        <option value="published">
                          Phê duyệt và công khai
                        </option>
                        <option value="needs_changes">Yêu cầu chỉnh sửa</option>
                        <option value="rejected">Từ chối</option>
                        <option value="hidden">Tạm ẩn</option>
                        <option value="suspended">Đình chỉ</option>
                      </select>
                    </label>
                    <label>
                      Lý do/ý kiến
                      <textarea
                        name="note"
                        required
                        maxLength={1500}
                        defaultValue={job.review_note}
                      />
                    </label>
                  </CareerActionForm>
                </DetailSection>
              </>
            ),
          }))}
        />
      </section>
      <section className="cms-manage" id="career-admin-reports">
        <h2>Báo cáo vi phạm</h2>
        <p>Danh tính người báo cáo chỉ được hiển thị trong khu vực quản trị.</p>
        <CmsDataTable
          label="Báo cáo tuyển dụng"
          columns={["Báo cáo", "Lý do", "Trạng thái"]}
          statuses={reportStatus}
          rows={data.reports.map((report) => ({
            id: String(report.id),
            title: report.title,
            subtitle: report.reason,
            status: report.status,
            cells: [
              report.reason,
              <CmsStatus
                key="status"
                tone={report.status === "pending" ? "warning" : "neutral"}
              >
                {reportStatus[report.status] ?? "Chưa xác định"}
              </CmsStatus>,
            ],
            detail: (
              <>
                <p>{report.description}</p>
                {report.evidence && (
                  <a href={report.evidence} target="_blank" rel="noreferrer">
                    Bằng chứng
                  </a>
                )}
                <DetailSection title="Xử lý báo cáo" action>
                  <CareerActionForm
                    endpoint={`/api/admin/career/reports/${report.id}`}
                    method="PATCH"
                    label="Cập nhật xử lý"
                  >
                    <label>
                      Trạng thái
                      <select name="status">
                        <option value="investigating">Đang kiểm tra</option>
                        <option value="resolved">Đã xử lý</option>
                        <option value="dismissed">Không có căn cứ</option>
                      </select>
                    </label>
                    <label>
                      Kết quả
                      <textarea
                        name="result"
                        required
                        maxLength={1500}
                        defaultValue={report.result}
                      />
                    </label>
                  </CareerActionForm>
                </DetailSection>
              </>
            ),
          }))}
        />
      </section>
      <section className="cms-manage" id="career-admin-catalogs">
        <h2>Danh mục nghề nghiệp và địa điểm</h2>
        <CmsActionPanel
          title="Thêm danh mục nghề nghiệp"
          triggerLabel="+ Thêm danh mục"
        >
          <DetailSection title="Thông tin danh mục">
            <CareerActionForm
              endpoint="/api/admin/career/catalogs"
              label="Thêm danh mục"
            >
              <label>
                Loại
                <select name="kind">
                  <option value="category">Ngành nghề</option>
                  <option value="location">Tỉnh/thành phố, phường/xã</option>
                  <option value="education">Học vấn</option>
                  <option value="industry">Lĩnh vực doanh nghiệp</option>
                </select>
              </label>
              <label>
                Tên
                <input name="name" required maxLength={160} />
              </label>
              <label>
                Danh mục cha
                <select name="parent_id">
                  <option value="">Không có</option>
                  {data.catalogs.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </CareerActionForm>
          </DetailSection>
        </CmsActionPanel>
        <CmsDataTable
          label="Danh mục nghề nghiệp"
          columns={["Tên danh mục", "Loại", "Trạng thái"]}
          statuses={{ active: "Đang dùng", inactive: "Đã tắt" }}
          rows={data.catalogs.map((item) => ({
            id: item.id,
            title: item.name,
            status: item.active ? "active" : "inactive",
            cells: [
              catalogKinds[item.kind] ?? "Danh mục khác",
              <CmsStatus
                key="status"
                tone={item.active ? "success" : "neutral"}
              >
                {item.active ? "Đang dùng" : "Đã tắt"}
              </CmsStatus>,
            ],
            detail: (
              <DetailSection title="Thông tin danh mục">
                <CareerActionForm
                  endpoint="/api/admin/career/catalogs"
                  booleans={["active"]}
                >
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="kind" value={item.kind} />
                  <label>
                    Tên
                    <input
                      name="name"
                      defaultValue={item.name}
                      required
                      maxLength={160}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={item.active}
                    />
                    Cho phép sử dụng
                  </label>
                </CareerActionForm>
              </DetailSection>
            ),
          }))}
        />
      </section>
      <section className="cms-manage" id="career-admin-audit">
        <h2>Nhật ký hoạt động gần đây</h2>
        <CmsDataTable
          label="Nhật ký hoạt động"
          partial
          columns={["Thao tác", "Thời điểm", "Người thực hiện", "Đối tượng"]}
          rows={data.audit.map((item) => ({
            id: String(item.id),
            title: auditAction(item.action),
            search: `${item.actor_name ?? ""} ${auditEntity(item.entity_type)} ${item.entity_title ?? ""}`,
            cells: [
              new Date(item.created_at).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              }),
              item.actor_name ??
                (item.actor_id === session.account?.id
                  ? "Bạn (quản trị viên)"
                  : "Tài khoản hệ thống"),
              `${auditEntity(item.entity_type)}${item.entity_title ? `: ${item.entity_title}` : ""}`,
            ],
          }))}
        />
      </section>
    </section>
  );
}

export const metadata = { title: "Việc làm và tuyển dụng" };
