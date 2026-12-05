import Link from "next/link";
import type { ServiceContent } from "../../../lib/dich-vu";
import {
  eventDate,
  readBackend,
  readStaffSession,
} from "../../../lib/ket-noi-may-chu";
import { CmsDataTable, CmsStatus } from "../bang-quan-tri";
import { CmsActionPanel } from "../khung-thao-tac";
import { Mailbox, ServiceEditor } from "./bien-tap-dich-vu";

const statuses = {
  draft: "Bản nháp",
  submitted: "Chờ duyệt",
  published: "Đã công bố",
  withdrawn: "Đã gỡ",
};
export default async function ManageServicesPage() {
  const session = await readStaffSession();
  const role = session.account?.role;
  if (role !== "admin" && role !== "reviewer")
    return <Link href="/admin/login">Đăng nhập quản trị</Link>;
  const response = await readBackend("/api/admin/services", true);
  if (!response.ok) throw new Error("Cannot load managed content");
  const entries: ServiceContent[] = await response.json();
  return (
    <section className="cms-manage">
      <header>
        <div>
          <h1>Ưu đãi & Thư viện</h1>
          <p>Biên tập, gửi duyệt và quản lý thời gian hiệu lực</p>
        </div>
        {role === "admin" && (
          <Link href="/admin/services/new">+ Thêm nội dung</Link>
        )}
      </header>
      <CmsDataTable
        label="Ưu đãi và Thư viện"
        columns={["Nội dung", "Nhóm", "Trạng thái", "Bắt đầu hiệu lực"]}
        statuses={statuses}
        rows={entries.map((entry) => ({
          id: entry.id,
          title: entry.title,
          subtitle: `Phiên bản ${entry.revision}`,
          search: entry.body,
          status: entry.status,
          cells: [
            entry.category === "benefits" ? "Ưu đãi Alumni" : "Thư viện",
            <CmsStatus
              key="status"
              tone={
                entry.status === "published"
                  ? "success"
                  : entry.status === "submitted"
                    ? "warning"
                    : "neutral"
              }
            >
              {statuses[entry.status]}
            </CmsStatus>,
            eventDate(entry.starts_at),
          ],
          detail: (
            <ServiceEditor
              key={`${entry.id}:${entry.revision}`}
              entry={entry}
              staffRole={role}
            />
          ),
        }))}
      />
      {role === "admin" && session.passwordResetEnabled && (
        <CmsActionPanel
          title="Hộp thư thử nghiệm local"
          triggerLabel="Hộp thư thử nghiệm local"
        >
          <Mailbox />
        </CmsActionPanel>
      )}
    </section>
  );
}

export const metadata = { title: "Ưu đãi và Thư viện" };
