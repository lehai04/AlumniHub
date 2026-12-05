# Tạo bài viết Cộng đồng Alumni

## Quy tắc đã thống nhất

- Bài mới và bản sửa tiếp tục qua Admin duyệt. Gửi thành công không đồng nghĩa đã công khai.
- Lịch đăng áp dụng sau khi duyệt: thời điểm hiển thị là mốc muộn hơn giữa giờ hẹn và giờ duyệt. Quyền đọc truy vấn theo thời gian PostgreSQL, không phụ thuộc người dùng mở trang hoặc một bộ hẹn giờ trong trình duyệt.
- GIF dùng tệp tải lên, chưa kết nối dịch vụ tìm GIF bên ngoài.
- Giữ quyền đọc bài cộng đồng của tài khoản đang chờ xác minh theo luồng cũ. Chỉ Alumni còn hiệu lực được đăng, lưu nháp và tương tác. Bài riêng tư chỉ chủ bài xem; bài cho người kết nối kiểm tra quan hệ được chấp nhận hiện tại.
- Không bắt chọn chủ đề; bản sửa giữ chủ đề hiện có. Giới hạn kho tệp hiện tại được giữ: tối đa 11 tệp/bài, 10 ảnh/GIF và 1 video. Ảnh/GIF/tài liệu tối đa 10 MiB, video tối đa 500 MiB và 10 phút.

## Thành phần

`hop-thoai-dang-bai.tsx` quản lý dialog native, focus trap, ESC, khóa cuộn và toast. `trinh-soan-bai.tsx` giữ bản nháp trung tâm và các tệp đang chọn; `tuy-chon-bai-viet.tsx` cung cấp các màn hình nhập; `noi-dung-bo-sung.tsx` dùng chung preview trên trình soạn, bảng tin và kiểm duyệt. `soan-bai-cong-dong.tsx` giữ điểm import cũ để các nơi sửa bài tiếp tục hoạt động.

Thanh chính có 7 lựa chọn. Nút Khác đổi nội dung trong cùng dialog thành lưới 12 chức năng; xác nhận xung đột màu nền và xác nhận đóng cũng nằm trong dialog này. Thông tin đã xác nhận, tệp và văn bản được giữ khi chuyển màn hình.

Bản nháp lưu trên máy chủ theo tài khoản, gồm ID tệp đã tải. Lưu nháp sẽ tải các tệp còn chờ trước; lỗi tải/gửi giữ lại nội dung và các tệp đã hoàn thành. Gửi bài dùng khóa UUID ổn định cùng unique index và khóa giao dịch để tránh tạo hai bài khi gửi đồng thời hoặc thử lại.

## Dữ liệu và API

Migration mới `024_community_composer.sql`; không sửa checksum migration trước. Phiên bản bài giữ `audience`, `scheduled_at`, `extras`. Bảng mới: `community_post_drafts`, `community_poll_votes`, `community_tag_deliveries`. Media bổ sung tên tệp, GIF và tài liệu.

- `GET/PUT/DELETE /api/community/draft`: đọc/lưu/xóa nháp của phiên hiện tại.
- `GET /api/community/attachments?kind=events|jobs&q=`: tìm dữ liệu đã công bố trong module hiện có.
- `GET /api/community/link-preview?url=`: lấy metadata có giới hạn; vẫn trả tên miền khi nguồn không khả dụng.
- `GET/POST /api/community/posts/:id/poll`: kết quả và bình chọn; mỗi thành viên có một phiếu cho mỗi phiên bản đã công bố, tuân thủ thiết lập chọn nhiều và thời hạn tính từ lúc bài hiển thị.
- API posts/media và API kiểm duyệt hiện tại được mở rộng, không tạo hệ thống đăng bài song song.

Backend tự dựng preview sự kiện/việc làm và tên người được gắn thẻ từ dữ liệu thật. Quyền đọc dùng chung cho bảng tin, chi tiết, hồ sơ/đăng lại, bình luận, poll và tệp. Bản sửa chờ duyệt không làm thay đổi quyền của bản đã công bố. Tiến trình gắn thẻ chạy mỗi 15 giây, chỉ thông báo sau khi bài tới giờ hiển thị và người nhận có quyền đọc; bảng giao nhận ngăn thông báo lặp.

