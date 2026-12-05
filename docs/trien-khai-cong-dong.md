# Cộng đồng và tuyển dụng cá nhân

Phạm vi được người dùng cho phép triển khai ngày 27/11/2026, sau Q001–Q055. Tài liệu này hợp nhất yêu cầu, quyết định, thiết kế và tiêu chí kiểm chứng. Không thay theme, authentication hoặc nghiệp vụ cấp mã thẻ.

## Quyết định nghiệp vụ cuối cùng

### Bảng tin tham khảo LinkedIn

- Bố cục máy tính gồm thẻ hồ sơ/lối tắt bên trái, ô đăng bài và luồng bài viết ở giữa, gợi ý theo dõi và liên kết khám phá bên phải. Máy tính bảng chuyển hai cột; điện thoại hiển thị một cột.
- Ba bộ lọc Tất cả / Đã kết nối / Đang theo dõi dùng API bảng tin hiện có. Các thao tác thích, bình luận, đăng lại, chia sẻ, báo cáo và gửi bài chờ duyệt giữ nguyên nghiệp vụ.
- Thẻ hồ sơ dùng `/api/community/profiles/:id`. Gợi ý theo dõi lấy tối đa ba người chưa theo dõi và chưa có quan hệ kết nối trong trang đầu của `/api/community/people`; đây chưa phải thuật toán đề xuất cá nhân hóa. Nếu phần bổ trợ không tải được, bảng tin vẫn hiển thị cùng lối tắt tìm cựu sinh viên.
- Ảnh bìa mặc định nằm ở `apps/frontend/public/images/cong-dong/anh-bia-ho-so.jpg`. Tên, khoa, khóa, bài viết và số tương tác lấy từ dữ liệu của hệ thống.
- Banner đầu trang dùng ảnh khuôn viên thật tại `public/images/cong-dong/banner-cong-dong-van-lang.jpg`; tiêu đề và nút chỉnh trong `banner-cong-dong.tsx`. Nền trang xám sáng, thẻ trắng và banner xanh đậm; giữ điểm nhấn đỏ Văn Lang. Tiêu đề dùng Plus Jakarta Sans, nội dung và menu dùng IBM Plex Sans đã có trong dự án; quy tắc trình bày riêng ở `giao-dien-cong-dong.css`.
- Menu chính gồm Bảng tin, Tìm cựu sinh viên, Kết nối và Thông báo; nhóm Hoạt động của tôi chứa bài viết, vai trò, hợp tác và hồ sơ nghề nghiệp. Menu hỗ trợ bàn phím và bố cục riêng trên điện thoại.
- Các lối vào hồ sơ của người đang đăng nhập từ banner, thẻ bên trái và menu đều đến `/career?tab=profile`. Hồ sơ của thành viên khác tiếp tục dùng trang hồ sơ cộng đồng theo quyền truy cập hiện có.

### Quy tắc vận hành

### Tìm thành viên và xem hồ sơ

- `/community?tab=people` có cột quản lý mạng lưới, tìm kiếm theo họ tên/khoa/khóa/công việc và lưới thẻ thành viên. Phân trang giữ từ khóa và chỉ hiện trang sau khi đủ 20 kết quả. Số lượng trên giao diện là số thành viên của trang hiện tại, không phải tổng số toàn hệ thống.
- Thẻ dùng ảnh đại diện và chức danh từ hồ sơ nghề nghiệp. Nút kết nối phân biệt chưa kết nối, đã gửi lời mời, lời mời đã nhận và đã kết nối; người gửi có thể rút lời mời. Không có số kết nối chung hoặc đề xuất cá nhân hóa giả lập.
- `/community/profiles/:id` có ảnh bìa, ảnh đại diện, chức danh, địa điểm, số kết nối/người theo dõi thực tế, liên hệ mở rộng, giới thiệu, kinh nghiệm, học vấn, kỹ năng, dự án, chứng chỉ và hoạt động. Các phần bổ sung chỉ hiện khi có dữ liệu. Bài viết và nội dung đăng lại tiếp tục tuân theo quyền công bố/ẩn/xóa hiện có.
- API danh sách chỉ chọn thông tin cần cho thẻ, không trả email, điện thoại hoặc tùy chọn tìm việc riêng. API hồ sơ chọn rõ các trường nghề nghiệp hiển thị; cả hai vẫn yêu cầu thành viên có thẻ hiệu lực. Không sao chép thông tin cá nhân từ hồ sơ LinkedIn tham khảo.
- Ảnh bìa mặc định nằm trong `public/images/cong-dong/anh-bia-the-thanh-vien.jpg` và `anh-bia-trang-ho-so.jpg`. Ảnh cá nhân đã lưu được ưu tiên. Bố cục nằm trong `danh-ba-thanh-vien.tsx`, `ho-so-thanh-vien.tsx`; kiểu trình bày ở `giao-dien-thanh-vien.css`.

