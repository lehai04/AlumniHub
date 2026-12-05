# Thay ảnh giao diện Alumni Hub

Ảnh mặc định tập trung tại `apps/frontend/public/images/`, chia theo từng trang và đặt tên tiếng Việt không dấu. Xem [danh sách tệp và vị trí hiển thị](../apps/frontend/public/images/README.md) để thay đúng ảnh. Các ảnh trang chủ có tệp riêng để chỉnh độc lập từng vị trí.

Ảnh tải lên và **Công bố** trong CMS được ưu tiên hơn ảnh mặc định trong mã nguồn. Ảnh minh họa không thay đổi tiêu đề, thời gian, địa điểm hay số chỗ của dữ liệu thật. Mỗi ảnh CMS nhận JPG, PNG hoặc WebP tối đa 2 MB.

| Vị trí trên giao diện | Thay trong CMS | Ảnh mặc định khi chưa tải lên |
| --- | --- | --- |
| Logo Văn Lang trên tất cả trang, đăng nhập/đăng ký và quản trị | Thay trực tiếp tệp, giữ nguyên tên | `public/images/thuong-hieu/logo-van-lang.png` — hiển thị qua thành phần chung `app/components/nhan-dien-thuong-hieu.tsx` |
| Huy hiệu VLU trên tab trình duyệt | Thay trực tiếp tệp | `public/images/thuong-hieu/bieu-tuong-tab.svg` — dùng huy hiệu lấy từ cùng logo bạn cung cấp |
| Banner collage trang chủ | `/admin/homepage` → **Ảnh đầu trang** | `public/images/trang-chu/banner-chinh.jpg` |
| Ảnh lớn mục sự kiện trang chủ | Ưu tiên ảnh từng sự kiện; nếu chưa có, dùng `/admin/homepage` → **Ảnh mục sự kiện** | `public/images/trang-chu/anh-muc-su-kien.jpg` |
| Bốn thẻ cơ hội nghề nghiệp | `/admin/homepage` → **Ảnh cơ hội nghề nghiệp 1–4**; các trường **Cơ hội 1–4** chỉnh tiêu đề, mô tả và đường dẫn | Tập trung trong `lib/noi-dung-trang-chu.ts`, biến `homepageImageDefaults` |
| Banner trang Tin tức, gồm cả danh sách phân trang | `/admin/pages/news` → **Chọn ảnh** | `public/images/tin-tuc/banner-tin-tuc.png` |
| Banner danh sách Sự kiện | `/admin/pages/events` → **Chọn ảnh**, lưu và công bố | `public/images/su-kien/banner-hoi-thao.jpg` |
| Banner trang Việc làm | `/admin/pages/career` → **Chọn ảnh**, lưu rồi công bố | `public/images/viec-lam/banner-viec-lam.jpg` |
| Ảnh tin ở trang chủ, tin nổi bật, danh sách, chi tiết và tin gần đây | `/admin/news` → **Chỉnh nội dung, ảnh và link bài tin** | `lib/tin-tuc.ts`, hàm `newsImage` và danh mục `covers` |
| Ảnh sự kiện ở trang chủ, danh sách, đề xuất và chi tiết | `/admin/events` → **Chỉnh nội dung, ảnh và link sự kiện** | `public/images/tin-tuc/anh-hoi-thao-alumni.jpg` hoặc `alumni-community.jpg` |

Các đường dẫn tệp trong bảng tính từ `apps/frontend/`. Thẻ nghề nghiệp là nội dung giới thiệu do Admin biên tập; danh sách tin tuyển dụng có quyền truy cập riêng vẫn ở Career Hub.

## Cách lưu

1. Đăng nhập quản trị và mở đúng màn trong bảng.
2. Chọn ảnh, chỉnh mô tả ảnh nếu có rồi bấm **Lưu bản nháp**.
3. Bấm **Công bố**, sau đó tải lại trang công khai.

Nếu sửa ảnh mặc định bằng tệp trên máy, giữ nguyên tên và build lại ứng dụng. Logo nên là PNG nền trong suốt, giữ đúng tỷ lệ; banner nên rộng ít nhất 1440 px, thẻ tin và nghề nghiệp nên rộng ít nhất 800 px. Ảnh poster sự kiện hiển thị đầy đủ nội dung, không cắt theo khung của banner danh sách.

## Nguồn ảnh minh họa

- `alumni-sports.jpg`, `alumni-speaker.jpg`, `alumni-community.jpg`: VLU Alumni Association trong bài [Hội thao Cựu sinh viên 2024](https://www.vlu.edu.vn/news/hoi-thao-cuu-sinh-vien-2024-ket-noi-the-he-kien-tao-tuong-lai) trên website Văn Lang.
- `career-office.jpg`: [ảnh văn phòng của phyo min trên Unsplash](https://unsplash.com/photos/two-men-working-on-computers-in-an-office-VBCHfGtH79s).
- `career-campus.jpg`: ảnh khuôn viên từ [website chính thức Văn Lang](https://www.vlu.edu.vn/news/thong-bao-tuyen-sinh-lien-thong-trinh-do-cao-dang-len-dai-hoc-nam-2025-1).
- Thư mục `assets/figma/`: ảnh đã tải từ thiết kế Figma bạn cung cấp; logo lấy từ ảnh bạn gửi trong chat.

Tất cả ảnh mặc định đang dùng đều được lưu trong dự án, không phụ thuộc URL ảnh tạm của Figma.


## Trang sự kiện mới

- `/events`: banner có nút chuyển, bốn sự kiện nổi bật, ba đề xuất khác và ba lịch sắp tới. `/events?catalog=1` xem toàn bộ; tab lịch nhóm theo tháng. Tìm kiếm hỗ trợ không dấu.
- Ảnh từng thẻ: vào `/admin/events`, chỉnh ảnh của sự kiện rồi công bố. Ảnh đã tải lên luôn được giữ và ưu tiên; giao diện không tự sửa bản ghi hay ngày tổ chức.
- Ảnh mặc định khi chưa có ảnh riêng nằm trong `apps/frontend/public/images/su-kien/`: `banner-hoi-thao.jpg` (thể thao), `anh-hoi-nghi-workshop.jpg` (hội nghị/workshop), `anh-ket-noi-cong-dong.jpg` (kết nối/cộng đồng). Quy tắc chọn nằm trong `apps/frontend/app/(public)/events/trinh-bay-su-kien.ts`.
- `events-athletics.jpg`: ảnh minh họa từ [Hội thao cựu sinh viên Văn Lang 2023](https://www.vlu.edu.vn/news/alumni-compete-at-the-2023-van-lang-alumni-games), ảnh Minh Trí. Đây là ảnh minh họa, không xác nhận lịch sự kiện đang hiển thị.
- Tiêu đề, mô tả, ảnh và nút banner đầu chỉnh ở `/admin/pages/events`; các banner tiếp theo lấy tối đa ba sự kiện sắp tới. Trang chi tiết và đăng ký vẫn dùng API hiện có.
