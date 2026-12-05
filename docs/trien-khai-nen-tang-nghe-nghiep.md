# Phân hệ nghề nghiệp: theo dõi triển khai

Kết quả hiện tại, API, route, phân quyền, migration, kiểm thử và giới hạn được bàn giao tại [nen-tang-nghe-nghiep.md](nen-tang-nghe-nghiep.md). Checklist kế hoạch gốc bên dưới không phải kết quả nghiệm thu.

Đặc tả nguồn: yêu cầu người dùng ngày 27/11/2026, 27 phần. Tích hợp Next.js 16, backend Node/TypeScript, PostgreSQL hiện tại. Không thay cơ chế đăng nhập hoặc các phân hệ khác.

## Thay đổi phạm vi đã được xác nhận

Người dùng đã bỏ nhánh doanh nghiệp trên toàn hệ thống: CSV đủ điều kiện đăng tuyển, nhập tên đơn vị trực tiếp trên tin, Admin kiểm duyệt. Không triển khai trang doanh nghiệp, theo dõi doanh nghiệp hoặc quyền đại diện. Các mục doanh nghiệp trong kế hoạch cũ bên dưới đã được thay thế; xem [phạm vi và kết quả mới](trien-khai-cong-dong.md).

## Kế hoạch gốc để đối chiếu

- [ ] Migration bổ sung doanh nghiệp, đại diện, kiểm duyệt, lưu tin, lịch sử, phỏng vấn, báo cáo, thông báo và audit.
- [ ] API phân quyền và các chuyển trạng thái có transaction.
- [ ] Tìm kiếm nhiều điều kiện, URL, phân trang và danh mục quản trị.
- [ ] Lưu tin trên database; hồ sơ/CV và đồng ý chia sẻ khi ứng tuyển.
- [ ] Trang doanh nghiệp, theo dõi, đăng ký quyền tuyển dụng.
- [ ] Luồng gửi duyệt, kiểm duyệt và quản lý tin.
- [ ] Quản lý ứng viên, ghi chú riêng, lịch sử và phỏng vấn.
- [ ] Thông báo trong ứng dụng; outbox email không giả lập đã gửi.
- [ ] Giao diện quản trị và thống kê dựa trên dữ liệu thật.
- [ ] Kiểm thử PostgreSQL thật trong database riêng, API, desktop/mobile.
- [ ] Tài liệu API, route, phân quyền, triển khai và các tích hợp bên ngoài còn thiếu.

Chưa chạy migration trên database người dùng. Không seed dữ liệu giả vào production. Các tin cũ được giữ nguyên bản ghi và snapshot, chuyển vào hàng chờ duyệt khi áp dụng migration; quản trị viên cần xét duyệt, không tự xác thực doanh nghiệp.
