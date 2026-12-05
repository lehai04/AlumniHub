/**
 * VAI TRÒ: Nạp dữ liệu minh họa nghề nghiệp vào môi trường demo.
 * CÁCH ĐỌC: Xem các bước và điều kiện kiểm tra bên dưới trước khi chạy; lệnh npm ở package.json trỏ tới file này.
 */
import { createHash } from "node:crypto";
import { readConfig } from "../src/cau-hinh.ts";
import { createPool } from "../src/co-so-du-lieu.ts";
import { jobValues } from "../src/tin-tuyen-dung.ts";

// Fictional vacancies owned only by the separately seeded community demo accounts.
const samples = [
  [
    "frontend",
    "minh",
    "Lập trình viên Front-end",
    "Công nghệ thông tin",
    "Nhóm Sản phẩm Số",
    "TP. Hồ Chí Minh",
    "hybrid",
    "full-time",
    18000000,
    28000000,
    "1 – 3 năm",
    "React, TypeScript, HTML/CSS",
    "Phát triển giao diện web, phối hợp cùng thiết kế và kiểm tra trải nghiệm người dùng.",
  ],
  [
    "product-design",
    "mai",
    "Product Designer",
    "Thiết kế",
    "Studio Thiết kế Mở",
    "TP. Hồ Chí Minh",
    "hybrid",
    "full-time",
    16000000,
    24000000,
    "1 – 2 năm",
    "Figma, thiết kế giao diện, nghiên cứu người dùng",
    "Nghiên cứu nhu cầu, xây dựng luồng sử dụng và thiết kế giao diện sản phẩm số.",
  ],
  [
    "content",
    "linh",
    "Chuyên viên Content Marketing",
    "Marketing",
    "Nhóm Truyền thông Sáng Tạo",
    "Hà Nội",
    "onsite",
    "full-time",
    12000000,
    18000000,
    "1 – 2 năm",
    "Viết nội dung, lập kế hoạch, truyền thông",
    "Lên kế hoạch nội dung, biên tập bài viết và phối hợp triển khai chiến dịch truyền thông.",
  ],
  [
    "finance",
    "nam",
    "Chuyên viên Phân tích Tài chính",
    "Tài chính – Kế toán",
    "Nhóm Tư vấn Tài chính",
    "TP. Hồ Chí Minh",
    "onsite",
    "full-time",
    15000000,
    22000000,
    "1 – 3 năm",
    "Excel, phân tích dữ liệu, báo cáo",
    "Tổng hợp số liệu, xây dựng báo cáo và hỗ trợ phân tích hiệu quả hoạt động.",
  ],
  [
    "project",
    "huy",
    "Điều phối viên Dự án",
    "Kinh doanh",
    "Nhóm Giải pháp Vận hành",
    "Đà Nẵng",
    "hybrid",
    "full-time",
    13000000,
    20000000,
    "1 – 2 năm",
    "Lập kế hoạch, giao tiếp, quản lý công việc",
    "Theo dõi tiến độ, điều phối đầu việc và tổng hợp các vướng mắc trong dự án.",
  ],
  [
    "tourism",
    "trang",
    "Chuyên viên Điều hành Du lịch",
    "Du lịch",
    "Nhóm Trải nghiệm Việt",
    "Cần Thơ",
    "onsite",
    "full-time",
    11000000,
    17000000,
    "0 – 2 năm",
    "Điều hành, chăm sóc khách hàng, tổ chức",
    "Chuẩn bị kế hoạch hoạt động, làm việc với đối tác và hỗ trợ trải nghiệm khách hàng.",
  ],
  [
    "data-intern",
    "nam",
    "Thực tập sinh Phân tích Dữ liệu",
    "Công nghệ thông tin",
    "Nhóm Dữ liệu Thực hành",
    "TP. Hồ Chí Minh",
    "hybrid",
    "intern",
    4000000,
    6000000,
    "Không yêu cầu",
    "Excel, SQL cơ bản, tư duy phân tích",
    "Làm sạch dữ liệu, hỗ trợ kiểm tra báo cáo và học cách trình bày kết quả phân tích.",
  ],
  [
    "design-intern",
    "an",
    "Thực tập sinh Thiết kế Đồ họa",
    "Thiết kế",
    "Studio Màu Sắc",
    "Hà Nội",
    "onsite",
    "intern",
    3500000,
    5000000,
    "Không yêu cầu",
    "Figma, bố cục, thiết kế đồ họa",
    "Thiết kế ấn phẩm đơn giản và tham gia góp ý ý tưởng cùng người hướng dẫn.",
  ],
  [
    "engineering-intern",
    "khoa",
    "Thực tập sinh Kỹ thuật Dự án",
    "Kỹ thuật",
    "Nhóm Kỹ thuật Ứng dụng",
    "Đà Nẵng",
    "onsite",
    "intern",
    4000000,
    5500000,
    "Không yêu cầu",
    "Đọc tài liệu kỹ thuật, Excel, làm việc nhóm",
    "Hỗ trợ cập nhật tài liệu, theo dõi vật tư và tổng hợp thông tin dự án kỹ thuật.",
  ],
  [
    "content-part-time",
    "linh",
    "Cộng tác viên Biên tập Nội dung",
    "Marketing",
    "Nhóm Nội dung Cộng đồng",
    "TP. Hồ Chí Minh",
    "remote",
    "part-time",
    5000000,
    8000000,
    "0 – 1 năm",
    "Biên tập, kiểm tra thông tin, quản lý thời gian",
    "Biên tập bài chia sẻ, kiểm tra cách trình bày và phối hợp hoàn thiện nội dung theo kế hoạch.",
  ],
  [
    "design-part-time",
    "mai",
    "Thiết kế Giao diện Bán thời gian",
    "Thiết kế",
    "Studio Giao diện Thân thiện",
    "Hà Nội",
    "remote",
    "part-time",
    6000000,
    10000000,
    "1 – 2 năm",
    "Figma, responsive, hệ thống thiết kế",
    "Thiết kế các màn hình web, bổ sung trạng thái giao diện và bàn giao cho nhóm phát triển.",
  ],
  [
    "support-part-time",
    "trang",
    "Chăm sóc Khách hàng Bán thời gian",
    "Kinh doanh",
    "Nhóm Dịch vụ Đồng hành",
    "Cần Thơ",
    "onsite",
    "part-time",
    4500000,
    6500000,
    "Không yêu cầu",
    "Giao tiếp, lắng nghe, xử lý tình huống",
    "Tiếp nhận câu hỏi, hướng dẫn thông tin dịch vụ và ghi nhận phản hồi theo ca làm việc.",
  ],
] as const;

