# Trình đăng tin tuyển dụng từng bước

Mở `/career?tab=recruit` bằng tài khoản Alumni đã được cấp thẻ, chọn **Đăng tin tuyển dụng**. Demo: `/career?tab=recruit&preview=1`; chỉ giữ trong bộ nhớ, không ghi tin giả vào PostgreSQL.

## Bốn bước

1. **Thông tin tuyển dụng:** vị trí, doanh nghiệp, ngành nghề, cấp bậc, loại công việc, số lượng, kinh nghiệm, hình thức, địa điểm, lương và hạn nộp.
2. **Nội dung công việc:** mô tả, yêu cầu ứng viên và quyền lợi lưu riêng, không ghi đè mô tả cũ.
3. **Doanh nghiệp & liên hệ:** giới thiệu, website HTTPS, người liên hệ, email, điện thoại. Tin tiếp theo có thể điền sẵn thông tin doanh nghiệp từ tin gần nhất. Liên hệ hiển thị trên tin; CV quản lý trong Alumni Hub, không tự gửi đến email.
4. **Xem trước & đăng:** xem như trang chi tiết, quay lại sửa hoặc đăng tuyển ngay. Tin hiển thị theo quyền hiện có; không mô phỏng dịch vụ trả phí hoặc chứng nhận xác minh của TopCV.

Tham khảo các trường thông tin, lưu nháp và xem trước từ [hướng dẫn TopCV](https://tuyendung.topcv.vn/help/huong-dan-su-dung/dang-tin-tuyen-dung-mien-phi/), dùng nhận diện và chức năng riêng của Alumni Hub.

## Lưu và đăng

- Nội dung giữ khi đi tới/quay lại; tự cuộn về đầu bước mới, hỗ trợ giảm chuyển động. Điện thoại thu gọn điều hướng phụ trong lúc soạn.
- **Lưu nháp** sau khi nhập vị trí, công ty, địa điểm; chưa cần đủ nội dung và liên hệ. Nháp thật lưu trên server, có thể tải lại trang và mở lại. Rời trình soạn khi chưa lưu có xác nhận.
- Lưu và đăng cùng thao tác backend; đã có nháp thì cập nhật đúng ID, không tạo thêm bản khi đăng. Sửa tin đang hiển thị cập nhật tin hiện tại.
- Backend kiểm tra lương, số lượng, email, URL, ngày và nội dung bắt buộc; chỉ chủ tin được sửa/đăng. Client cũ gửi năm trường không xóa chi tiết đã bổ sung.
- Hạn nộp tính hết ngày theo múi giờ Việt Nam. Tin qua hạn hiện **Đã hết hạn**, ẩn biểu mẫu và API từ chối ứng tuyển muộn; lọc “Đang tuyển” và gợi ý cũng loại tin hết hạn.

## Vị trí mã

- `apps/frontend/app/(public)/career/cac-buoc-dang-tuyen.tsx`: các bước, lưu/đăng.
- `xem-truoc-tin-dang.tsx`, `dang-tin-tuyen-dung.css`: xem trước, trang chi tiết và kiểu dáng.
- `quan-ly-tin-tuyen-dung.tsx`: danh sách, mở nháp và trạng thái.
- `apps/frontend/lib/dang-tin-tuyen-dung.ts`: dữ liệu ban đầu, định dạng lương và kiểm tra giao diện.
- `apps/backend/src/tin-tuyen-dung.ts`: kiểm tra server; `viec-lam.ts`: giao dịch và hạn ứng tuyển.
- `db/migrations/016_career_job_details.sql`: cột JSON mới, giữ migration cũ.

## Kiểm tra và bảo toàn dữ liệu

Ngày 26/11/2026: kiểm tra tự động bao phủ nháp thiếu nội dung, đăng cùng ID, quyền chủ tin, lương/ngày/liên hệ sai và tương thích tin cũ. Trình duyệt đã thử lưu nháp, tải lại, mở đủ dữ liệu, đi bốn bước, đăng và xem tin có đúng lương/yêu cầu/quyền lợi/liên hệ. Demo lưu rồi đăng chỉ có một tin. Điện thoại 390 px không tràn ngang. Log và ảnh ở `artifacts/job-posting/`.

Đã sao lưu local tại `backups/before-job-posting-*.dump`, thêm schema và xác nhận hash dữ liệu cũ của 17 bảng kiểm tra cùng `.env` không đổi. Không seed lại dữ liệu local hoặc triển khai máy chủ.

Bản cuối `npm.cmd run check` đã đạt lint, typecheck, unit, build, audit và toàn bộ smoke; log `artifacts/job-posting/check-final.log`. Đã mô phỏng qua hạn trên database riêng: trang chi tiết hiện hết hạn, không có biểu mẫu và POST ứng tuyển trả 409. Đã dọn stack kiểm thử; API và trang local trả HTTP 200.
