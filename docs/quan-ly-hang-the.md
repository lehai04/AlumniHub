# Quản lý và xét duyệt hạng thẻ Alumni

Vào **Admin → Nghiệp vụ → Quản lý hạng thẻ** (`/admin/card-tiers`). Chỉ Admin Alumni được đọc danh sách và ra quyết định. Tài khoản người duyệt nội dung dịch vụ không có quyền quản lý hạng thẻ.

## Quy trình

| Hạng | Điều kiện và cách cấp |
| --- | --- |
| VLU Alumni — Thành viên | Đối chiếu tốt nghiệp và cấp thẻ tại Hồ sơ và thẻ Alumni. |
| VLU Connect — Gắn kết | Chủ thẻ tự đề nghị từ Cộng đồng → Gắn kết và Đại sứ, kèm đóng góp và liên kết minh chứng HTTPS. Đơn vị Alumni xác nhận, Admin duyệt. |
| VLU Ambassador — Đại sứ | Một chủ thẻ khác đề cử theo mã Alumni, kèm minh chứng đóng góp nổi bật. Đơn vị Alumni xác nhận; sau khi Trường chấp thuận, Admin ghi căn cứ quyết định để duyệt. |

Không tự đề cử Đại sứ. Mỗi người có tối đa một hồ sơ chờ duyệt hoặc đang hiệu lực cho mỗi hạng. Có thể gửi hồ sơ mới sau khi bị từ chối hoặc kết thúc hạng. Không có ngưỡng điểm hay tự động nâng hạng; đóng góp cần được đối chiếu thực tế.

Trong từng hồ sơ, mở **Xác nhận đóng góp**, ghi đơn vị và kết quả đối chiếu. Sau đó hồ sơ chuyển sang **Chờ duyệt hạng**. Chọn **Duyệt hạng** hoặc **Từ chối**, bắt buộc ghi lý do. Với Đại sứ, bắt buộc thêm số quyết định, biên bản hoặc căn cứ chấp thuận của Trường. Đây là thao tác ghi nhận quyết định đã có; hệ thống không gửi văn bản hoặc thay thế quy trình chấp thuận của Trường.

## Rà soát và lịch sử

Sau khi duyệt hoặc xác nhận duy trì, mốc rà soát tiếp theo là 12 tháng. Hồ sơ đến hạn xuất hiện ở nhóm **Đến hạn rà soát**; không tự hết hiệu lực. Admin chọn **Xác nhận duy trì thêm 12 tháng** và ghi kết quả đối chiếu, hoặc **Kết thúc hạng** với lý do. Duy trì Đại sứ cũng cần căn cứ của Trường.

Thẻ luôn hiển thị hạng cao nhất còn hiệu lực: Đại sứ → Gắn kết → Thành viên. Kết thúc Đại sứ sẽ trở về Gắn kết nếu hạng Gắn kết vẫn còn; nếu không, trở về Thành viên. Họ tên và mã Alumni lấy từ hồ sơ thật, mã không đổi. Chức vụ CLB không tham gia tính hạng.

Mỗi quyết định lưu người xử lý từ phiên đăng nhập, thời gian, lý do, đơn vị/căn cứ của Trường khi có và mốc rà soát. Lịch sử không bị thay bằng quyết định mới. Khóa hàng và phiên bản hồ sơ chặn thao tác từ trang cũ hoặc hai quyết định đồng thời. Hồ sơ trước khi có nhật ký vẫn giữ các thông tin xét duyệt cũ và được bổ sung mốc nhắc rà soát.

Danh sách chủ thẻ có tìm kiếm theo tên/mã, lọc theo hạng hiện tại và phân trang 25 người. Người gửi và người được đề cử đều xem được tình trạng hồ sơ trong Cộng đồng. Đường dẫn Admin cộng đồng cũ `?tab=roles` chuyển đến trang quản lý mới.

## Cài đặt và kiểm tra

Migration mới: `db/migrations/023_card_tier_reviews.sql`. Dùng quy trình migration của dự án trước khi chạy phiên bản mới; `/ready` yêu cầu migration này. Không sửa migration đã áp dụng. Thay đổi này chưa triển khai hoặc chạy migration lên môi trường đang vận hành.

API đọc chủ thẻ: `GET /api/admin/card-tiers?q=...&tier=...&page=...`. API hồ sơ dùng lại `/api/admin/community/roles` và `PATCH /api/admin/community/roles/:id`; action gồm `confirm`, `approve`, `reject`, `renew`, `end`. Mọi quyết định cần `revision`, `note`; xác nhận cần `unit`; duyệt/duy trì Đại sứ cần `universityReference`.

Kiểm tra chuẩn: `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test`, `npm.cmd run build`. Sau build chạy `node scripts/kiem-tra-the-alumni.mjs` với Docker Desktop và Chrome. Script không đọc `.env`, tạo PostgreSQL tạm và áp dụng migration hai lần; kiểm tra từ giao diện qua proxy tới API và database. Bao gồm phân quyền, đề cử, chặn duyệt trước xác nhận, căn cứ Đại sứ, duy trì, hồ sơ quá hạn, tìm kiếm, lịch sử, cạnh tranh quyết định và thẻ trở về hạng phù hợp với mã không đổi. Kết quả và ảnh Admin ở `artifacts/alumni-card-review/`.

Sau khi đã build, có thể chạy riêng toàn bộ smoke test trên stack tạm bằng `node scripts/kiem-tra-toan-bo.mjs --smoke-only`. Chế độ này bỏ qua lint/typecheck/test/build/audit, dùng bản build hiện có; vẫn tạo database riêng, migration và seed hai lần rồi chạy cùng script luồng chính như `npm.cmd run test:smoke`.
