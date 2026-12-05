# Tương tác bài viết Cộng đồng

## Giao diện

Popup bình luận lấy ảnh tham chiếu do người dùng cung cấp làm chuẩn: khung trắng rộng tối đa 780 px, tiêu đề và ô nhập cố định, bài viết và bình luận cuộn ở giữa, nền che tối và làm mờ nhẹ. Trên điện thoại, khung thu theo màn hình. Bubble bình luận dùng xám trung tính; trạng thái đã thích dùng đỏ Văn Lang. Không có mục Báo cáo trên bài viết, bình luận hoặc điều hướng quản trị Cộng đồng. Dữ liệu kiểm duyệt/báo cáo cũ vẫn được giữ.

## Thích và cảm xúc

- Bấm Thích để bật hoặc tắt; nhãn không đổi thành “Bỏ thích”.
- Rê chuột, nhấn giữ 450 ms hoặc dùng nút Chọn cảm xúc/Arrow Up để chọn Thích, Yêu thích, Thương thương, Haha, Wow, Buồn, Phẫn nộ.
- Mỗi tài khoản chỉ có một cảm xúc trên mỗi bài. Đổi loại giữ nguyên tổng; hủy giảm một lượt.
- Bấm thống kê để xem danh sách theo cảm xúc, có tải thêm.
- Bảng tin, popup, chi tiết và các tab cùng trình duyệt nhận trạng thái mới sau thao tác thành công. Khi API thất bại, giữ trạng thái trước đó và báo lỗi.

## Bình luận

- Bấm Bình luận hoặc số bình luận mở popup tại bảng tin. Đóng popup giữ vị trí cuộn nền.
- Tối đa 2.000 ký tự, một cấp phản hồi. Trả lời một phản hồi nhắc tên tác giả trong cùng luồng gốc.
- Enter gửi, Shift+Enter xuống dòng; không gửi khi đang dùng bộ gõ IME.
- Tải 10 bình luận gốc và tối đa 3 phản hồi/luồng ban đầu. Tải thêm phản hồi từng nhóm 10. Có thứ tự Mới nhất (mặc định), Tất cả và Phù hợp nhất (số thích, rồi thời gian).
- Tối đa 4 ảnh/GIF, 10 MB/tệp. GIF là tệp người dùng tải lên; không tích hợp nguồn GIF ngoài chưa được phê duyệt. Bình luận chỉ có ảnh/GIF vẫn hợp lệ.
- Gõ @ và chọn thành viên từ gợi ý để nhắc tên và gửi thông báo nội bộ.
- Thích/hủy thích bình luận; sửa/xóa bình luận của mình; sao chép liên kết đến bình luận. Bản sửa có nhãn Đã chỉnh sửa.
- Tác giả bài viết có thể tắt/bật bình luận và ẩn/hiện bình luận. Khi xóa bình luận gốc, giữ phản hồi hợp lệ và hiển thị placeholder.
- Gửi lỗi giữ bản nháp và tệp đã tải; các file luôn được backend kiểm tra quyền.

## Đăng lại và Chia sẻ

- Đăng lại ngay tạo một lượt tham chiếu duy nhất, xuất hiện trong bảng tin và trang cá nhân, có nhãn người đăng lại, thông báo thành công, hoàn tác và hủy. Tương tác vẫn thuộc bài gốc. Không đăng lại bài của chính mình.
- Đăng lại kèm suy nghĩ tạo bài mới có nội dung/quyền xem/tương tác riêng, tham chiếu bài gốc qua `original_post_id`. Bấm Đăng lại sẽ xuất bản ngay trên bảng tin và trang cá nhân theo đối tượng xem đã chọn, không chờ duyệt; giao diện thông báo thành công và cho hoàn tác.
- Nội dung tham chiếu được đọc từ phiên bản gốc đã công bố mới nhất. Gốc bị gỡ hoặc người xem mất quyền thì không trả nội dung/ảnh gốc.
- Chia sẻ mở popup xem trước, sao chép liên kết, Facebook, email và chia sẻ hệ thống khi thiết bị hỗ trợ. Không hiển thị nút Messenger/Zalo giả lập; có thể chọn ứng dụng qua chia sẻ hệ thống nếu thiết bị cung cấp.
- Không tạo bài mới hoặc ghi nhận thành công chỉ vì mở popup chia sẻ. Link yêu cầu đăng nhập vẫn quay lại đúng bài; bài không khả dụng có thông báo phù hợp.

## Thông báo và quyền truy cập

Thông báo nội bộ cho cảm xúc, bình luận, trả lời, thích bình luận, nhắc tên và đăng lại. Bỏ thao tác với chính mình; gom người tương tác theo loại/bài; dùng chuông thông báo, số chưa đọc và đánh dấu đã đọc hiện có. Khi mở liên kết, backend kiểm tra quyền tại thời điểm truy cập. Các API tiếp tục dùng xác thực, giới hạn tần suất và kiểm tra origin của hệ thống.

## Cập nhật và kiểm chứng

Migration `025_community_interactions.sql` thêm cảm xúc, thích bình luận, tệp/nhắc tên, trạng thái tắt bình luận và tham chiếu bài gốc. Migration `026_community_notification_groups.sql` thêm nhóm tác nhân thông báo. Giữ nguyên checksum của migration 025 đã được áp dụng trong lúc phát triển.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$env:COMMUNITY_FRONTEND='1'
$env:COMMUNITY_BROWSER='1'
npm.cmd run test:community
```

Kiểm thử tích hợp dùng PostgreSQL/S3/SMTP tạm riêng, không đọc `.env` hoặc ghi dữ liệu mẫu vào database đang sử dụng. Kiểm thử trình duyệt xác nhận DOM, API và dữ liệu đã lưu; ảnh popup ở `output/interactions/popup-desktop.png` và `popup-mobile.png`.

## Kết quả kiểm chứng ngày 03/12/2026

- Build production và TypeScript đạt; 45/45 kiểm thử backend đạt.
- Lint không có lỗi chặn; còn các cảnh báo style/CSS.
- Migration áp dụng và chạy lại an toàn trên database dùng một lần. Database dev local đã cập nhật tới migration 026.
- API kiểm chứng cảm xúc/đếm lượt/quyền riêng tư, thông báo gom nhóm và đúng người nhận (kể cả trả lời phản hồi), bình luận/ảnh/gắn thẻ/ẩn/tắt/phân trang, hai kiểu đăng lại và tham chiếu bản gốc.
- Edge desktop/mobile kiểm chứng popup, tiêu đề/ô nhập cố định, 7 cảm xúc và đồng bộ, trả lời/sửa/xóa, thích bình luận, Enter/Shift+Enter, ảnh, giữ bản nháp khi lỗi, chia sẻ/clipboard, đăng lại/hoàn tác và hết phiên.
- Hồi quy bộ soạn bài, kết nối/theo dõi và điều hướng server cũng đạt. Ảnh nghiệm thu dùng tài khoản/nội dung thử trong database tạm, không thêm dữ liệu mẫu vào database local.
