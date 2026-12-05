import Link from "next/link";
import { redirect } from "next/navigation";
import { readStaffSession } from "../../../../lib/ket-noi-may-chu";
import { EventForm } from "../bieu-mau-su-kien";
export default async function CreateEvent() {
  const { account } = await readStaffSession();
  if (account?.role !== "admin") redirect("/admin/login");
  return (
    <section className="cms-manage">
      <Link href="/admin/events">← Danh sách sự kiện</Link>
      <header>
        <div>
          <h1>Tạo sự kiện</h1>
          <p>Thiết lập thông tin, thời gian và sức chứa</p>
        </div>
      </header>
      <EventForm />
    </section>
  );
}
