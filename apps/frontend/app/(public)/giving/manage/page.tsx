import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type {
  GivingCampaign,
  GivingUnit,
} from "../../../../lib/dong-hanh-tai-tro";
import { readBackend, readUnitSession } from "../../../../lib/ket-noi-may-chu";
import { GivingManagement } from "../../../components/quan-ly-tai-tro";

export const metadata: Metadata = {
  title: "Đồng hành & Tài trợ của đơn vị",
  robots: { index: false, follow: false },
};
export default async function UnitGivingPage() {
  const { account } = await readUnitSession();
  if (!account) redirect("/unit/login");
  const [campaignResponse, unitResponse] = await Promise.all([
    readBackend("/api/unit/giving", true),
    readBackend("/api/unit/giving/units", true),
  ]);
  if (campaignResponse.status === 401 || unitResponse.status === 401)
    redirect("/unit/login?reason=session-expired");
  if (!campaignResponse.ok || !unitResponse.ok)
    throw new Error("Không tải được chương trình của đơn vị.");
  const [campaigns, units]: [GivingCampaign[], GivingUnit[]] =
    await Promise.all([campaignResponse.json(), unitResponse.json()]);
  return (
    <GivingManagement
      campaigns={campaigns}
      units={units}
      admin={false}
      accountId={account.id}
      apiBase="/api/unit/giving"
    />
  );
}