### Quyền và vòng đời nội dung

- Tin tức chính thức giữ tại `/news`. `/community` chứa bảng tin, bài viết, mạng lưới và thông báo.
- Bỏ phân hệ doanh nghiệp trên toàn hệ thống. CSV có thẻ còn hiệu lực đăng tuyển dưới danh nghĩa cá nhân. Tên đơn vị tuyển dụng bắt buộc, nhập ngay trên tin. Không có quyền đại diện, hồ sơ hoặc theo dõi doanh nghiệp.
- Mọi tài khoản đăng nhập đọc bảng tin, bài đã duyệt và bình luận. Chỉ CSV đã xác minh, có thẻ còn hiệu lực được xem hồ sơ cá nhân (gồm email, số điện thoại), đăng bài, tương tác, theo dõi và kết nối.
- Bài cá nhân và tin tuyển dụng cần Admin duyệt trước khi xuất hiện. Từ chối bắt buộc có lý do; tác giả sửa và gửi lại. Sửa bản công khai không ghi đè bản đã duyệt. Thời điểm công bố đầu tiên quyết định thứ tự, không đẩy bài cũ lên đầu khi sửa.
- Một bài có văn bản, liên kết, đồng thời tối đa 10 ảnh JPG/PNG/WebP, mỗi ảnh 10 MiB và 1 video MP4/WebM tối đa 500 MiB, 600 giây. Server xác thực định dạng, số lượng, chủ sở hữu và thời lượng.
- Thích, bình luận, một cấp trả lời, đăng lại và chia sẻ không duyệt. Người viết sửa/xóa bình luận; sửa có nhãn. Xóa bình luận cha giữ trả lời và dấu đã xóa.
- Đăng lại không lời dẫn, chỉ hiện trên hồ sơ cá nhân; bài gốc không khả dụng thì không lộ nội dung, hiện dấu không khả dụng. Tác giả xóa bài ở mọi trạng thái.
- Báo cáo bài/bình luận không tự động ẩn. Admin quyết định ẩn hoặc bác báo cáo, ghi lý do. Chưa triển khai chặn thành viên.
- Kết nối cần chấp nhận hai chiều. Từ chối không cần lý do; được rút lời mời, hủy kết nối và gửi lại ngay. Mỗi cặp chỉ một lời mời. Chấp nhận tự theo dõi hai phía; được bỏ theo dõi riêng. Hủy kết nối bỏ theo dõi cả hai phía.
- Bảng tin chỉ gồm bài viết cộng đồng, có bộ lọc Tất cả, Đã kết nối, Đang theo dõi, sắp xếp công bố mới trước. Tin tuyển dụng được hiển thị riêng trong mục Việc làm.
- Ứng tuyển giữ bản chụp hồ sơ, liên hệ, CV và nội dung đã nộp. Không được rút hồ sơ. Người đăng tin chỉ truy cập hồ sơ đã gửi cho tin của mình. Tin xóa/ẩn không xóa hồ sơ; chủ tin còn quyền vẫn xử lý được.
- Tiến độ mới: Đã nộp → Đang xem xét → Mời phỏng vấn → Đạt/Không phù hợp. Trạng thái cũ được giữ để không làm hỏng lịch sử; có đường chuyển tiếp về luồng mới.
- Thu hồi thẻ: ẩn bài/hồ sơ/tin bằng kiểm tra quyền động, khóa hoạt động; giữ dữ liệu và lịch sử. Không xóa CV hoặc ứng tuyển.
- Thông báo trong ứng dụng; email cho lời mời, chấp nhận, kết quả duyệt bài/tin và tiến độ ứng tuyển. Thích/bình luận/đăng lại chỉ trong ứng dụng. SMTP do trường/người dùng cung cấp. Chưa cấu hình thì giữ chờ gửi.

