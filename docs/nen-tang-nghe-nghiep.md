# Việc làm và tuyển dụng: bàn giao

Ngày 27/11/2026. Tích hợp Next.js 16, React 19, Node.js 24/TypeScript và PostgreSQL hiện có. Người dùng đã xác nhận **CSV đăng tin trực tiếp, bỏ phân hệ doanh nghiệp**. Tên đơn vị tuyển dụng được nhập trên tin; không có đăng ký/cấp quyền đại diện/theo dõi doanh nghiệp. Quyết định liên quan thẻ và tiến độ được hợp nhất tại [trien-khai-cong-dong.md](trien-khai-cong-dong.md).

## Chức năng và giao diện

| Route | Chức năng đã nối dữ liệu |
|---|---|
| `/career` | Khám phá, tìm kiếm, lối vào việc mới/người mới tốt nghiệp/lương cao/tuyển gấp |
| `/career/search?...` | Nhiều điều kiện, URL bộ lọc, chips, đặt lại, sắp xếp, phân trang |
| `/career/jobs/:id` | Trang chi tiết riêng, hover xem nhanh, ứng tuyển, chia sẻ/báo cáo, việc tương tự cuối trang |
| `/career/matched` | Gợi ý theo hồ sơ và tín hiệu quan tâm, lý do thực tế, tùy chọn nghề nghiệp |
| `/career?tab=profile`, `tab=cvs` | Hồ sơ, kho 5 CV PDF/DOC/DOCX, đổi tên/thay/xóa/mặc định/tải xuống |
| `/career?tab=saved` | Lưu trên database theo tài khoản; nhập dấu local cũ là tùy chọn |
| `/career?tab=history` | Tiến độ, lịch sử, CV đã nộp và phản hồi lịch phỏng vấn |
| `/career?tab=recruit` | Đăng tin 5 bước, nháp/xem trước/gửi duyệt, quản lý tin và số liệu thật |
| `/career/received/:id` | Ứng viên của tin mình: bảng/Kanban, bộ lọc, trạng thái, ghi chú riêng, phỏng vấn, CSV |
| `/career/notifications` | Thông báo, đánh dấu đã đọc, kết quả báo cáo của mình |
| `/admin/career` | Kiểm duyệt tin, danh mục, báo cáo, thống kê và audit |

Modal ứng tuyển có liên hệ, CV, thư giới thiệu, câu hỏi sàng lọc và đồng ý chia sẻ bắt buộc. Server chặn tự ứng tuyển, nộp trùng, CV người khác và tin đóng/hết hạn. Snapshot giữ bytes CV, MIME, hồ sơ, liên hệ, câu trả lời và thời điểm đồng ý. Thay/xóa CV nguồn không đổi đơn đã nộp. Có thông báo thành công và liên kết theo dõi. Mobile có nút ứng tuyển cố định khi đủ điều kiện.

Tin được duyệt mới công khai. Sửa tin công khai lưu phiên bản chờ riêng, không ghi đè nội dung đã duyệt hoặc đẩy thời điểm công bố. Chủ tin được nhân bản, tạm ẩn, đóng hoặc xóa mềm; không xóa snapshot ứng tuyển. Không có tin giả bổ sung khi database rỗng. Demo chỉ mở chủ động khi `APP_ENV=dev`. Các route doanh nghiệp cũ chuyển về tuyển dụng, API doanh nghiệp trả 404.

## API và phân quyền

Mutation JSON yêu cầu `Content-Type: application/json`. Phiên Alumni và staff tách cookie. UUID và quyền tài nguyên kiểm tra tại backend. Khách chỉ đọc tìm kiếm/tin công khai; CSV thao tác dữ liệu của mình; chủ tin chỉ xử lý đơn gửi vào tin mình; Admin kiểm duyệt/báo cáo/danh mục, không tự mở rộng quyền tải CV ứng viên.

