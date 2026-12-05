/**
 * VAI TRÒ: Nạp dữ liệu minh họa tin tức và sự kiện.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
import { readConfig } from "../src/cau-hinh.ts";
import { createPool } from "../src/co-so-du-lieu.ts";
import { createLogger } from "../src/ghi-nhat-ky.ts";
import { seedDemoContent } from "./noi-dung-minh-hoa.ts";

// Chỉ thêm nội dung mẫu ở dev; chạy lại không nhân bản hay ghi đè nội dung đã sửa.
async function seed() {
  if (process.env.APP_ENV !== "dev")
    throw new Error("Seed is available only in dev");
  const config = readConfig(process.env);
  const pool = createPool(config.databaseUrl);
  try {
    await pool.query(
      "INSERT INTO public.events (slug, title, starts_at, capacity, location, published_at) VALUES ($1,$2,$3,$4,$5,now()) ON CONFLICT (slug) DO NOTHING",
      [
        "demo-alumni-meetup",
        "Alumni Meetup",
        "2030-01-15T03:00:00Z",
        50,
        "Văn Lang",
      ],
    );
    await pool.query(
      `INSERT INTO public.news_articles (slug, title, summary, body, cover, published_at)
       VALUES ($1, $2, $3, $4, $5, now()) ON CONFLICT (slug) DO NOTHING`,
      [
        "tin-mau-alumni",
        "Làm quen với mục Tin tức Alumni",
        "Cập nhật tin tức và hoạt động của cộng đồng cựu sinh viên Văn Lang.",
        "Theo dõi những câu chuyện nghề nghiệp, hoạt động kết nối và thông tin mới dành cho cộng đồng cựu sinh viên Văn Lang.",
        "community",
      ],
    );
    const added = await seedDemoContent(pool);
    createLogger(config.logLevel)("info", "seed_complete", added);
  } finally {
    await pool.end();
  }
}

seed().catch(() => {
  createLogger("error")("error", "seed_failed");
  process.exitCode = 1;
});
