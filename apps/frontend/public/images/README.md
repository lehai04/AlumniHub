# Thư mục ảnh giao diện

Thay ảnh tại đây để chỉnh ảnh mặc định của website. Tên thư mục và tệp dùng tiếng Việt không dấu, phân chia theo trang. Giữ nguyên tên và đuôi tệp khi thay ảnh, sau đó build và triển khai lại ứng dụng.

Ví dụ: `trang-chu/banner-chinh.jpg` được truy cập trên website bằng `/images/trang-chu/banner-chinh.jpg`.

| Tệp                                       | Vị trí sử dụng                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------ |
| `thuong-hieu/logo-van-lang.png`           | Logo chung, đăng nhập, quản trị và logo doanh nghiệp mặc định                              |
| `thuong-hieu/bieu-tuong-tab.svg`          | Biểu tượng tab trình duyệt                                                                 |
| `trang-chu/banner-chinh.jpg`              | Banner đầu trang chủ                                                                       |
| `trang-chu/anh-muc-su-kien.jpg`           | Ảnh mục sự kiện trang chủ khi chưa có ảnh sự kiện riêng                                    |
| `trang-chu/anh-gioi-thieu-viec-lam.jpg`   | Ảnh giới thiệu việc làm trên trang chủ                                                     |
| `trang-chu/co-hoi-nghe-nghiep-01.jpg`     | Thẻ cơ hội nghề nghiệp thứ 1                                                               |
| `trang-chu/co-hoi-nghe-nghiep-02.jpg`     | Thẻ cơ hội nghề nghiệp thứ 2                                                               |
| `trang-chu/co-hoi-nghe-nghiep-03.png`     | Thẻ cơ hội nghề nghiệp thứ 3                                                               |
| `trang-chu/co-hoi-nghe-nghiep-04.jpg`     | Thẻ cơ hội nghề nghiệp thứ 4                                                               |
| `tin-tuc/banner-tin-tuc.png`              | Banner danh sách tin tức                                                                   |
| `tin-tuc/anh-cong-dong-alumni.jpg`        | Ảnh tin thuộc nhóm cộng đồng; ảnh chia sẻ mạng xã hội mặc định                             |
| `tin-tuc/anh-hoi-thao-alumni.jpg`         | Ảnh tin thuộc nhóm thể thao                                                                |
| `tin-tuc/anh-bai-viet-mac-dinh.jpg`       | Ảnh bài tin khi chưa có ảnh riêng                                                          |
| `su-kien/banner-hoi-thao.jpg`             | Banner danh sách sự kiện; ảnh thẻ sự kiện thể thao mặc định                                |
| `su-kien/banner-su-kien-thiet-ke.png`     | Banner dự phòng trong cấu hình trang sự kiện                                               |
| `su-kien/anh-hoi-nghi-workshop.jpg`       | Ảnh thẻ sự kiện hội nghị/workshop mặc định                                                 |
| `su-kien/anh-ket-noi-cong-dong.jpg`       | Ảnh thẻ sự kiện kết nối/cộng đồng mặc định                                                 |
| `su-kien/anh-chi-tiet-mac-dinh.jpg`       | Ảnh trang chi tiết sự kiện khi chưa có ảnh riêng                                           |
| `viec-lam/banner-viec-lam.jpg`            | Banner trang việc làm                                                                      |
| `viec-lam/anh-bia-ho-so-mac-dinh.jpg`     | Ảnh bìa hồ sơ nghề nghiệp khi chưa tải ảnh cá nhân                                         |
| `cong-dong/anh-bia-ho-so.jpg`             | Ảnh bìa thẻ hồ sơ bên trái bảng tin Cộng đồng                                              |
| `cong-dong/banner-cong-dong-van-lang.jpg` | Ảnh khuôn viên ở banner đầu trang Cộng đồng; chữ và nút chỉnh trong `community-banner.tsx` |
| `cong-dong/banner-tim-cuu-sinh-vien.jpg`  | Banner trang Tìm cựu sinh viên                                                             |
| `dung-chung/banner-van-lang.jpg`          | Ảnh banner dự phòng cho các trang chưa có ảnh riêng                                        |
| `cong-dong/anh-bia-the-thanh-vien.jpg`    | Ảnh bìa mặc định các thẻ thành viên trong trang Tìm cựu sinh viên                          |
| `cong-dong/anh-bia-trang-ho-so.jpg`       | Ảnh bìa trang chi tiết thành viên khi họ chưa cập nhật ảnh bìa nghề nghiệp                 |
| `dung-chung/hoa-tiet-nen-danh-sach.svg`   | Họa tiết nền trang danh sách                                                               |

## Lưu ý khi thay ảnh

- Ảnh đã tải lên và công bố trong CMS hoặc ảnh cá nhân đã lưu được ưu tiên hơn ảnh mặc định ở đây. Xem `docs/THAY-ANH.md` để xác định màn quản trị tương ứng.
- Các vị trí trang chủ có tệp riêng để bạn thay từng ảnh độc lập, dù hình ban đầu có thể giống nhau.
- Banner nên rộng ít nhất 1440 px; ảnh thẻ nên rộng ít nhất 800 px. Giữ tỷ lệ ảnh tương tự ảnh cũ để tránh cắt nội dung. Logo nên là PNG nền trong suốt.
- Chỉ đặt ảnh công khai vào thư mục này: mọi tệp bên trong đều có thể được truy cập bằng URL.
- Thư mục `public/assets` cũ được giữ để tương thích với đường dẫn cũ và script tạo dữ liệu mẫu. Các ảnh mặc định của giao diện đã chuyển sang `public/images`; hãy chỉnh ảnh tại đây.
- Nguồn ảnh ban đầu được ghi trong `docs/THAY-ANH.md`.
