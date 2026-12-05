# Tiến độ ứng tuyển và thông báo việc làm

## Mở giao diện

- Thông báo: `/career?tab=alerts`; demo: `/career?tab=alerts&preview=1`.
- Đã ứng tuyển: `/career?tab=history`; demo: `/career?tab=history&preview=1`.
- Đã lưu: `/career?tab=saved`; demo: `/career?tab=saved&preview=1`.

Ba trang dùng chung điều hướng và bố cục thích ứng điện thoại. Demo có đủ năm trạng thái ứng tuyển; dữ liệu minh họa không được ghi vào PostgreSQL, thao tác lưu/đã đọc trong hai trang demo mới chỉ giữ trong phiên xem demo.

## Chức năng và dữ liệu

Nhà tuyển dụng mở **Đăng tin tuyển dụng → Tin của tôi → Xem hồ sơ ứng tuyển**, chọn trạng thái đang chờ, đã xem, phỏng vấn, trúng tuyển hoặc không trúng tuyển. Có thể cung cấp lịch phỏng vấn, hướng dẫn và liên hệ HTTPS/mailto. Backend chỉ cho chủ tin cập nhật đơn của tin đó. Ứng viên xem được tiến độ, lọc trạng thái, sắp xếp, mở việc làm, cập nhật hồ sơ và tải lại CV đã nộp. Cập nhật hồ sơ không thay bản CV chụp khi nộp đơn. Không tự quyết định kết quả tuyển dụng.

Thông báo gồm tiến độ ứng tuyển, tin đang tuyển phù hợp và hướng dẫn hệ thống. Người dùng chọn lĩnh vực, địa điểm, hình thức làm việc và cửa sổ tin mới 24 giờ/bảy ngày, hoặc tắt gợi ý. Thông báo chỉ hiển thị trong website, không gửi email theo lịch. Gợi ý dựa trên từ khóa và bộ lọc, không dùng AI hoặc điểm phù hợp giả. Tin từ trình đăng mới có lương và hạn nộp riêng; gợi ý loại tin hết hạn, tin cũ thiếu dữ liệu không bị tự đặt lương hoặc ngày hết hạn.

Tùy chọn và dấu đã đọc lưu tại PostgreSQL theo ID tài khoản; cập nhật dấu đã đọc gộp với dữ liệu cũ để tránh hai tab ghi đè. Mỗi thay đổi trạng thái có ID thông báo chứa thời điểm cập nhật. Trang hiển thị dữ liệu hiện tại khi mở/tải lại. Dấu lưu việc làm tiếp tục dùng cơ chế trình duyệt đã có, không di chuyển hoặc xóa dữ liệu cũ.

## Vị trí mã

- `apps/frontend/app/(public)/career/dieu-huong-viec-lam.tsx`: điều hướng chung.
- `lich-su-ung-tuyen.tsx`, `thong-bao-viec-lam.tsx`, `theo-doi-ung-tuyen.css`: giao diện và thao tác.
- `bieu-mau-trang-thai-ung-tuyen.tsx`: biểu mẫu nhà tuyển dụng cập nhật tiến độ.
- `apps/frontend/lib/theo-doi-ung-tuyen.ts`: tin gợi ý, thông báo và dữ liệu demo.
- `apps/backend/src/viec-lam.ts`, `may-chu-http.ts`: kiểm tra quyền, lưu tiến độ và tùy chọn.
- `db/migrations/015_career_tracking.sql`: thêm dữ liệu, không sửa migration cũ.

## Kiểm tra và bảo toàn dữ liệu

Ngày 26/11/2026: `npm.cmd run check` đạt lint, typecheck, test backend, build, audit và 13 nhóm smoke trên PostgreSQL tạm. Smoke bổ sung kiểm tra chủ tin/người ngoài/ứng viên, dữ liệu không hợp lệ, bốn trạng thái sau nộp, dấu đã đọc, tùy chọn tách tài khoản và nội dung HTML trang thật/demo. CV đã nộp được so sánh byte trước/sau.

Đã thử bằng trình duyệt với nhà tuyển dụng và ứng viên giả ở database riêng: nhập lịch phỏng vấn, ứng viên nhận đúng lịch và liên hệ; đánh dấu tất cả đã đọc, lưu tùy chọn, tải lại còn nguyên; lưu việc từ thông báo xuất hiện ở trang đã lưu. Log và ảnh ở `artifacts/career-tracking/`.

Trước khi áp dụng migration trên PostgreSQL local đã tạo bản sao `backups/before-career-tracking-*.dump`, sau đó so sánh số dòng và hash nội dung cũ của cả 17 bảng, xác nhận dữ liệu và `.env` không đổi. Không seed lại database local hoặc triển khai lên máy chủ.
