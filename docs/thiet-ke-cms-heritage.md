# CMS Alumni Hub — Mẫu Văn Lang

Tham chiếu người dùng chọn: https://saudaihoc.vlu.edu.vn/cms/admin/event-registrations, xem trực tiếp ngày 03/12/2026. Chỉ sử dụng đặc điểm giao diện; không sao chép dữ liệu đăng ký, tài khoản hoặc nội dung riêng từ hệ thống tham chiếu.

## Giao diện chung

- Sidebar navy `#20243f`, logo đỏ trên nền trắng, mục hiện tại màu đỏ `#d31338`.
- Khu làm việc sáng `#f7f8fb`, bảng trắng, viền nhẹ và góc bo 16px.
- Font sans-serif sẵn có IBM Plex Sans, tiêu đề rõ nét. CMS không dùng tiêu đề serif hoặc hero ảnh trang tổng quan.
- Thanh trên có tên Trường Đại học Văn Lang, nhãn CMS và liên kết xem website; vai trò và đăng xuất nằm cuối sidebar.
- Các nhóm nghiệp vụ và quyền truy cập giữ nguyên theo Alumni Hub.

## Danh sách đăng ký sự kiện

Trang theo cấu trúc mẫu: tiêu đề sự kiện và liên kết xem trang công khai; một khung trắng chứa tiêu đề danh sách/số lượng, Tải lại, Xuất Excel, tìm kiếm, bộ lọc và bảng/phân trang.

Tìm theo họ tên, mã Alumni, email, điện thoại và thông tin người đi cùng. Nhấn Tìm hoặc Enter để áp dụng. Bộ lọc người đi cùng và ngày đăng ký dùng dữ liệu thực; không thêm trường Ngành/Buổi/Trạng thái của hệ thống khác khi Alumni Hub chưa thu thập các trường đó. Thông tin khách được mở trong khung chi tiết. Số lượt đăng ký, tổng người tham dự và số khách vẫn hiển thị dưới bảng.

Xuất Excel tiếp tục xuất toàn bộ đăng ký của sự kiện; nút không ghi “theo bộ lọc”. Tải lại và tự cập nhật 15 giây giữ nguyên. Các trang khác vẫn dùng tìm kiếm tức thời như trước; tùy chọn bộ lọc và tìm bằng nút chỉ bật ở danh sách đăng ký.

## Mã nguồn

- `apps/frontend/app/admin/mau-cms-van-lang.css`: khung nhận diện theo mẫu.
- `apps/frontend/app/admin/bang-quan-tri.tsx`: tìm kiếm, bộ lọc, bảng, phân trang và khung chi tiết dùng chung.
- `apps/frontend/app/admin/events/[slug]/registrations/`: bố cục và dữ liệu trang đăng ký.

Thiết kế Modern University Heritage trước đó được điều chỉnh theo mẫu CMS cụ thể do người dùng lựa chọn. Chỉ thay khu vực quản trị; không thay màu/bố cục website công khai.