| Method / API | Ý nghĩa |
|---|---|
| GET `/api/career-public/search`, `/catalogs`, `/jobs/:id` | Tìm kiếm, danh mục hoạt động, chi tiết công khai |
| GET/PATCH `/api/career/profile` | Hồ sơ của mình |
| GET/POST `/api/career/cvs` | Danh sách/tải CV. POST dùng bytes với MIME và `X-CV-Name` URL-encoded |
| GET/PUT/PATCH/DELETE `/api/career/cvs/:id` | Tải/thay bytes/đổi tên/xóa của mình |
| POST `/api/career/cvs/:id/default` | CV mặc định |
| GET `/api/career/cvs/:id/link` | Link HMAC 5 phút, vẫn yêu cầu phiên đúng chủ |
| GET `/api/career/saved`, `/saved-listings` | Dấu lưu hoặc tin đã lưu |
| POST/DELETE `/api/career/saved/:id` | Lưu/bỏ lưu, unique theo tài khoản và tin |
| PATCH `/api/career/preferences` | Vị trí/địa điểm/lương mong muốn, trạng thái tìm việc |
| GET `/api/career/matched` | Gợi ý có giải thích; không trả điểm/phần trăm |
| POST `/api/career/search-history` | Tối đa 30 bộ lọc tìm kiếm/tài khoản |
| POST `/api/career/jobs/:id/apply` | `{cvId,fullName,email,phone,coverLetter,answers,consent:true}` |
| GET `/api/career/applications` | Đơn của mình, lịch sử, lịch phỏng vấn; không ghi chú riêng |
| GET `/api/career/applications/:id/cv` | Snapshot cho ứng viên hoặc đúng chủ tin |
| GET/POST `/api/career/own-jobs` | Danh sách/tạo tin của mình |
| PATCH `/api/career/own-jobs/:id` | Lưu/gửi bản sửa để duyệt |
| POST `/api/career/own-jobs/:id/{publish,close,hide,duplicate,delete}` | Thao tác tin của mình |
| GET `/api/career/own-jobs/:id/{applications,export}` | Hồ sơ hoặc CSV riêng tư |
| PATCH `/api/career/applications/:id` | Trạng thái, `recruiter_note` riêng và `public_message` tách biệt |
| POST `/api/career/applications/:id/notes` | Ghi chú riêng/đánh dấu tiềm năng |
| POST `/api/career/applications/:id/interviews` | Chủ tin đặt/đổi lịch bằng ID lịch hiện có |
| PATCH `/api/career/interviews/:id` | Ứng viên xác nhận/từ chối/đề nghị đổi; chủ tin hủy |
| POST `/api/career/jobs/:id/report` | Lý do, mô tả, liên kết HTTPS bằng chứng tùy chọn |
| GET `/api/career/reports`, `/notifications` | Báo cáo/thông báo của mình |
| POST `/api/career/notifications/read`, `/:id/read` | Đã đọc tất cả/một thông báo |
| GET `/api/admin/career` | Thống kê, tin, báo cáo, audit, danh mục |
| PATCH `/api/admin/career/{jobs,reports}/:id` | Quyết định duyệt hoặc xử lý báo cáo |
| POST `/api/admin/career/catalogs` | Thêm/sửa/tắt danh mục |

Tìm kiếm: `q,category,industry,location,district,salaryMin,salaryMax,currency,experience,level,employment,mode,education,days,noExperience,alumni,urgent,sort,page,pageSize`. `industry` tương thích danh mục ngành của tin, không tra hồ sơ doanh nghiệp. Lương so cùng VND/USD, không tự quy đổi tỷ giá. Sort newest/relevance/salary/deadline; pageSize 1–50 (mặc định 12), page 1–10000. Kết hợp bằng AND, tất cả giá trị bind parameter. Gợi ý dùng ngành/vị trí, kỹ năng, địa điểm, kinh nghiệm, lương và tín hiệu quan tâm; bỏ qua tuổi/giới tính/tình trạng hôn nhân.

## Quy trình

```mermaid
flowchart LR
  A[CSV có thẻ hiệu lực] --> B[Nháp tuyển dụng]
  B --> C[Gửi duyệt]
  C --> D{Admin xét duyệt}
  D -->|Từ chối hoặc bổ sung lý do| B
  D -->|Chấp thuận| E[Tin công khai]
  E --> F[Chọn CV và đồng ý chia sẻ]
  F --> G[Đơn duy nhất và snapshot]
  G --> H[Đang xem xét]
  H --> I[Mời phỏng vấn]
  I --> J[Đạt hoặc không phù hợp]
  E --> K[Bản sửa chờ riêng]
  K --> D
```

Không rút hồ sơ theo quy trình mới đã chốt. Trạng thái cũ được giữ, có đường chuyển tiếp. Tải CV không tự quyết định kết quả tuyển dụng. Ghi chú riêng không nằm trong lịch sử trả cho ứng viên. Thay đổi trạng thái sai trả 409; lịch sử/thông báo/audit ghi cùng transaction. Duyệt tin nhận `updated_at` để chặn quyết định trên phiên bản cũ. Thu hồi thẻ ngăn tiếp tục đăng tuyển và ẩn tin công khai qua kiểm tra quyền động; giữ dữ liệu.

