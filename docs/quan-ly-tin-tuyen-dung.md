# Quản lý tin tuyển dụng

Mở `/career?tab=recruit` bằng tài khoản Alumni đã được cấp thẻ. Bản minh họa tại `/career?tab=recruit&preview=1` bắt đầu với màn hình chưa có tin theo ảnh thiết kế; có thể thử tạo, sửa, công bố và đóng tin ngay trong demo. Demo chỉ dùng bộ nhớ của trang, tải lại sẽ xóa các tin minh họa vừa tạo và không ghi vào PostgreSQL.

## Thao tác

Trình soạn hiện dùng [luồng bốn bước](quy-trinh-dang-tuyen.md) với thông tin tuyển dụng, nội dung, doanh nghiệp/liên hệ và xem trước.

1. Bấm **Đăng tin tuyển dụng**, hoàn thiện thông tin qua từng bước; có lương, hạn nộp, yêu cầu và quyền lợi riêng.
2. **Lưu nháp** để tiếp tục sau, hoặc **Đăng tuyển ngay** ở bước xem trước.
3. Từng tin có nút chỉnh sửa, xem tin đã công bố, xem hồ sơ ứng tuyển và đóng nhận ứng tuyển. Số hồ sơ lấy từ backend theo từng tin.
4. Tìm theo tiêu đề/công ty, hỗ trợ tiếng Việt không dấu; lọc theo ngày tạo trong 7/30/90 ngày và trạng thái. Có trạng thái không có kết quả và nút xóa bộ lọc.

Các trạng thái: **Đang hiển thị**, **Bản nháp**, **Đã đóng**, **Đã hết hạn**. Hạn nộp của tin mới được kiểm tra trên giao diện và backend; tin cũ không bị tự đặt hạn nộp. Danh sách ứng viên đang tìm việc vẫn truy cập được bên dưới khi đủ điều kiện theo quyền hiện có.

## Vị trí chỉnh sửa

- Giao diện và trạng thái trống SVG: `apps/frontend/app/(public)/career/quan-ly-tin-tuyen-dung.tsx`.
- Kiểu dáng và điện thoại: `quan-ly-tin-tuyen-dung.css` cùng thư mục.
- Trình soạn: `cac-buoc-dang-tuyen.tsx`, `xem-truoc-tin-dang.tsx` và `dang-tin-tuyen-dung.css`.
- API `/api/career/own-jobs` giữ quyền chủ sở hữu, bổ sung chi tiết qua migration `016_career_job_details.sql`; dữ liệu cũ và CV đã nộp giữ nguyên.

## Kiểm tra

Ngày 26/11/2026: `npm.cmd run check` đạt lint, typecheck, test, build, audit và 13 nhóm smoke trên PostgreSQL tạm. Smoke bổ sung kiểm tra số hồ sơ, ngày tạo, trang quản lý có dữ liệu và màn hình demo trống.

Đã thử trình duyệt trên database riêng: tạo bản nháp, sửa tên, công bố, tải lại còn đúng dữ liệu và mở được trang chi tiết; thử đóng tin, tìm kiếm và lọc thời gian trong demo. Đã kiểm tra trang và biểu mẫu ở 390 px không tràn ngang, không lỗi console. Log và ảnh ở `artifacts/recruit-jobs/`. Đã dọn stack thử nghiệm, giữ nguyên dữ liệu local và `.env`.