function fixtureId(key: string) {
  const value = createHash("sha256")
    .update(`vlu-career-demo-v1:${key}`)
    .digest("hex");
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-4${value.slice(13, 16)}-a${value.slice(17, 20)}-${value.slice(20, 32)}`;
}

async function seed() {
  const config = readConfig(process.env),
    database = new URL(config.databaseUrl);
  if (
    config.appEnv !== "dev" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(database.hostname)
  )
    throw new Error("Career demo requires APP_ENV=dev and a loopback database");
  const pool = createPool(config.databaseUrl),
    db = await pool.connect();
  let added = 0;
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(68715020)");
    if (
      !(
        await db.query(
          "SELECT 1 FROM public.schema_migrations WHERE name='018_community_network.sql'",
        )
      ).rowCount
    )
      throw new Error("Apply migration 018 before seeding career content");
    const deadline = new Date(Date.now() + 90 * 86400000).toLocaleDateString(
      "en-CA",
      { timeZone: "Asia/Ho_Chi_Minh" },
    );
    for (const [index, sample] of samples.entries()) {
      const [
        key,
        author,
        title,
        category,
        unit,
        location,
        mode,
        employment,
        min,
        max,
        experience,
        skills,
        description,
      ] = sample;
      const {
        rows: [owner],
      } = await db.query(
        `SELECT a.id,a.full_name FROM public.alumni_accounts a
        JOIN public.alumni_cards c ON c.account_id=a.id WHERE a.email=$1 AND a.identifier LIKE 'DEMOCOM2026%' AND c.revoked_at IS NULL`,
        [`${author}.community@example.test`],
      );
      if (!owner)
        throw new Error(
          "Missing active community demo owner; run npm run demo:community first",
        );
      const note =
        "[Mẫu local] Đã duyệt để xem thử giao diện; không phải cơ hội tuyển dụng thực tế.";
      const input = {
        title: `[Mẫu] ${title}`,
        company: `${unit} (dữ liệu mẫu)`,
        location,
        mode,
        description: `[DỮ LIỆU MẪU LOCAL — KHÔNG PHẢI TIN TUYỂN DỤNG THỰC TẾ]\n\n${description}\n\nCSV đăng tin: ${owner.full_name}. Nội dung phục vụ thử bộ lọc, xem chi tiết, lưu việc làm và luồng ứng tuyển local.`,
        details: {
          version: 1,
          category,
          level: employment === "intern" ? "Thực tập sinh" : "Nhân viên",
          experience,
          employment,
          vacancies: employment === "intern" ? 3 : 2,
          salaryMode: "range",
          salaryMin: min,
          salaryMax: max,
          deadline,
          skills,
          education:
            employment === "intern"
              ? "Sinh viên năm cuối hoặc mới tốt nghiệp"
              : "Cao đẳng/Đại học hoặc kinh nghiệm tương đương",
          requirements: `${skills}.\nCó tinh thần học hỏi, chủ động trao đổi và làm việc nhóm.\n${employment === "intern" ? "Có thể sử dụng dự án học tập trong hồ sơ ứng tuyển." : "Có ví dụ công việc hoặc dự án phù hợp với vị trí."}`,
          benefits:
            "[Mẫu] Có người hướng dẫn, trao đổi mục tiêu công việc và hoạt động phát triển kỹ năng. Mức thu nhập minh họa theo tháng.",
          companyIntro: `${unit} là đơn vị giả lập được nhập trực tiếp trên tin; không có hồ sơ doanh nghiệp hoặc quyền đại diện.`,
          website: "",
          contactName: owner.full_name,
          contactEmail: `${author}.community@example.test`,
          contactPhone: "0000000000",
          schedule:
            employment === "part-time"
              ? "Ca làm việc thỏa thuận, khoảng 20 giờ/tuần"
              : "Thứ Hai đến Thứ Sáu, lịch cụ thể trao đổi khi phỏng vấn",
          address:
            mode === "remote"
              ? "Làm việc từ xa"
              : `${location} — địa chỉ minh họa`,
          process:
            "Gửi hồ sơ trên hệ thống → CSV đăng tin xem xét → trao đổi/phỏng vấn → cập nhật kết quả.",
          urgent: index < 2,
          currency: "VND",
          screeningQuestions: [],
        },
      };
      const values = jobValues(input, true),
        id = fixtureId(key);
      const published = new Date(Date.now() - (index * 4 + 1) * 3600000);
      const result = await db.query(
        `INSERT INTO public.career_jobs(id,owner_id,title,company,location,mode,description,details,
        moderation_status,review_note,created_at,updated_at,published_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,'published',$9,$10,$10,$10) ON CONFLICT DO NOTHING RETURNING id`,
        [id, owner.id, ...values, note, published],
      );
      if (result.rowCount) {
        added++;
        await db.query(
          "INSERT INTO public.career_audit_logs(actor_id,action,entity_type,entity_id,detail) VALUES('local:demo-admin','moderate_job','job',$1,$2)",
          [id, { status: "published", seed: "vlu-career-demo-v1", note }],
        );
      }
      // Insert missing catalog entries only; preserve administrator edits and disabled entries.
      for (const [kind, name] of [
        ["category", category],
        ["location", location],
      ])
        await db.query(
          "INSERT INTO public.career_catalogs(kind,name) VALUES($1,$2) ON CONFLICT DO NOTHING",
          [kind, name],
        );
    }
    await db.query("COMMIT");
    console.log(
      JSON.stringify({
        added,
        fixtures: samples.length,
        deadlineForNewJobs: deadline,
        url: "http://localhost:8080/career",
      }),
    );
  } catch (error) {
    await db.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    db.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error(error instanceof Error ? error.message : "Career seed failed");
  process.exitCode = 1;
});
