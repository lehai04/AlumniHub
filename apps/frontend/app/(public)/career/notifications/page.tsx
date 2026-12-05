import { redirect } from "next/navigation";
import { readBackend, readSession } from "../../../../lib/ket-noi-may-chu";
import { privateRobots } from "../../../../lib/toi-uu-tim-kiem";
import { NotificationPage } from "../../notifications/danh-sach-thong-bao";

export const metadata = { title: "Thông báo", robots: privateRobots };
export default async function CareerNotifications() {
  const { account } = await readSession();
  if (!account) redirect("/account?next=%2Fcareer%2Fnotifications");
  const enabled = !account.id.startsWith("local:");
  const response = enabled
    ? await readBackend("/api/career/notifications?view=inbox", true)
    : null;
  return (
    <NotificationPage
      enabled={enabled}
      initial={response?.ok ? await response.json() : null}
    />
  );
}
