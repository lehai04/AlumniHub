/**
 * VAI TRÒ: Kết nối PostgreSQL và kiểm tra khả năng phục vụ.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { Pool } from "pg";

// Dùng lại kết nối PostgreSQL cho nhiều yêu cầu và giới hạn thời gian chờ khi kiểm tra.
export function createPool(connectionString: string) {
  return new Pool({
    connectionString,
    // Kết nối cloud lần đầu có thêm DNS, TLS và pooler; không dùng ngưỡng local.
    connectionTimeoutMillis: process.env.APP_ENV === "dev" ? 2000 : 10000,
    query_timeout: 3000,
    max: 5,
  });
}

// Chỉ báo sẵn sàng khi database đã có các cột mà phiên bản hiện tại cần đọc.
export async function checkReadiness(pool: Pool) {
  const result = await pool.query(
    "SELECT 1 FROM public.schema_migrations WHERE name = $1",
    ["029_giving.sql"],
  );
  return result.rowCount === 1;
}
