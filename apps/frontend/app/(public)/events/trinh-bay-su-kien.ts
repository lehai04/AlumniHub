/**
 * VAI TRÒ: Chuẩn bị dữ liệu sự kiện cho giao diện.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import type { Event } from "../../../lib/ket-noi-may-chu";
import { itemImagePath } from "../../../lib/noi-dung-chi-tiet";

export const normalizeEventText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

// Phân nhóm theo tên vì dữ liệu cũ chưa có trường loại sự kiện.
export function eventCategory(title: string) {
  const text = normalizeEventText(title);
  if (/\b(hoi nghi|hoi thao|conference|seminar)\b/.test(text))
    return "Hội nghị";
  if (/the thao|sports|chay|bong da/.test(text)) return "Thể thao";
  if (/workshop|ky nang|nghe nghiep|mentor/.test(text)) return "Workshop";
  if (/networking|ket noi|giao luu/.test(text)) return "Networking";
  return "Cộng đồng";
}
export function eventImage(event: Event) {
  if (event.uploaded_cover)
    return itemImagePath("events", event.slug, event.content_revision);
  const category = eventCategory(event.title);
  return `/images/su-kien/${category === "Thể thao" ? "banner-hoi-thao.jpg" : category === "Workshop" || category === "Hội nghị" ? "anh-hoi-nghi-workshop.jpg" : "anh-ket-noi-cong-dong.jpg"}`;
}
export const eventDay = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});
export const eventTime = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