Metadata URL chỉ tải HTML HTTPS từ IPv4 công khai, ghim IP đã kiểm tra khi kết nối, chặn mạng nội bộ, giới hạn cổng, chuyển hướng, dung lượng và thời gian. Không chuyển cookie/authorization sang website ngoài; không render HTML từ metadata. Ảnh/video được kiểm tra dữ liệu thực; tài liệu kiểm tra cấu trúc PDF/UTF-8/Office, giới hạn giải nén và từ chối nội dung chủ động/nhúng không hỗ trợ. Tài liệu được tải xuống bằng URL S3 ký ngắn hạn sau khi kiểm tra quyền.

## Chạy và kiểm chứng

Chạy migration bằng quy trình triển khai của dự án trước khi khởi động bản backend mới. `/ready` yêu cầu migration 024. Kho tệp tiếp tục dùng cấu hình private S3 hiện có; không cần khóa API GIF hoặc dịch vụ trả phí mới.

Kiểm thử tích hợp: `npm.cmd run test:community`. Thêm `$env:COMMUNITY_FRONTEND='1'; $env:COMMUNITY_BROWSER='1'` để chạy cả frontend production và Edge headless sau khi build. Các lệnh này dùng PostgreSQL tạm và kho S3/SMTP thử nghiệm, không đọc `.env` hoặc ghi database đang dùng. Ảnh nghiệm thu ghi tại `output/composer/`.

Smoke hồi quy biệt lập: `node scripts/kiem-tra-toan-bo.mjs --smoke-only` sau khi build. Kiểm tra mã: `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test`, `npm.cmd run build`.

Chưa triển khai hoặc áp dụng migration lên database đang dùng. Việc kiểm chứng kho S3/SMTP vận hành và truyền tệp lớn qua reverse proxy cần thực hiện với cấu hình hạ tầng thực tế.

## Kết quả nghiệm thu ngày 03/12/2026

- TypeScript và build backend/frontend đạt; 42/42 unit/HTTP tests đạt.
- Biome không có lỗi; toàn dự án còn 49 cảnh báo và 6 thông tin, chủ yếu về CSS specificity và cách hiển thị ảnh.
- `COMMUNITY_FRONTEND=1 COMMUNITY_BROWSER=1 npm.cmd run test:community`: đạt migration chạy lại, quyền truy cập, kiểm duyệt, chống gửi trùng, poll, lịch đăng/duyệt trễ, gắn thẻ, GIF/tài liệu, nháp kèm tệp, dữ liệu sự kiện/việc làm và Edge ở 1440/768/390 px. Đã thử đổi thứ tự tệp mới với tệp khôi phục, gửi lỗi rồi thử lại, focus trap, ESC và xác nhận xung đột nền trong cùng modal.
- Hồi quy trình duyệt đạt Like/bỏ Like, đăng lại/hủy, clipboard thật, bình luận/trả lời/sửa/xóa/báo cáo, bảo toàn phản hồi, kết nối/theo dõi và phiên hết hạn.
- `node scripts/kiem-tra-toan-bo.mjs --smoke-only`: đạt toàn bộ CMS, sự kiện, tài khoản/cấp thẻ, tin tức, tuyển dụng/CV, cộng đồng, SEO và phân quyền. Các assertion smoke cũ đã được đối chiếu lại với hợp đồng API hồ sơ cá nhân và điều hướng thông báo/tài khoản hiện tại.
- Đã xem ảnh nghiệm thu desktop/mobile trong `output/composer/`; `git diff --check` không có lỗi.
- Đã sửa việc bộ đếm đọc preview ảnh làm chạm giới hạn upload: đọc media và tải media dùng hai bộ đếm riêng, vẫn giữ giới hạn cho từng nhóm.

Tất cả dữ liệu kiểm thử nằm trên PostgreSQL/S3/SMTP fixture biệt lập và đã được dọn sau khi chạy; không thay `.env`, không nạp dữ liệu mẫu vào môi trường đang dùng.