Các lựa chọn doanh nghiệp ban đầu (Q003, Q041, Q042) được thay thế bằng quyết định bỏ doanh nghiệp tại Q043–Q044. Không thực hiện các yêu cầu mở rộng trong tài liệu nguồn chưa được chốt.

## Hiện trạng và khoảng trống

Ứng dụng: npm workspaces, Next.js 16, React 19, Node.js 24/TypeScript, PostgreSQL; reverse proxy API cùng origin; phiên cookie; Admin/Reviewer/Applicant/Alumni. Tin tức, sự kiện, thẻ, hồ sơ nghề nghiệp, CV, ứng tuyển đã có. Cộng đồng cũ chỉ có bài văn bản chờ duyệt, vai trò và hợp tác. Migration 017 có cấu trúc doanh nghiệp đang phát triển. Mạng lưới, phiên bản nội dung, tương tác và tải video là phần bổ sung. Mã nguồn và dữ liệu demo không phải bằng chứng nghiệm thu luồng thực tế.

## Role và quyền

| Hành động | Khách | Đã đăng nhập, chưa có thẻ | CSV có thẻ hiệu lực | Admin |
|---|---|---|---|---|
| Bảng tin/bài công bố/bình luận | Không | Đọc | Đọc | Qua khu quản trị |
| Hồ sơ cá nhân/liên hệ/đăng lại | Không | Không | Đọc | Theo quyền quản trị |
| Bài cá nhân, tương tác, kết nối | Không | Không | Trên tài nguyên được phép | Kiểm duyệt |
| Tin tuyển dụng | Theo quyền Việc làm hiện có | Xem | Đăng, gửi duyệt, quản lý tin của mình | Duyệt/ẩn |
| Hồ sơ ứng tuyển và CV đã gửi | Không | Không | Ứng viên hoặc chủ tin tương ứng | Không mở rộng quyền tự động |
| Báo cáo và nhật ký | Không | Không | Gửi báo cáo | Xem/xử lý |

## Yêu cầu và nghiệm thu

