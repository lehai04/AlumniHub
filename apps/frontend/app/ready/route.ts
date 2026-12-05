/**
 * VAI TRÒ: Điểm tiếp nhận yêu cầu HTTP trong khu vực ready.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { backendRequest } from "../../lib/ket-noi-may-chu";

export async function GET() {
  const ready = await backendRequest("/ready").then(
    (response) => response.ok,
    () => false,
  );
  return Response.json(
    { status: ready ? "ready" : "unavailable" },
    { status: ready ? 200 : 503 },
  );
}
