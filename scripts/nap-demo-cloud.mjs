// Nạp nội dung demo mới trước khi mời người thử; không tạo tài khoản mật khẩu chung.
import assert from "node:assert/strict";
import { seedDemoContent } from "../apps/backend/scripts/noi-dung-minh-hoa.ts";
import { readConfig } from "../apps/backend/src/cau-hinh.ts";
import { createPool } from "../apps/backend/src/co-so-du-lieu.ts";

let pool;
try {
  const config = readConfig(process.env);
  assert.equal(config.appEnv, "staging");
  pool = createPool(config.databaseUrl);
  const { rows } = await pool.query(
    "SELECT count(*)::int AS count FROM public.alumni_accounts",
  );
  assert.equal(
    rows[0].count,
    0,
    "Chỉ nạp demo trước khi có tài khoản người dùng",
  );
  const added = await seedDemoContent(pool);
  console.log(
    `Đã thêm ${added.news} tin và ${added.events} sự kiện demo. Không tạo tài khoản dùng chung.`,
  );
} catch {
  console.error(
    "Không nạp demo: cần database staging mới, TLS hợp lệ và đã migration/cấp quyền. Không in thông tin kết nối.",
  );
  process.exitCode = 1;
} finally {
  await pool?.end();
}