| ID | Actor / tiền điều kiện | Luồng chính và kết quả | Ngoại lệ / tiêu chí kiểm chứng |
|---|---|---|---|
| COM-01 | Tài khoản đăng nhập | Đọc bảng tin phân trang 20 mục; lọc nguồn | 401 khi chưa đăng nhập; không lộ bài chờ/ẩn/xóa/thu hồi |
| COM-02 | CSV hiệu lực | Gửi bài → bản pending → Admin duyệt | Từ chối có lý do; không ghi đè nội dung công khai khi sửa |
| COM-03 | CSV hiệu lực | Tải tệp riêng → đính kèm ID do mình sở hữu | Chặn sai MIME, quá hạn mức, quá thời lượng, ID tệp người khác |
| COM-04 | CSV hiệu lực, bài khả dụng | Thích/bỏ thích, bình luận/trả lời/sửa/xóa | Chống IDOR; không tạo trả lời cấp hai; giữ trả lời khi xóa cha |
| COM-05 | CSV hiệu lực | Đăng lại vào hồ sơ, bỏ đăng lại | Không tạo mục mới trên feed; bài gốc mất quyền thì chỉ hiện dấu |
| COM-06 | CSV hiệu lực | Mời → nhận chấp nhận/từ chối; rút/hủy | Chặn tự kết nối, trùng cặp, sai người thực hiện; cho gửi lại ngay |
| COM-07 | CSV hiệu lực | Theo dõi/bỏ theo dõi độc lập | Chấp nhận kết nối tự theo dõi; hủy xóa cả hai phía |
| COM-08 | CSV và Admin | Báo cáo → Admin ẩn/bác, ghi lý do | Không tự ẩn theo số báo cáo; chống báo cáo trùng đang chờ |
| REC-01 | CSV hiệu lực | Nhập tên đơn vị → gửi tin → Admin duyệt | Không cần company_id/membership; bản sửa công khai chờ riêng |
| REC-02 | Ứng viên và chủ tin | Nộp snapshot → xử lý trạng thái → lịch sử/thông báo | Không rút; đổi/xóa CV nguồn không đổi snapshot; chủ tin khác không truy cập |
| NOT-01 | Sự kiện nghiệp vụ | Ghi thông báo trong transaction; outbox khi cần email | Tương tác không gửi email; SMTP lỗi thì backoff, không báo gửi thành công |
| SEC-01 | Thu hồi thẻ | Kiểm tra lại quyền ở backend mỗi request | Phiên còn hạn cũng không giữ quyền cũ; không xóa dữ liệu lịch sử |

Ưu tiên các yêu cầu trên là P1, phụ thuộc xác thực/thẻ hiện có. NFR: responsive, bàn phím, loading/empty/error, phân trang API, transaction, unique constraints, kiểm tra tài nguyên ở server, không ghi secret/CV vào log.

## Dữ liệu, trạng thái và API

Bảng tin Cộng đồng chỉ hiển thị bài viết cộng đồng, không trộn tin tuyển dụng. Tin tuyển dụng tiếp tục hiển thị trong mục Việc làm. Bộ lọc và phân trang của bảng tin áp dụng trên bài viết cộng đồng.

Migration mới `018_community_network.sql`; giữ checksum migration cũ. Doanh nghiệp cũ được lưu trữ, không còn API hoạt động. Tên đơn vị sao lưu trên tin; CV/snapshot và FK giữ nguyên. `alumni_cards.revoked_at` là nguồn hiệu lực thẻ. Bảng post gốc tham chiếu revision mới nhất và revision đã công bố; `community_post_versions` giữ nội dung và ID tệp từng lần gửi. Media lưu metadata (khóa object, MIME, bytes, duration), không lưu binary trong PostgreSQL.

- Bài: pending → visible/rejected; visible → hidden; sửa tạo revision pending độc lập; deleted_at là xóa mềm.
- Kết nối: pending → accepted/rejected/cancelled; accepted → cancelled. Gửi lại tái dùng cặp unique.
- Báo cáo: pending → resolved/dismissed. Email: pending → sent; thất bại giữ pending với attempts/backoff.
- Các FK: version/like/comment/repost → post; reply → comment; network/follow/media → account; report → post XOR comment; outbox → notification.

API dưới `/api/community`: `GET board?filter=all|connections|following&page=`, `GET/POST posts`, `GET/PATCH/DELETE posts/:id`, `POST/DELETE posts/:id/like|repost`, `GET/POST posts/:id/comments`, `PATCH/DELETE comments/:id`, `GET people?q=&page=`, `GET profiles/:id`, `GET/POST connections`, `PATCH connections/:id {action}`, `POST/DELETE follows/:id`, `POST reports`, `POST media` (raw bytes + Content-Type + Content-Length), `GET media/:id?metadata=1`, `GET media/:id` (URL ký ngắn hạn sau kiểm tra quyền).

