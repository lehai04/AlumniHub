/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/news-preview.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import { notFound } from "next/navigation";
import { readStaffSession } from "../../../lib/ket-noi-may-chu";
import { readNews } from "../../../lib/nguon-tin-cong-khai";
import { NewsPreviewReceiver } from "./nhan-ban-xem-truoc";
export const metadata = {
  title: "Xem trước bài tin",
  robots: { index: false, follow: false },
};
export default async function PreviewPage() {
  const { account } = await readStaffSession();
  if (account?.role !== "admin") notFound();
  return <NewsPreviewReceiver recent={await readNews()} />;
}
