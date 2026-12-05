# Bắt đầu đọc và sửa code

Chạy lệnh trong thư mục `alumni-hub`. Bắt đầu bằng `npm.cmd run dev`; mở website ở `http://localhost:8080`. Khi website đã chạy, dùng terminal thứ hai chạy `npm.cmd run admin` để mở quản trị. Nếu phiên chạy cũ được mở trước khi đổi tên file, dừng bằng Ctrl+C trong terminal của phiên đó rồi chạy lại.

## Tìm file theo việc muốn sửa

Các đường dẫn bên dưới tính từ `alumni-hub/`.

| Muốn sửa | File nên mở |
| --- | --- |
| Thứ tự các phần trên trang chủ | `apps/frontend/app/(public)/page.tsx` |
| Màu, khoảng cách, kích thước trên trang chủ | `apps/frontend/app/(public)/giao-dien-trang-chu.css` |
| Tiêu đề và nội dung mặc định trang chủ | `apps/frontend/lib/noi-dung-trang-chu.ts` |
| Thẻ sự kiện, bài tin trên trang chủ | `apps/frontend/app/(public)/the-noi-dung-trang-chu.tsx` |
| Banner dùng chung các trang | `apps/frontend/app/(public)/banner-gioi-thieu.tsx` và `.css` cùng tên |
| Menu website | `apps/frontend/app/(public)/dieu-huong-cong-khai.tsx` |
| Danh mục tên trang, liên kết menu | `apps/frontend/lib/danh-muc-trang-cong-khai.ts` |
| Logo và tên thương hiệu | `apps/frontend/app/components/nhan-dien-thuong-hieu.tsx` |
| Phông chữ, màu chung | `apps/frontend/app/giao-dien-co-ban.css` |
| Trang danh sách tin tức | `apps/frontend/app/(public)/news/page.tsx` |
| Giao diện đọc một bài tin | `apps/frontend/app/(public)/news/[slug]/hien-thi-bai-tin.tsx` |
| Bộ lọc và nhãn tin tức | `apps/frontend/lib/danh-muc-tin-tuc.ts` |
| Trình biên tập bài tin trong Admin | `apps/frontend/app/admin/news/bien-tap-tin-tuc.tsx` |
| Danh sách sự kiện | `apps/frontend/app/(public)/events/page.tsx` |
| Hộp thoại đăng ký sự kiện | `apps/frontend/app/(public)/events/[slug]/hop-thoai-dang-ky.tsx` |
| Quy tắc đăng ký, hủy và số chỗ | `apps/backend/src/su-kien.ts` |
| Xuất danh sách tham dự ra Excel | `apps/backend/src/xuat-danh-sach-su-kien.ts` |
| Biểu mẫu đăng nhập | `apps/frontend/app/components/bieu-mau-dang-nhap.tsx` |
| Biểu mẫu đăng ký hồ sơ Alumni | `apps/frontend/app/(public)/account/bieu-mau-ho-so.tsx` |
| Xét duyệt hồ sơ, cấp thẻ ở backend | `apps/backend/src/ho-so-dang-ky.ts` |
| Hiển thị thẻ của tài khoản | `apps/frontend/app/(public)/alumni-card/the-cua-toi.tsx` |
| Luồng đăng tin tuyển dụng theo bước | `apps/frontend/app/(public)/career/cac-buoc-dang-tuyen.tsx` |
| Hồ sơ nghề nghiệp | `apps/frontend/app/(public)/career/ho-so-nghe-nghiep.tsx` |
| Chi tiết công việc | `apps/frontend/app/(public)/career/hien-thi-tin-tuyen-dung.tsx` |
| Tìm người theo khoa/khóa | `apps/frontend/app/(public)/community/danh-ba-thanh-vien.tsx` |
| Soạn bài cộng đồng | `apps/frontend/app/(public)/community/soan-bai-cong-dong.tsx` |
| Hiển thị bài cộng đồng | `apps/frontend/app/(public)/community/the-bai-viet.tsx` |
| Ô chọn tỉnh/thành và phường/xã | `apps/frontend/app/components/o-chon-dia-diem.tsx` |
| Nguồn và kiểm tra danh mục địa điểm | `apps/backend/src/danh-muc-dia-diem.ts` |
| Gọi API từ Next.js | `apps/frontend/lib/ket-noi-may-chu.ts` |
| Gửi thay đổi từ biểu mẫu | `apps/frontend/lib/gui-thay-doi-du-lieu.ts` |
| Khởi động máy chủ API | `apps/backend/src/khoi-dong-may-chu.ts` |
| Định tuyến API và quyền truy cập | `apps/backend/src/may-chu-http.ts` |
| Kết nối PostgreSQL | `apps/backend/src/co-so-du-lieu.ts` |
| Lệnh chạy website local | `scripts/chay-phat-trien.mjs` |
| Lệnh chạy Admin local | `scripts/chay-quan-tri.mjs` |