Admin: `GET/PATCH /api/admin/community/posts[/:id]`, duyệt phải gửi revision; `GET/PATCH /api/admin/community/reports[/:id]`. Tin dùng `/api/career/own-jobs` và `/api/admin/career/jobs/:id`; cập nhật trạng thái ứng viên dùng API hiện có, không còn withdraw/company endpoints. Thông báo dùng kho chung `/api/career/notifications` và đọc trong Cộng đồng.

Không thêm analytics đọc hồ sơ hoặc theo dõi hành vi nhạy cảm. Số lượt thích/bình luận lấy trực tiếp từ dữ liệu nghiệp vụ. Các sự kiện ghi nhật ký: submit_post, approve/reject/hide/show, xử lý báo cáo, tin và tiến độ ứng tuyển. Không sao chép nội dung CV vào audit.

## Hạ tầng và vận hành

- Private S3-compatible storage: `MEDIA_S3_BUCKET`, `MEDIA_S3_REGION`, tùy chọn `MEDIA_S3_ENDPOINT`, `MEDIA_S3_PATH_STYLE`; AWS credentials từ môi trường/role. URL đọc có hạn 60 giây; tắt public bucket, bật mã hóa và lifecycle multipart chưa hoàn tất ở hạ tầng. Giới hạn truy cập ngắn hạn vẫn tồn tại tối đa thời hạn URL đã cấp khi bài bị gỡ.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, tùy chọn `SMTP_USER`, `SMTP_PASSWORD`; `PUBLIC_SITE_URL` dùng tạo link. Production bắt buộc TLS qua transport. SMTP accepted có nghĩa máy chủ nhận thư, không bảo đảm người nhận đã đọc hoặc nhận vào inbox. Hàng đợi retry; có khả năng gửi lặp nếu tiến trình dừng sau SMTP nhận nhưng trước commit (Message-ID ổn định).
- ffprobe kèm dependency kiểm tra duration/container; không chạy shell với tên tệp người dùng. Tệp tạm được dọn sau upload. Production backend cần `/tmp` ghi được và reverse proxy cho phép request 500 MiB/timeout 10 phút. Giới hạn đồng thời và dung lượng máy chủ cần đặt theo tài nguyên triển khai.
- Chạy migration trên database kiểm thử biệt lập trước; không tự áp dụng vào database đang dùng. Rollback ưu tiên quay lại bản sao lưu; không drop bảng/cột mới khi đã có nội dung. Bản app trước migration 018 không hiểu revocation nên không dùng làm rollback khi đang có thẻ bị thu hồi.

## Kế hoạch kiểm chứng

Lint → TypeScript → unit tests → build → migration hai lần trên PostgreSQL riêng → integration qua API thật, gồm kiểm duyệt/version, IDOR, mạng lưới, báo cáo, snapshot, thu hồi, lưu tệp và hàng đợi email → smoke frontend/API → desktop/mobile. Ghi kết quả thực chạy trong phần bàn giao; không xem cấu hình trống hoặc dữ liệu mock là đã kiểm chứng dịch vụ ngoài.

## Kết quả kiểm chứng ngày 27/11/2026

