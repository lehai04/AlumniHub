/**
 * VAI TRÒ: Điểm bắt đầu: đọc cấu hình, mở kết nối và chạy máy chủ.
 * CÁCH ĐỌC: start() ghép các nghiệp vụ vào HTTP server; shutdown() đóng kết nối khi dừng.
 */

import { createHash } from "node:crypto";
import { join } from "node:path";
import { readConfig } from "./cau-hinh.ts";
import { checkReadiness, createPool } from "./co-so-du-lieu.ts";
import { communityStore } from "./cong-dong.ts";
import { communityHttp } from "./dinh-tuyen-cong-dong.ts";
import { givingStore } from "./dong-hanh-tai-tro.ts";
import { createLogger } from "./ghi-nhat-ky.ts";
import { applicationStore } from "./ho-so-dang-ky.ts";
import { passwordResetStore } from "./khoi-phuc-mat-khau.ts";
import { createHttpServer } from "./may-chu-http.ts";
import { serviceContentStore } from "./noi-dung-dich-vu.ts";
import { homepageStore } from "./noi-dung-trang-chu.ts";
import { eventStore } from "./su-kien.ts";
import { startPostTagWorker } from "./thong-bao-gan-the.ts";
import { newsStore } from "./tin-tuc.ts";
import { careerStore } from "./viec-lam.ts";
import { startEmailWorker } from "./xu-ly-hang-doi-email.ts";

// Điểm bắt đầu của ứng dụng. Đọc cấu hình, chuẩn bị kết nối PostgreSQL và mở cổng HTTP.
function start() {
  const config = readConfig(process.env);
  const log = createLogger(config.logLevel);
  const pool = createPool(config.databaseUrl);
  pool.on("error", () => log("error", "database_pool_error"));
  const server = createHttpServer(
    { version: config.version, commit: config.commit },
    () => checkReadiness(pool),
    log,
    eventStore(pool),
    config.localPasswords,
    config.appEnv !== "production" ? applicationStore(pool) : undefined,
    newsStore(pool),
    careerStore(pool),
    communityStore(pool),
    config.localPasswords ? passwordResetStore(pool) : undefined,
    serviceContentStore(pool),
    (page, item) => homepageStore(pool, page, item),
    {
      staffPasswords: config.staffPasswords,
      secureCookies: config.appEnv !== "dev",
      // Tách phiên giữa các stack dev/QA dùng cổng hoặc database khác nhau.
      sessionDirectory:
        config.appEnv === "dev"
          ? join(
              ".local/sessions",
              createHash("sha256")
                .update(`${config.databaseUrl}:${config.port}`)
                .digest("hex")
                .slice(0, 16),
            )
          : undefined,
    },
    communityHttp(pool),
    givingStore(pool),
  );
  const stopEmail = startEmailWorker(pool);
  const stopPostTags = startPostTagWorker(pool);
  server.once("error", () => {
    log("error", "server_listen_failed");
    process.exit(1);
  });
  server.listen(config.port, config.host, () =>
    log("info", "server_started", {
      port: config.port,
      version: config.version,
      commit: config.commit,
    }),
  );

  // Ngừng nhận yêu cầu mới trước khi đóng các kết nối cơ sở dữ liệu.
  const shutdown = () => {
    log("info", "server_stopping");
    stopEmail();
    stopPostTags();
    setTimeout(() => process.exit(1), 9000).unref();
    server.close(() => {
      void pool.end().catch(() => {
        process.exitCode = 1;
      });
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

try {
  start();
} catch (error) {
  createLogger("error")("error", "invalid_configuration", {
    reason: error instanceof Error ? error.message : "Invalid configuration",
  });
  process.exitCode = 1;
}
