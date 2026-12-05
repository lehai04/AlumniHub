# Hồ sơ nghề nghiệp

Trang chính: `/career?tab=profile`, dành cho tài khoản đã được cấp thẻ Alumni. Khách có thể mở `/career?tab=profile&preview=1` để xem giao diện và thử sửa dữ liệu minh họa trong bộ nhớ trang; bản xem trước không ghi vào tài khoản.

## Chức năng

- Thanh điều hướng nghề nghiệp bên trái; các tab Thông tin chung, Kinh nghiệm, Học vấn, Kỹ năng, Dự án và Hoạt động. Trên điện thoại, thanh điều hướng và tab cuộn ngang riêng; phần nội dung chuyển thành một cột.
- Nút chỉnh sửa mở hộp thoại, kiểm tra dữ liệu trước khi lưu qua API. Có thể sửa toàn bộ hồ sơ hoặc từng mục. Họ tên, email, điện thoại, khoa và khóa mặc định lấy từ đăng ký; dữ liệu hồ sơ đã chỉnh được ưu tiên.
- Ảnh đại diện nhận JPG/PNG/WebP tối đa 2 MB, cắt giữa và nén JPEG 160 × 160 px trên trình duyệt. Backend kiểm tra loại ảnh, chữ ký và kích thước trước khi lưu. Ảnh chỉ nằm trong hồ sơ riêng, không thêm vào hồ sơ rút gọn của nhà tuyển dụng.
- Thẻ đầu hồ sơ dùng ảnh bìa bên trong, ảnh đại diện chồng lên mép dưới, huy hiệu thẻ Alumni và nút chỉnh sửa viền đỏ. Menu ba chấm mở quản lý CV hoặc đổi ảnh bìa. Banner tiêu đề lớn trước đây được thay bằng thẻ này; thông tin và các mục hồ sơ bên dưới giữ nguyên.
- **Thay đổi ảnh bìa** nhận JPG/PNG/WebP tối đa 2 MB, cắt giữa theo tỷ lệ 4:1 rồi nén JPEG 1280 × 320 px. Ảnh bìa lưu riêng trong JSON của hồ sơ, không ghi đè ảnh đại diện. Ảnh mặc định là `apps/frontend/public/images/viec-lam/anh-bia-ho-so-mac-dinh.jpg`. Bản xem trước chỉ đổi ảnh trong bộ nhớ trang; tài khoản thật lưu qua API.
- Vòng hoàn thiện tính từ năm nhóm: thông tin cá nhân, kinh nghiệm, học vấn, kỹ năng, dự án/hoạt động. Bấm từng nhóm để mở phần cần bổ sung; không đặt phần trăm giả cho hồ sơ thật.
- Quản lý tối đa 5 CV PDF × 5 MB theo cơ chế hiện có. Chọn CV, xem ở tab mới, tải xuống, thay tệp, đổi tên, thêm và xóa. Các bản CV đã ứng tuyển vẫn được giữ nguyên. Khách hoặc người khác không tải được CV riêng.
- Mục Chế độ tìm việc dùng thiết lập `looking` hiện có. Đây là quyền cho người có tin đang tuyển xem hồ sơ rút gọn, không phải đăng ký email thông báo việc làm.

## Dữ liệu và quyền riêng tư

Không thêm hoặc sửa migration. Những trường mới được lưu trong JSON hồ sơ hiện có. Khi biểu mẫu cũ chưa gửi trường mới, câu lệnh cập nhật gộp JSON để giữ nguyên trường đó. Các mục mở rộng và ảnh đại diện không được bổ sung vào dữ liệu công khai của ứng viên. LinkedIn chỉ chấp nhận HTTPS trên tên miền linkedin.com.

Backend xác thực tài khoản và vai trò trước mọi thao tác hồ sơ/CV. `?inline=1` chỉ đổi cách hiển thị PDF của chính chủ; không thay quyền đọc. Phiên mặc định và dữ liệu người dùng đang dùng không bị tạo lại hoặc reset.

## Tệp cần chỉnh

| Nội dung | Vị trí |
| --- | --- |
| Bố cục, tab, hộp thoại, ảnh và mức độ hoàn thiện | `apps/frontend/app/(public)/career/ho-so-nghe-nghiep.tsx` |
| Kiểu dáng và responsive | `apps/frontend/app/(public)/career/ho-so-nghe-nghiep.css` |
| Biểu mẫu lưu dữ liệu, dùng lại với giao diện cũ | `apps/frontend/app/(public)/career/bieu-mau-viec-lam.tsx` |
| Nhãn mục và dữ liệu minh họa | `apps/frontend/lib/ho-so-nghe-nghiep.ts` |
| Kiểm tra trường mở rộng, LinkedIn, ảnh | `apps/backend/src/ho-so-nghe-nghiep.ts` |
| Lưu hồ sơ và gộp dữ liệu | `apps/backend/src/viec-lam.ts` |
| Banner mặc định | `apps/frontend/public/images/viec-lam/anh-bia-ho-so-mac-dinh.jpg` |

Các bản sao trước khi sửa và log kiểm tra ở `artifacts/career-profile/`.

## Kiểm tra ngày 26/11/2026

Đã chạy `npm.cmd run check`: lint, typecheck, 10 bài test backend, build, audit và 13 nhóm smoke test trên database dùng một lần. Bổ sung kiểm tra lưu trường mới, giữ dữ liệu khi biểu mẫu cũ cập nhật, chặn LinkedIn/ảnh không hợp lệ, xem CV theo phiên và chặn người ngoài.

Đã thao tác thêm qua trình duyệt trên stack thử riêng: lưu dự án, mức hoàn thiện tăng 80% → 100%, đổi ảnh, tải PDF lên và xem lại sau khi tải lại trang. Đối chiếu API xác nhận nội dung dự án/ảnh đã lưu, byte PDF xem/tải đúng với tệp gửi lên và khách bị từ chối. Đã kiểm tra desktop và điện thoại 390 px; không tràn ngang. Dữ liệu thử không ghi vào database đang dùng.

Đợt thay thẻ đầu trang theo mẫu ảnh bìa: 11 test backend và toàn bộ 13 nhóm smoke test đạt. Ca mới kiểm tra ảnh bìa được lưu và còn nguyên khi biểu mẫu cũ cập nhật; giới hạn ảnh bìa tách khỏi giới hạn ảnh đại diện. Trên trình duyệt đã thử chọn ảnh bìa, xác nhận ảnh đầu ra 1280 × 320 px, menu ba chấm, mở chỉnh sửa và khung điện thoại 390 px không tràn ngang. Ảnh chụp, log và bản sao trước thay đổi ở `artifacts/profile-cover/`.