- `npm.cmd run check`: lint sạch, TypeScript đạt, 14/14 unit/HTTP tests đạt, backend/frontend build đạt, audit không có lỗ hổng được báo; toàn bộ smoke CMS, dịch vụ, khôi phục mật khẩu, sự kiện, cấp thẻ, tin tức, tuyển dụng, CV/snapshot, cộng đồng cũ, SEO đạt. Mỗi lần chạy tạo và hủy PostgreSQL riêng, chạy migration/seed hai lần.
- `node scripts/kiem-tra-cong-dong.mjs`: đạt các nhóm kiểm thử migration lặp lại; quyền đọc/đăng; duyệt/từ chối/bản sửa; IDOR; thích/bình luận/trả lời/xóa; báo cáo; đăng lại không lộ bài đã ẩn; kết nối trùng/hai chiều/theo dõi/gửi lại; CSV đăng tuyển không doanh nghiệp; bản sửa tin; snapshot CV; cấm rút; xử lý ứng viên của tin đã xóa; thu hồi/khôi phục; tài khoản bị thu hồi vẫn đọc lịch sử/CV bản thân; UUID sai bị từ chối.
- Tích hợp tệp qua S3 fixture HTTP thật: ảnh hợp lệ tải/đọc qua quyền; sai định dạng và ảnh >10 MiB bị chặn; tệp người khác không được gắn bài. Video MP4 được sinh bằng ffmpeg: video ngắn hợp lệ được lưu, video giả và video 601 giây bị từ chối qua ffprobe. Chưa thử truyền một video đủ 500 MiB qua reverse proxy vận hành.
- SMTP fixture TCP thật: lỗi 451 giữ pending và tăng attempts; lần sau được máy chủ chấp nhận chuyển sent; thích/bình luận/đăng lại không tạo email. Đây là kiểm chứng giao thức, chưa phải kiểm chứng dịch vụ SMTP trường hoặc kho S3 vận hành.
- `COMMUNITY_FRONTEND=1 COMMUNITY_BROWSER=1`: Next.js render các trang Cộng đồng, tìm người, kết nối, hồ sơ, kiểm duyệt và tuyển dụng cá nhân; Edge headless thao tác tải ảnh/gửi bài, duyệt qua API, hiển thị ảnh, thích, bình luận và điều hướng. Không có pageerror, không tràn ngang tại 1440/768/390 px. Đã xem ảnh chụp `artifacts/community/desktop.png` và `mobile.png`.
- `docker compose config --quiet` và `git diff --check`: đạt.

Chưa deploy, chưa chạy migration 018 trên database đang sử dụng, chưa thay `.env` hoặc cung cấp secret. Cần cấu hình S3/SMTP và giới hạn reverse proxy theo phần vận hành để kiểm chứng dịch vụ thật. Tệp tải lên nhưng chưa được gắn bất kỳ phiên bản bài nào được giới hạn 30 tệp/tài khoản; cần đối soát/dọn tệp bỏ dở trong vận hành nếu người dùng bỏ nhiều lần tải. Chưa có công cụ chuyển mã/nén video; video giữ định dạng hợp lệ được tải lên. Các trạng thái nghề nghiệp cũ vẫn được giữ cho lịch sử.

## Bộ dữ liệu xem thử Cộng đồng local

Chạy `npm.cmd run demo:community`. Script chỉ chấp nhận `APP_ENV=dev`, database loopback và migration 018; mọi thay đổi nằm trong một transaction. UUID xác định theo namespace `vlu-community-demo-v1`, email `*.community@example.test`, tên có `[Mẫu]` và bài có `[DỮ LIỆU MẪU LOCAL]`. Không thay tài khoản hoặc quan hệ của người dùng hiện có; không tạo email gửi ra ngoài, không yêu cầu kho tệp.

Bộ mẫu gồm 8 CSV có thẻ, hồ sơ nghề nghiệp, 12 bài công khai, 1 bài chờ duyệt, 1 bài bị từ chối có lý do, 24 bình luận/trả lời, lượt thích, 3 đăng lại trên hồ sơ Mai và 8 quan hệ kết nối (5 chấp nhận, 3 đang chờ). Mai có 2 kết nối, 1 lời mời đã gửi và 2 lời mời nhận; theo dõi thêm Nam để phân biệt ba nguồn bảng tin. Nội dung, thông tin liên hệ và danh tính đều giả lập.

Tài khoản chính: `mai.community@example.test`, mật khẩu demo local `VLUdemo!2026`. Các tài khoản còn lại dùng tiền tố `minh`, `linh`, `huy`, `an`, `khoa`, `trang`, `nam` thay cho `mai`, cùng mật khẩu ban đầu. Mật khẩu chỉ dành cho dữ liệu giả lập local, không dùng trên môi trường công khai.

