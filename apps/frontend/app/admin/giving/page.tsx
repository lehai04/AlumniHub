import type { Metadata } from "next";
import Link from "next/link";
import type {
  GivingCampaign,
  GivingUnit,
} from "../../../lib/dong-hanh-tai-tro";
import { readBackend, readStaffSession } from "../../../lib/ket-noi-may-chu";
import { GivingManagement } from "../../components/quan-ly-tai-tro";
import "../../giving.css";
export const metadata: Metadata = { title: "Quản lý Đồng hành & Tài trợ" };
export default async function GivingAdminPage() {
  const { account } = await readStaffSession();
  if (!account)
    return (
      <>
        <h1>Quản lý Đồng hành & Tài trợ</h1>
        <Link href="/admin/login">Đăng nhập tài khoản đơn vị / quản trị</Link>
      </>
    );
  const [campaignResponse, unitResponse] = await Promise.all([
    readBackend("/api/admin/giving", true),
    readBackend("/api/admin/giving/units", true),
  ]);
  if (campaignResponse.status === 403 || unitResponse.status === 403)
    return (
      <>
        <h1>Đồng hành & Tài trợ</h1>
        <p>
          Tài khoản chưa được cấp quyền đại diện đơn vị. Vui lòng liên hệ Admin.
        </p>
        <p>
          Mã tài khoản: <strong>{account.id}</strong>
        </p>
      </>
    );
  if (!campaignResponse.ok || !unitResponse.ok)
    throw new Error("Không tải được dữ liệu quản lý tài trợ.");
  const [campaigns, units]: [GivingCampaign[], GivingUnit[]] =
    await Promise.all([campaignResponse.json(), unitResponse.json()]);
  return (
    <GivingManagement
      campaigns={campaigns}
      units={units}
      admin={account.role === "admin"}
      accountId={account.id}
    />
  );
}
