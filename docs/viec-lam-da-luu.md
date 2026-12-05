# Việc làm đã lưu

Mở `/career?tab=saved` từ tiện ích trên trang tìm việc hoặc thanh bên hồ sơ. Mỗi thẻ ở trang tìm việc có nút **Lưu việc làm / Bỏ lưu** và biểu tượng đánh dấu cùng trạng thái. Trang đã lưu có bộ lọc tất cả, mới lưu trong bảy ngày, đang tuyển; sắp xếp theo ngày lưu hoặc công ty; phân trang năm tin; xem chi tiết, ứng tuyển và bỏ lưu.

`/career?tab=saved&preview=1` hiển thị chín tin minh họa để xem đủ bố cục, không thay đổi danh sách đã lưu thật. Tin minh họa mở hộp thoại và không tạo lượt ứng tuyển. Tin thật dẫn đến chi tiết và biểu mẫu ứng tuyển hiện có; tin đóng tuyển không có nút ứng tuyển.

## Dữ liệu và chỉnh sửa

- Dấu lưu giữ trong trình duyệt, tách theo tài khoản hoặc khách; chưa đồng bộ giữa các thiết bị. Giữ nguyên khóa và mảng ID cũ `alumni-career-saved:v1:<accountId hoặc guest>`; ngày lưu được bổ sung ở khóa `:dates`. Tin cũ chưa có ngày hiển thị “Đã lưu trước đây”.
- ID của tin không còn được phép hiển thị vẫn được giữ, kèm thông báo số lượng; không tự xóa dữ liệu lưu cũ.
- Logic dùng chung: `apps/frontend/lib/viec-lam-da-luu.ts`.
- Bố cục và tương tác: `apps/frontend/app/(public)/career/viec-lam-da-luu.tsx`; kiểu dáng: `viec-lam-da-luu.css` cùng thư mục.
- Nội dung mẫu: `apps/frontend/lib/du-lieu-xem-thu-viec-lam.ts`. Tin thật tiếp tục quản lý qua luồng tuyển dụng đang có.

## Đồng bộ duyệt tài khoản

Trang `/account` khi chờ duyệt kiểm tra phiên mỗi năm giây lúc tab đang hiển thị, khi quay lại tab và qua nút **Kiểm tra trạng thái**. Khi API xác nhận quyền đã đổi, trang tự lấy lại dữ liệu và hiển thị thẻ được duyệt. Thành phần ở `apps/frontend/app/(public)/account/dong-bo-xet-duyet.tsx`; không sửa hồ sơ, mã thẻ hay dữ liệu xét duyệt.

## Kiểm tra

Ngày 26/11/2026, `npm.cmd run check` đạt lint, typecheck, test backend, build, audit và toàn bộ smoke trên database tạm. Trình duyệt đã thử lưu sáu tin, giữ sau khi tải lại, phân trang, sắp xếp, bỏ lưu và trạng thái rỗng; đã đối chiếu máy tính và điện thoại 390 px không tràn ngang. Log và ảnh ở `artifacts/saved-jobs/`.

Đã mở tài khoản chờ duyệt trên trình duyệt, duyệt bằng API quản trị ở database riêng và xác nhận tab tự hiện “Đã duyệt”, mã thẻ và liên kết hồ sơ; mở được hồ sơ nghề nghiệp bằng phiên đang có, không tải lại hay đăng nhập lại. Đã dọn stack kiểm thử sau khi xác minh.