Đã nạp vào database local theo yêu cầu người dùng và chạy lại: lần đầu thêm 8 tài khoản, 14 bài, 24 bình luận, 8 quan hệ; lần hai thêm 0 ở cả bốn nhóm. Script không ghi đè bài/hồ sơ đã chỉnh sửa, không đổi mật khẩu demo đã được thay, không khôi phục quan hệ kết nối đã hủy. Duyệt bài mẫu tại `/admin/community`; không nạp thêm binary ảnh/video vì kho tệp chưa cấu hình.

## Bộ tin tuyển dụng mẫu đã duyệt

Chạy `npm.cmd run demo:career` sau bộ mẫu Cộng đồng. Script chỉ ghi vào database loopback của `APP_ENV=dev`, yêu cầu migration 018 và chủ tin mẫu có thẻ còn hiệu lực. UUID dùng namespace `vlu-career-demo-v1`, tin và đơn vị có nhãn mẫu; không tạo hồ sơ doanh nghiệp. Nội dung được kiểm tra bằng `jobValues`, lưu trạng thái `published` kèm nhật ký duyệt của `local:demo-admin`. Không tạo email hoặc ứng tuyển giả.

12 tin gồm 6 toàn thời gian, 3 thực tập và 3 bán thời gian; 4 địa điểm TP. Hồ Chí Minh, Hà Nội, Đà Nẵng, Cần Thơ; có văn phòng, kết hợp và từ xa. Tin có lương, yêu cầu, quyền lợi, liên hệ, lịch làm việc và hạn nộp sau 90 ngày tính từ lần tạo (bộ hiện tại: 25/02/2027). Nội dung hoàn toàn giả lập, không phải cơ hội tuyển dụng thực tế. CSV đăng tin là các tài khoản mẫu đã tạo trước đó.

Đã nạp local: lần đầu thêm 12 tin, lần hai thêm 0. Chạy lại giữ nguyên tin đã sửa/ẩn/đóng/xóa và không gia hạn tin cũ. API `/api/career-public/search` trả 12 tin công khai, không hết hạn; Edge xác nhận trang Việc làm hiển thị 12 kết quả, bộ lọc Thực tập và Bán thời gian mỗi loại 3 kết quả, trang chi tiết có nội dung, không có pageerror. Seed đã qua Biome và TypeScript backend.


## Kho tệp cho môi trường local

`npm run dev` tự chuẩn bị MinIO riêng của Alumni khi chưa có `MEDIA_S3_BUCKET`. Có thể chạy riêng `node scripts/cau-hinh-kho-tep-local.mjs`. Cấu hình được ghi vào `.env`, khóa được tạo ngẫu nhiên và không in ra terminal. Dịch vụ trong `compose.storage.local.yaml` chỉ mở ở `127.0.0.1:19000`; tệp lưu bền trong volume `alumni-hub-storage_community-media`. Bucket không mở công khai; lượt đọc vẫn qua API kiểm tra phiên rồi mới cấp URL có hạn. Cấu hình kho S3 đã có được giữ nguyên.

## Kiểm thử trình duyệt toàn bộ Cộng đồng

Sau `npm run build --workspace @alumni/frontend`, đặt `COMMUNITY_FRONTEND=1` và `COMMUNITY_BROWSER=1` rồi chạy `npm run test:community`. Bộ kiểm thử tạo PostgreSQL tách biệt và chạy Next.js cùng Edge thật. Các thao tác bình luận/trả lời/sửa/xóa/báo cáo, thích/đăng lại/chia sẻ, gửi/nhận/chấp nhận/rút/bỏ qua/hủy kết nối và theo dõi được đối chiếu với dữ liệu đã lưu. Bao gồm desktop/mobile và hết phiên đăng nhập. Tài khoản trình duyệt riêng giữ nguyên giới hạn thao tác thực tế. Dữ liệu người dùng hiện có không bị truy cập trong bộ kiểm thử này.
