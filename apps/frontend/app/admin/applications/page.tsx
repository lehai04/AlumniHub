/**
 * VAI TRÒ: Nội dung trang trong khu vực admin/applications.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { eventDate, readBackend } from "../../../lib/ket-noi-may-chu";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import { DetailFields, DetailSection } from "../chi-tiet-ban-ghi";
import { staffActor } from "../ngon-ngu-quan-tri";
import { ApproveForm } from "./bieu-mau-duyet-ho-so";

type Review = {
  id: string;
  full_name: string;
  email: string;
  faculty: string;
  cohort: string;
  phone: string;
  occupation: string;
  workplace: string;
  identifier_type: "mssv" | "cccd";
  identifier: string;
  created_at: string;
  code: string | null;
  reviewed_by: string | null;
  issued_at: string | null;
  revoked_at: string | null;
};

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const params = await searchParams;
  const code =
    (Array.isArray(params.code) ? params.code[0] : params.code) ?? "";
  const response = await readBackend(
    `/api/admin/applications${code.trim() ? `?code=${encodeURIComponent(code)}` : ""}`,
    true,
  );
  if (
    response.status === 401 ||
    response.status === 403 ||
    response.status === 404
  ) {
    return (
      <section className="page-section">
        <h1>Xét duyệt hồ sơ Alumni</h1>
        <p>Mục này yêu cầu quyền quản trị viên.</p>
        <Link href="/admin/login">Đăng nhập quản trị</Link>
      </section>
    );
  }
  if (!response.ok && response.status !== 400)
    throw new Error("Applications endpoint unavailable");
  const { applications }: { applications: Review[] } = response.ok
    ? await response.json()
    : { applications: [] };

  return (
    <section className="cms-manage">
      <header>
        <div>
          <h1>Hồ sơ & Cấp thẻ</h1>
          <p>Tra cứu, đối chiếu thông tin và cấp thẻ Alumni</p>
        </div>
      </header>
      <form action="/admin/applications" className="cms-inline-filter">
        <label htmlFor="card-code">Tra cứu chủ thẻ bằng barcode</label>
        <input
          id="card-code"
          name="code"
          defaultValue={code}
          placeholder="Quét barcode hoặc nhập mã Alumni"
          maxLength={64}
          autoComplete="off"
          aria-describedby="card-code-help"
        />
        <p id="card-code-help">
          Chọn ô mã thẻ, quét bằng máy quét barcode rồi nhấn Enter để xem hồ sơ
          đăng ký.
        </p>
        <button className="button button-primary" type="submit">
          Tra cứu thẻ
        </button>{" "}
        {code && <Link href="/admin/applications">Xem tất cả hồ sơ</Link>}
      </form>
      {response.status === 400 && (
        <p role="alert">Mã thẻ không hợp lệ. Vui lòng quét hoặc nhập lại.</p>
      )}
      <CmsDataTable
        key={code}
        label="Hồ sơ Alumni"
        columns={["Họ tên", "Khoa / Khóa", "Mã thẻ", "Trạng thái"]}
        statuses={{
          pending: "Chờ duyệt",
          approved: "Đã cấp thẻ",
          revoked: "Đã thu hồi",
        }}
        initialOpenId={code ? applications[0]?.id : undefined}
        rows={applications.map((application) => ({
          id: application.id,
          title: application.full_name,
          subtitle: application.email,
          search: application.code ?? "",
          status: application.revoked_at
            ? "revoked"
            : application.code
              ? "approved"
              : "pending",
          cells: [
            application.faculty +
              (application.cohort ? ` · ${application.cohort}` : ""),
            application.code ?? "—",
            <CmsStatus
              key="status"
              tone={
                application.revoked_at
                  ? "neutral"
                  : application.code
                    ? "success"
                    : "warning"
              }
            >
              {application.revoked_at
                ? "Đã thu hồi"
                : application.code
                  ? "Đã cấp thẻ"
                  : "Chờ duyệt"}
            </CmsStatus>,
          ],
          detail: (
            <>
              <DetailSection title="Thông tin hồ sơ">
                <DetailFields
                  fields={[
                    { label: "Họ và tên", value: application.full_name },
                    { label: "Khoa", value: application.faculty },
                    { label: "Khóa theo học", value: application.cohort },
                    {
                      label: "Ngày gửi hồ sơ",
                      value: eventDate(application.created_at),
                    },
                    {
                      label: application.identifier_type.toUpperCase(),
                      value: application.identifier,
                    },
                  ]}
                />
              </DetailSection>
              <DetailSection title="Liên hệ & Nghề nghiệp">
                <DetailFields
                  fields={[
                    { label: "Email", value: application.email },
                    { label: "Số điện thoại", value: application.phone },
                    { label: "Ngành nghề", value: application.occupation },
                    { label: "Đơn vị làm việc", value: application.workplace },
                  ]}
                />
              </DetailSection>
              <DetailSection
                title={
                  application.code ? "Thông tin cấp thẻ" : "Xét duyệt & Cấp thẻ"
                }
                action={!application.code}
              >
                {application.code && application.issued_at ? (
                  <DetailFields
                    fields={[
                      { label: "Mã Alumni", value: application.code },
                      {
                        label: "Người duyệt",
                        value: staffActor(application.reviewed_by),
                      },
                      {
                        label: "Ngày cấp",
                        value: eventDate(application.issued_at),
                      },
                      {
                        label: "Hiệu lực",
                        value: application.revoked_at
                          ? "Đã thu hồi"
                          : "Đang hiệu lực",
                      },
                    ]}
                  />
                ) : (
                  <>
                    {application.identifier_type === "cccd" && (
                      <p className="cms-detail-notice">
                        Đối chiếu CCCD ngoài hệ thống trước khi xác nhận tốt
                        nghiệp.
                      </p>
                    )}
                    <ApproveForm id={application.id} />
                  </>
                )}
              </DetailSection>
            </>
          ),
        }))}
      />
    </section>
  );
}

export const metadata = { title: "Hồ sơ và cấp thẻ Alumni" };