## Cách lần theo một chức năng

Ví dụ với trang chủ:

1. Mở `apps/frontend/app/(public)/page.tsx`. Đọc chú thích đầu file để biết vai trò và nơi sửa giao diện.
2. Các dòng `import` cho biết trang dùng file dữ liệu và thành phần nào. Giữ Ctrl rồi bấm vào đường dẫn để mở trong VS Code.
3. Đoạn trước `return` chuẩn bị dữ liệu: lấy nội dung CMS, chọn sự kiện sắp diễn ra, lọc bài có nhãn “Câu chuyện Alumni”.
4. Phần `return (...)` là bố cục hiển thị. `className` chỉ tới các quy tắc CSS; `href` là đường dẫn khi bấm.
5. Muốn sửa màu hoặc khoảng cách, tìm tên class trong `giao-dien-trang-chu.css`. Muốn sửa nội dung đã công bố, vào Admin thay vì chỉ thay giá trị mặc định trong code.

Một luồng dữ liệu thường đi như sau:

```text
Trang / biểu mẫu (.tsx)
  → hàm gọi API trong frontend/lib
  → app/api/[...path]/route.ts chuyển tiếp đến backend
  → backend/src/may-chu-http.ts hoặc dinh-tuyen-cong-dong.ts
  → file nghiệp vụ (su-kien.ts, viec-lam.ts, cong-dong.ts…)
  → PostgreSQL
```

Các trang lấy dữ liệu ở máy chủ có thể gọi backend trực tiếp qua `ket-noi-may-chu.ts`; yêu cầu từ trình duyệt đi qua `/api`. Quyền truy cập vẫn được kiểm tra ở backend.

## Ý nghĩa các đuôi file và chú thích

| Dấu hiệu | Cách đọc |
| --- | --- |
| `.tsx` | Thành phần giao diện; phần `return` thường là nội dung hiển thị |
| `.ts` | Logic, kiểu dữ liệu, API hoặc tiện ích |
| `.css` | Màu, khoảng cách, bố cục và giao diện trên điện thoại |
| `.mjs` | Công cụ chạy bằng Node.js, thường được gọi qua lệnh npm |
| `.test.ts` | Kiểm thử hành vi, chạy bằng `npm.cmd test` |
| `.sh` | Lệnh triển khai trên môi trường có Bash |
| `VAI TRÒ` / `HƯỚNG DẪN SỬA` | Chú thích đầu file giải thích file dùng để làm gì |
| `// ...` | Ghi chú cho đoạn logic kế tiếp |
| `export` | Hàm, kiểu dữ liệu hoặc thành phần có thể được file khác sử dụng |
| `"use client"` | Thành phần cần chạy trong trình duyệt, ví dụ dùng state hoặc xử lý nút bấm |

Tên hàm, biến, trường API, tên bảng/cột và class CSS giữ theo giao thức hiện có. Bạn có thể sửa giao diện mà không phải đổi các tên này.

## Các tên giữ theo quy ước hệ thống

- `page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `robots.ts`, `sitemap.ts`: Next.js dựa vào đúng tên này để tìm trang và chức năng.
- `package.json`, `package-lock.json`, `tsconfig*.json`, `next.config.mjs`, `Dockerfile`, cấu hình Compose và `AGENTS.md`: các công cụ đọc theo quy ước hiện có. File JSON không nhận chú thích, vì vậy hướng dẫn nằm ở tài liệu này.
- Thư mục `career`, `news`, `events`, `community`… dưới `app`: tên thư mục quyết định URL đang sử dụng.
- `db/migrations/*.sql`: database đã lưu tên và mã băm của migration; đổi tên hoặc thêm chú thích vào SQL cũ sẽ làm sai lịch sử migration.
- `reference/legacy`: bản tham chiếu cũ được giữ để đối chiếu, không phải ứng dụng đang chạy.
- Ảnh, phông chữ, giấy phép và tệp sinh trong `node_modules`, `.next`, `dist`, `artifacts`: giữ tài nguyên và đường dẫn mà CMS/công cụ đang dùng; chỉ sửa mã nguồn ứng dụng.

[Bảng đầy đủ 225 tên cũ → tên mới](bang-doi-ten-tep.json).

## Kiểm tra sau khi sửa

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Các lệnh npm vẫn giữ nguyên để bạn tiếp tục dùng hướng dẫn chạy trước đây. Khi muốn kiểm tra toàn bộ luồng với database tạm và Docker, xem [hướng dẫn chạy dự án](../README.md).
