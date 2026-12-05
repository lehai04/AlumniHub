# Đồng hành & Tài trợ

Trang công khai: `/giving`. Cựu sinh viên xem đăng ký, hướng dẫn chuyển khoản và điểm tại `/giving/mine`. Khoa/Trường đăng nhập ở `/unit/login`, đăng bài và quản lý danh sách tài trợ ở `/giving/manage`. Admin kiểm duyệt và phân quyền đơn vị tại `/admin/giving`.

## Giao diện Khoa/Trường

Khoa/Trường sử dụng cùng giao diện website Alumni: đầu trang, menu Tin tức, Sự kiện, Việc làm, Cộng đồng, Dịch vụ, Thẻ Alumni và chân trang. Góc phải hiển thị tên đơn vị. Trong trang đăng nhập có hai lựa chọn Cựu sinh viên và Đơn vị Khoa/Trường.

Khi đơn vị chọn **Đồng hành & Tài trợ**, hệ thống chuyển đến `/giving/manage`, gồm hai mục:

- **Chương trình kêu gọi:** tạo bản nháp, cập nhật nội dung, đính kèm PDF, gửi Admin kiểm duyệt và kết thúc tiếp nhận.
- **Danh sách tài trợ:** chọn chương trình, tìm theo người/tổ chức, lọc trạng thái và loại đóng góp. Mỗi đăng ký hiển thị người tài trợ, tổ chức/liên hệ, tiền hoặc hiện vật và trạng thái có màu riêng. Khoản tiền đã nhận hiển thị số thực nhận cùng số đăng ký để đối chiếu; hiện vật hiển thị nội dung đăng ký và biên nhận khi đã bàn giao. Mở **Đối soát & Xác nhận tiếp nhận** để kiểm tra, nhập căn cứ và xác nhận. Đơn vị chỉ xem các đăng ký thuộc chương trình của mình.

Phần tổng quan thống kê toàn bộ đăng ký của chương trình, số chờ đối soát, tiền thực nhận và số lượt hiện vật đã nhận; các bộ lọc áp dụng cho danh sách phía dưới. Hiện vật không tự quy đổi thành tiền. Trạng thái gồm Đã đăng ký (xanh dương), Chờ đối soát (vàng), Đã tiếp nhận (xanh lá) và Đã hủy (xám).

Liên kết **Khám phá chương trình** mở danh sách công khai với `?view=explore`. Đơn vị có thể xem các trang website khác như cựu sinh viên; quyền đăng ký tài trợ và các tương tác Alumni vẫn yêu cầu tài khoản cựu sinh viên đã xác minh.

Phiên đơn vị dùng cookie `alumni_unit_session`, tách biệt cookie Alumni và Admin. Đăng nhập đơn vị xóa phiên Alumni hiện có; đăng nhập Alumni xóa phiên đơn vị hiện có để thanh tài khoản và quyền thao tác luôn khớp. Đăng nhập Admin vẫn giữ phiên riêng. Phiên đơn vị chỉ dùng các API `/api/unit/giving/*`, không cấp quyền quản trị. Không cần migration mới cho thay đổi giao diện này.

## Phân quyền

Admin cấp mã tài khoản đại diện và tên Khoa/Trường trong mục **Cấp quyền đại diện Khoa/Trường**. Mã được hiển thị khi người dùng chưa có quyền hoặc trong phần phân quyền của Admin. Trên local, tài khoản reviewer hiện tại có mã `local:reviewer`; trên môi trường dùng secure cookies là `staff:reviewer`. Không cấp quyền cho đơn vị chỉ dựa trên tên hoặc đuôi email.

Tài khoản thử nghiệm `reviewer` đăng nhập qua `/unit/login` bằng mật khẩu đã cấu hình. Mỗi tài khoản chỉ tạo và quản lý chương trình thuộc đơn vị được cấp quyền. Admin quản lý mọi chương trình và kiểm duyệt bài. Việc khóa quyền đơn vị có hiệu lực cho các yêu cầu quản lý tiếp theo. Luồng xác thực Microsoft 365 chưa được tích hợp; cần cấu hình ứng dụng Entra ID do VLU cung cấp trước khi bổ sung SSO và tài khoản đại diện riêng cho các đơn vị. Không sử dụng chung tài khoản reviewer giữa nhiều khoa trong vận hành thực tế.

## Chương trình và hồ sơ