## Migration và cấu hình

Áp dụng theo thứ tự đến `018_community_network.sql`, giữ checksum migration đã chạy. Migration 017 bổ sung lưu tin, danh mục, CV MIME/mặc định, lịch sử, phỏng vấn, báo cáo, thông báo/outbox, audit. Migration 018 bổ sung thẻ thu hồi và nội dung chờ duyệt. Bảng doanh nghiệp cũ giữ lưu trữ để không phá dữ liệu/FK, không phục vụ API.

**Chưa chạy migration trên database đang dùng, chưa deploy, không thay `.env`, không seed dữ liệu giả vào production.** Tin cũ giữ bản ghi/snapshot và được đưa vào hàng chờ duyệt, cần Admin rà soát. Triển khai theo quy trình backup → migrate → build/deploy → readiness hiện có.

- CV lưu `bytea` riêng tư, không có URL public; private/no-store, nosniff và sandbox. Word luôn tải xuống; PDF inline chỉ khi yêu cầu.
- `CAREER_CV_MAX_BYTES`: mặc định 5242880, có thể giảm trong khoảng 1024–5242880. Giao diện hiện giới hạn tối đa 5 MB; server áp dụng giá trị thực.
- Kiểm tra chữ ký PDF/EOF, OLE DOC, ZIP DOCX; giới hạn giải nén và chặn macro/executable/path traversal. Chưa có dịch vụ quét malware bên ngoài.
- Snapshot không tự xóa khi xóa CV/tin; chưa có tác vụ tự xóa hồ sơ theo hạn lưu giữ của trường.
- Rate limit trong tiến trình: đọc 180, ghi 30, ứng tuyển 10/tài khoản/phút; public 120/IP kết nối/phút. Cần rate store/gateway chung khi nhiều replica.
- SMTP worker dùng `SMTP_HOST,SMTP_PORT,SMTP_FROM,SMTP_USER,SMTP_PASSWORD,PUBLIC_SITE_URL`. Chưa cấu hình giữ pending; lỗi backoff, không giả lập đã gửi. Chưa gửi qua SMTP thật của trường trong lần kiểm tra này.
- CV không cần S3; cấu hình media cộng đồng và vận hành SMTP xem tài liệu cộng đồng.

## Kết quả kiểm tra và giới hạn

- `npm run check`: **đạt** lint, TypeScript, 22 unit test, build frontend/backend, audit 0 lỗ hổng và smoke test các phân hệ hiện có.
- `node scripts/kiem-tra-nen-tang-nghe-nghiep.mjs`: **45 kiểm tra PostgreSQL/HTTP đạt**; chạy tất cả migrations trong Docker tạm trên loopback, không đọc `.env` hoặc chạm database người dùng, tự dọn khi kết thúc.
- Kiểm tra riêng: duyệt/từ chối/gửi lại, bản sửa, tìm kiếm/bộ lọc sai/rỗng, lưu không trùng, MIME sai, consent/tự ứng tuyển/nộp trùng, snapshot sau xóa CV, tải trái quyền, ghi chú riêng, thay/nhận lịch, CSV đúng quyền, báo cáo/kết quả, hết hạn, thông báo không trùng, CV mặc định/link ký/thẻ thu hồi.
- Trình duyệt: mở chi tiết riêng → modal → nộp thành công → lịch sử chứa đơn thật; nhập tên đơn vị trực tiếp → sang bước 2 → lưu nháp → bản nháp xuất hiện trong quản lý tin. Lịch sử tại 390 px không tràn ngang (scrollWidth bằng clientWidth 375). Bước chọn tệp qua công cụ trình duyệt bị gián đoạn, không ghi nhận bước đó là đạt; upload bytes đã được kiểm tra qua HTTP thật.
- Chưa kiểm chứng dịch vụ SMTP thật, chưa có AI/crawl TopCV, tác vụ email việc phù hợp định kỳ hoặc kho tệp đính kèm báo cáo riêng (hiện nhận liên kết bằng chứng). Đây là các phần còn thiếu so với đặc tả gốc, không coi toàn bộ đặc tả gốc đã nghiệm thu.

`CAREER_QA_KEEP=1` chỉ dùng giữ backend/database kiểm thử cho UI; credentials là dữ liệu giả trong database tạm, không phải tài khoản vận hành.
