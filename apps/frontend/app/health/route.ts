/**
 * VAI TRÒ: Điểm tiếp nhận yêu cầu HTTP trong khu vực health.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { backendRequest } from "../../lib/ket-noi-may-chu";

export async function GET() {
  try {
    const response = await backendRequest("/health");
    if (response.ok) return Response.json(await response.json());
  } catch {
    // Chỉ báo trạng thái backend, không trả chi tiết lỗi kết nối cho trình duyệt.
  }
  return Response.json({ status: "unavailable" }, { status: 503 });
}