1. Chọn đơn vị, nhập mục đích, nhu cầu, hạn tiếp nhận, mục tiêu nếu có, thông tin ngân hàng và liên hệ; lưu bản nháp.
2. Tải lên từ 1 đến 5 PDF, mỗi file không quá 10 MiB (10.485.760 byte). Kiểm tra phần mở rộng, MIME, đầu PDF và dấu kết thúc. Tài liệu được lưu trong PostgreSQL, đi cùng cơ chế sao lưu database hiện tại; không cần cấu hình kho tệp riêng cho module này.

   Giao diện hiển thị 5 dòng tài liệu, bộ đếm và trạng thái tải lên. Dòng đầu là bắt buộc, các dòng còn lại tùy chọn. Chọn **Tải lên** rồi chọn file để tải trực tiếp. File đã tải có tên, dung lượng và các thao tác **Xem**, **Thay thế**, **Xóa**. Thay thế cập nhật trong cùng giao dịch, dùng lại mã tài liệu và không tăng số file; file không hợp lệ hoặc cập nhật thất bại giữ nguyên file cũ. Có thể thay thế khi đã đủ 5 tài liệu. Xem mở PDF trong tab mới; đường dẫn tải xuống thông thường vẫn được giữ. Không nhận file Word, Excel hoặc PowerPoint.
3. Gửi kiểm duyệt. Nội dung và tài liệu được khóa khi chờ duyệt; bản nháp và tài liệu chưa được công bố chỉ Admin hoặc đơn vị chủ quản được đọc.
4. Admin xem nội dung, ngân hàng, liên hệ và hồ sơ rồi công khai hoặc trả lại kèm lý do. Khi trả lại, đơn vị chỉnh sửa và gửi duyệt lại. Kiểm tra revision ngăn việc duyệt nhầm phiên bản cũ.
5. Chương trình được công khai mới xuất hiện trên `/giving`. Đơn vị hoặc Admin có thể kết thúc tiếp nhận. Hết hạn tính theo múi giờ Việt Nam cũng ngừng đăng ký mới; vẫn có thể đối soát đăng ký cũ.

MVP khóa sửa bài sau khi công bố; muốn thay nội dung đã duyệt cần bổ sung quy trình phiên bản riêng. Lưu nội dung trước khi tải hoặc xóa tài liệu vì các thao tác này cập nhật revision và tải lại dữ liệu biểu mẫu.

## Đăng ký và điểm

- Tài khoản Alumni đã xác minh đăng ký tiền hoặc hiện vật. Mỗi tài khoản tối đa một đăng ký cho một chương trình; đăng ký đã hủy vẫn được giữ lại để đối chiếu.
- Đăng ký chưa được cộng điểm. Người đóng góp nhận mã UUID để ghi trong nội dung chuyển khoản `VLU <mã tài trợ>`; tài trợ hiện vật liên hệ đơn vị để bàn giao.
- Cựu sinh viên báo đã chuyển tiền/bàn giao thì trạng thái thành **Chờ đối soát**, chưa cộng điểm.
- Đơn vị hoặc Admin nhập số tiền thực nhận (đối với tiền), căn cứ đối soát/biên nhận, xác nhận đã kiểm tra rồi tiếp nhận. Hệ thống ghi nhận trạng thái, người xác nhận, thời gian và **+50 điểm** trong cùng giao dịch.
- Khóa hàng và hai ràng buộc UNIQUE ở sổ điểm ngăn cộng trùng khi nhấn lại hoặc hai người cùng xác nhận. Khoản đã tiếp nhận không được hủy hoặc sửa bằng API hiện tại.
- Tiến độ công khai chỉ tính tiền thực nhận; hiện vật được ghi nhận số lượt tiếp nhận nhưng không tự quy đổi thành tiền. Điểm tài trợ hiện có ở `/giving/mine`, chưa tự thay đổi hạng thẻ và chưa bao gồm điểm sự kiện/thể thao.
- Người đăng ký có thể cho phép công khai tên khi tri ân. MVP lưu lựa chọn; chưa xuất bản danh sách tri ân. Liên hệ người tài trợ và ghi chú đối soát chỉ người đó, đơn vị chủ quản và Admin được xem.

## Cập nhật và kiểm thử

Thêm migration `029_giving.sql`; không sửa các migration trước. `npm.cmd run dev` tự áp dụng migration trên database dev loopback theo quy trình hiện tại. Không tự chạy migration lên môi trường đang vận hành.

```powershell
npm.cmd run typecheck
npm.cmd test
$env:ALUMNI_CHECK='true'
npm.cmd run build
node scripts/kiem-tra-toan-bo.mjs --smoke-only --giving
```

Lệnh cuối tạo PostgreSQL tạm, chạy lại migration và seed hai lần rồi kiểm thử trình duyệt/API: quyền đơn vị, duyệt/trả lại bài, hồ sơ riêng tư, giới hạn 5 PDF khi upload đồng thời, đăng ký và đối soát, đúng 50 điểm khi xác nhận đồng thời, số tiền thực nhận, khóa quyền đơn vị, giao diện desktop/mobile. Không đọc `.env` hoặc thay dữ liệu đang dùng. Ảnh kiểm tra nằm ở `output/giving/`.
