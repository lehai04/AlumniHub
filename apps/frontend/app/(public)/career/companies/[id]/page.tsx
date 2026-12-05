/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/career/companies/[id].
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import { redirect } from "next/navigation";
export default function RetiredCareerPage() {
  redirect("/career?tab=recruit");
}
