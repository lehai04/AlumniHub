import { redirect } from "next/navigation";
import { readStaffSession } from "../../lib/ket-noi-may-chu";
import { readDashboard } from "./du-lieu-tong-quan";
import { Dashboard } from "./tong-quan-so-lieu";

export default async function AdminPage() {
  const { account } = await readStaffSession();
  if (!account) redirect("/admin/login");
  const reviewer = account.role === "reviewer";
  return <Dashboard data={await readDashboard(reviewer)} reviewer={reviewer} />;
}

export const metadata = { title: "Tổng quan" };
