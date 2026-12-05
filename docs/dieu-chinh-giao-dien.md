> Đã hoàn tác giao diện theo yêu cầu người dùng ngày 27/11/2026. Nội dung bên dưới là hồ sơ của phương án đã hủy, không mô tả giao diện hiện tại.

# Rà soát và thiết kế lại giao diện Alumni Hub

Ngày thực hiện: 27/11/2026

Quy trình tham khảo [unslop của Damir Sokolovsky (@heydamir)](https://heydamir.design/unslop), CC BY 4.0. Giữ ghi nhận tác giả khi sao chép hoặc chuyển thể quy trình này.

## Nền tảng và phạm vi

Next.js 16 App Router, React 19, TypeScript và CSS thuần theo từng khu vực. Không thêm UI library hoặc dependency. IBM Plex Sans là font giao diện; Plus Jakarta Sans dùng cho tiêu đề. Các font, logo và ảnh hiện có được giữ trong `apps/frontend/public`.

Các thành phần dùng chung gồm BrandMark, PublicNav, CmsNavigation, SessionForm, PasswordInput, LocationFields, PageIntro, biểu mẫu `.event-form`, bảng `.registration-report`, nút `.button` và PageState mới cho trạng thái tải/lỗi.

CSS toàn cục ở `app/giao-dien-co-ban.css` và `app/su-kien.css`; từng khu vực có CSS riêng. Thay đổi đặt trong source stylesheet hiện có, với selector giới hạn theo khu vực. Không tạo một stylesheet override toàn cục dùng để che lỗi từng trang.

## Audit trước triển khai

| Vị trí | Vấn đề | Xử lý |
| --- | --- | --- |
| `giao-dien-co-ban.css`, các CSS khu vực | Giá trị spacing, trọng lượng chữ, kích thước điều khiển khác nhau | Nhịp cách 4px; trọng lượng 400/500, 600 cho nhấn mạnh; form chuẩn 44px |
| `giao-dien-cong-khai.css`, `dieu-huong-cong-khai.tsx` | Các liên kết header chiếm nhiều hàng trên điện thoại | Menu mở/đóng, trạng thái ARIA, Escape trả focus về nút |
| `giao-dien-trang-chu.css` | Lớp màu đỏ phủ ảnh, shortcut nổi chồng lên ảnh, tiêu đề phụ quá lớn | Lớp che trung tính để đọc chữ; ảnh hoạt động là điểm nhấn; shortcut thành dải điều hướng |
| `trang-danh-muc.css`, `tin-tuc.css` | Thẻ có padding lớn, ảnh tiếp tục bo tròn bên trong thẻ, typography dày | Bố cục biên tập, giảm khung lồng nhau, ảnh radius 8px và phần nội dung thở hơn |
| `tai-khoan.css` | Gradient đỏ, chuyển cảnh chéo và blur kéo dài, chữ hoa, nút pill | Hai vùng form/thương hiệu tĩnh; chuyển form ngay; điều khiển thống nhất |
| `quan-tri-noi-dung.css` | Banner tiêu đề gradient, sidebar xanh đậm nhiều sắc, nhịp cách lẻ | Sidebar graphite 256px, tiêu đề trên nền trang, nét đỏ báo chọn |
| CSS career | Gradient nền, bóng màu, nhiều màu chữ xanh gần nhau, sidebar/nút chưa thống nhất | Neutral roles dùng chung, sidebar desktop 240px, nút/radius thống nhất |
| `su-kien.css` | Nút gradient, tab pill, card nhấc lên khi hover, nhiều icon đỏ | Nút màu thương hiệu phẳng, tab bề mặt trung tính, hover đổi viền |
| `trang-chi-tiet.css` | Nền tím, thanh đăng ký nhiều màu, chiều cao nội dung ép 1100px | Nền giấy trung tính, hành động chính rõ, chiều cao theo nội dung |
| Community | Form/list/profile thiếu một nhịp thống nhất | Bố cục, typography và trạng thái theo hệ màu chung; giữ chức năng mạng lưới |
| Loading/error/404 | Hình thức khác nhau giữa các khu vực, animation 404 lặp vô hạn | PageState dùng chung, skeleton tĩnh, 404 phát một lượt và giữ nút phát lại |
| Bảng dữ liệu | Phân biệt header/hover/focus chưa rõ | Nền header trung tính; hover, chọn và focus-within riêng; giữ cuộn ngang trong bảng |

Mức độ: cần đồng bộ toàn hệ thống; giữ lại cấu trúc nội dung, ảnh và các phần đã rõ ràng.

## Hướng thiết kế

- **Sản phẩm:** Cổng kết nối, nghề nghiệp và dịch vụ cho cựu sinh viên Văn Lang
- **Tính cách:** Rõ ràng, tin cậy, gần gũi
- **Thế giới:** Bản tin nhà trường và hồ sơ cựu sinh viên
- **Điểm nhấn:** Ảnh hoạt động hiện có và thẻ Alumni; vùng thao tác dùng nền trung tính
- **Dấu hiệu riêng:** Một nét đỏ Văn Lang ở tiêu đề hoặc trạng thái điều hướng đang chọn

## Design system

| Vai trò | Giá trị |
| --- | --- |
| Màu thương hiệu | Đỏ `#d72134`, đỏ đậm `#a91528`; giữ logo Văn Lang |
| Nền / bề mặt / trạng thái nổi | `#f7f7f5` / `#fff` / `#efefed` |
| Chữ chính / phụ / meta | `#25262b` / `#50525a` / `#62646c` |
| Viền / viền điều khiển | `#dededb` / `#b9bbc0` |
| Spacing | 4, 8, 12, 16, 20, 24, 32, 48px; bố cục co giãn theo viewport |
| Điều khiển / panel | Radius 8px / 12px; giữ avatar tròn |
| Form | Cao tối thiểu 44px, nhãn rõ, focus ring, disabled và invalid riêng |
| Chữ | Body 14–16px, tiêu đề trang 28–36px, display lớn tùy nội dung |
| Icon giao diện | Nét 1.5; nhóm thao tác thường 18px; giữ logo và hình minh họa |
| Motion | Phản hồi ngắn; bỏ hover nhấc card và chuyển cảnh trang trí; hỗ trợ reduced motion |

Gradient còn lại chỉ là lớp tối cùng một sắc trung tính trên ảnh để chữ đọc được; vòng tiến độ hồ sơ dùng gradient theo giá trị dữ liệu. Không có gradient màu trang trí trên nút hoặc nền ứng dụng.

## Chín lượt triển khai

1. **Spacing:** Chuẩn hóa padding, gap, margin trong CSS; cân sidebar và nhịp giữa section.
2. **Màu:** Thêm vai trò màu chung; làm dịu vùng thao tác và giữ đỏ ở hành động/trạng thái có nghĩa.
3. **Icon:** Đồng nhất nét của icon sự kiện/nghề nghiệp; giữ các dấu hiệu ngữ nghĩa và logo.
4. **Copy:** Tiêu đề 404 rõ nghĩa; phần giới thiệu tài khoản gắn với Alumni; giữ nội dung CMS và dữ liệu người dùng.
5. **Type:** Giữ font local có sẵn; giảm chữ quá đậm, chữ hoa do CSS và tracking nhỏ.
6. **Layout:** Header mobile có menu; auth chia vùng và xếp dọc trên mobile; shell quản trị và nghề nghiệp có tỷ lệ desktop; loại bỏ chiều cao giả ở chi tiết sự kiện.
7. **Details:** Radius theo loại thành phần, form và bảng có trạng thái rõ, giảm card lồng card, dialog giữ Escape và focus gốc.
8. **Visuals:** Dùng ảnh thật và tài sản có sẵn; điều chỉnh lớp che/crop và dành vùng yên cho chữ. Không tạo ảnh AI hoặc số liệu mới.
9. **Motion:** Bỏ chuyển cảnh auth dài, hover nhấc card và animation 404 vô hạn; giữ phản hồi thao tác và tùy chọn giảm chuyển động.

## Kiểm thử

Script `scripts/kiem-tra-giao-dien.mjs` chỉ chạy với localhost. Script mở trang, chụp ảnh, phát hiện tràn ngang/lỗi JavaScript, kiểm tra menu mobile bằng Escape và nút hiện/ẩn mật khẩu. Khi có biến môi trường tài khoản local, script còn kiểm tra quản trị và màn cựu sinh viên, mở dialog hồ sơ rồi đóng bằng Escape; không lưu form hoặc xuất bản nội dung.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
node --env-file-if-exists=.env scripts/kiem-tra-giao-dien.mjs
```

Ảnh và dữ liệu kết quả được lưu trong `artifacts/ui-review` (đã được Git bỏ qua). Production build frontend chạy trên bản sao source trong `artifacts/ui-build`, vì ứng dụng dev hiện tại vẫn đang phục vụ ở cổng 8080. Backend build chạy trong workspace gốc.

### Giới hạn

- Không sửa DB, API, vai trò hoặc cấu hình phân quyền để phục vụ việc xem giao diện.
- Preview nghề nghiệp trên runtime hiện tại chuyển về `/career` do `APP_ENV` của frontend; các màn riêng tư được kiểm tra bằng tài khoản demo có sẵn khi đăng nhập được.
- Các thao tác ghi nghiệp vụ (duyệt hồ sơ, cấp thẻ, nộp đơn, gửi bài, sửa CMS, tải CV lên) không được tự động thực hiện trên database đang dùng.
- Cấu hình vai trò và các nhánh dữ liệu chưa có bản ghi không thể được kết luận là đã kiểm thử đầy đủ chỉ từ ảnh chụp.

<!-- INVENTORY -->

## Routes và layouts đã rà soát

34 route trang (bao gồm routes động):

| Route | Source |
| --- | --- |
| `/account` | [(public)/account/page.tsx](../apps/frontend/app/(public)/account/page.tsx) |
| `/account/reset` | [(public)/account/reset/page.tsx](../apps/frontend/app/(public)/account/reset/page.tsx) |
| `/alumni-card` | [(public)/alumni-card/page.tsx](../apps/frontend/app/(public)/alumni-card/page.tsx) |
| `/career/candidates/[id]` | [(public)/career/candidates/[id]/page.tsx](../apps/frontend/app/(public)/career/candidates/[id]/page.tsx) |
| `/career/companies/[id]` | [(public)/career/companies/[id]/page.tsx](../apps/frontend/app/(public)/career/companies/[id]/page.tsx) |
| `/career/companies` | [(public)/career/companies/page.tsx](../apps/frontend/app/(public)/career/companies/page.tsx) |
| `/career/jobs/[id]` | [(public)/career/jobs/[id]/page.tsx](../apps/frontend/app/(public)/career/jobs/[id]/page.tsx) |
| `/career/matched` | [(public)/career/matched/page.tsx](../apps/frontend/app/(public)/career/matched/page.tsx) |
| `/career/notifications` | [(public)/career/notifications/page.tsx](../apps/frontend/app/(public)/career/notifications/page.tsx) |
| `/career` | [(public)/career/page.tsx](../apps/frontend/app/(public)/career/page.tsx) |
| `/career/received/[id]` | [(public)/career/received/[id]/page.tsx](../apps/frontend/app/(public)/career/received/[id]/page.tsx) |
| `/career/recruiter` | [(public)/career/recruiter/page.tsx](../apps/frontend/app/(public)/career/recruiter/page.tsx) |
| `/career/search` | [(public)/career/search/page.tsx](../apps/frontend/app/(public)/career/search/page.tsx) |
| `/community` | [(public)/community/page.tsx](../apps/frontend/app/(public)/community/page.tsx) |
| `/community/posts/[id]` | [(public)/community/posts/[id]/page.tsx](../apps/frontend/app/(public)/community/posts/[id]/page.tsx) |
| `/community/profiles/[id]` | [(public)/community/profiles/[id]/page.tsx](../apps/frontend/app/(public)/community/profiles/[id]/page.tsx) |
| `/events/[slug]` | [(public)/events/[slug]/page.tsx](../apps/frontend/app/(public)/events/[slug]/page.tsx) |
| `/events` | [(public)/events/page.tsx](../apps/frontend/app/(public)/events/page.tsx) |
| `/news/[slug]` | [(public)/news/[slug]/page.tsx](../apps/frontend/app/(public)/news/[slug]/page.tsx) |
| `/news` | [(public)/news/page.tsx](../apps/frontend/app/(public)/news/page.tsx) |
| `/` | [(public)/page.tsx](../apps/frontend/app/(public)/page.tsx) |
| `/services` | [(public)/services/page.tsx](../apps/frontend/app/(public)/services/page.tsx) |
| `/admin/applications` | [admin/applications/page.tsx](../apps/frontend/app/admin/applications/page.tsx) |
| `/admin/career` | [admin/career/page.tsx](../apps/frontend/app/admin/career/page.tsx) |
| `/admin/community` | [admin/community/page.tsx](../apps/frontend/app/admin/community/page.tsx) |
| `/admin/events/[slug]/registrations` | [admin/events/[slug]/registrations/page.tsx](../apps/frontend/app/admin/events/[slug]/registrations/page.tsx) |
| `/admin/events` | [admin/events/page.tsx](../apps/frontend/app/admin/events/page.tsx) |
| `/admin/homepage` | [admin/homepage/page.tsx](../apps/frontend/app/admin/homepage/page.tsx) |
| `/admin/items/[kind]/[slug]` | [admin/items/[kind]/[slug]/page.tsx](../apps/frontend/app/admin/items/[kind]/[slug]/page.tsx) |
| `/admin/login` | [admin/login/page.tsx](../apps/frontend/app/admin/login/page.tsx) |
| `/admin/news` | [admin/news/page.tsx](../apps/frontend/app/admin/news/page.tsx) |
| `/admin` | [admin/page.tsx](../apps/frontend/app/admin/page.tsx) |
| `/admin/pages/[page]` | [admin/pages/[page]/page.tsx](../apps/frontend/app/admin/pages/[page]/page.tsx) |
| `/admin/services` | [admin/services/page.tsx](../apps/frontend/app/admin/services/page.tsx) |

Layouts:

- [apps/frontend/app/(public)/account/layout.tsx](../apps/frontend/app/(public)/account/layout.tsx)
- [apps/frontend/app/(public)/career/layout.tsx](../apps/frontend/app/(public)/career/layout.tsx)
- `apps/frontend/app/(public)/community/layout.tsx` — tên trong kế hoạch cũ, không có trong cây nguồn hiện tại
- [apps/frontend/app/(public)/layout.tsx](../apps/frontend/app/(public)/layout.tsx)
- [apps/frontend/app/admin/layout.tsx](../apps/frontend/app/admin/layout.tsx)
- [apps/frontend/app/layout.tsx](../apps/frontend/app/layout.tsx)

Các tab nghiệp vụ trên `/career`: jobs, profile, saved, cvs, recruit, history, alerts. Các tab `/community`: posts, mine, people, connections, notifications, roles, collaborations. Các routes kỹ thuật `/api/[...path]`, `/health`, `/ready`, robots và sitemap được giữ nguyên.

## Tệp cập nhật trong lượt thiết kế

Danh sách frontend so với bản source chụp trước khi triển khai lượt này, cùng các tệp bổ sung. Workspace đã có thay đổi từ trước; không reset hoặc hoàn tác các thay đổi đó.

- [CHANGELOG.md](../CHANGELOG.md)
- [apps/frontend/app/(public)/account/tai-khoan.css](../apps/frontend/app/(public)/account/tai-khoan.css)
- [apps/frontend/app/(public)/account/cong-dang-nhap.tsx](../apps/frontend/app/(public)/account/cong-dang-nhap.tsx)
- [apps/frontend/app/(public)/alumni-card/the-cuu-sinh-vien.css](../apps/frontend/app/(public)/alumni-card/the-cuu-sinh-vien.css)
- [apps/frontend/app/(public)/career/bieu-tuong-viec-lam.tsx](../apps/frontend/app/(public)/career/bieu-tuong-viec-lam.tsx)
- [apps/frontend/app/(public)/career/gioi-thieu-viec-lam.tsx](../apps/frontend/app/(public)/career/gioi-thieu-viec-lam.tsx)
- [apps/frontend/app/(public)/career/nen-tang-nghe-nghiep.css](../apps/frontend/app/(public)/career/nen-tang-nghe-nghiep.css)
- [apps/frontend/app/(public)/career/ho-so-nghe-nghiep.css](../apps/frontend/app/(public)/career/ho-so-nghe-nghiep.css)
- [apps/frontend/app/(public)/career/theo-doi-ung-tuyen.css](../apps/frontend/app/(public)/career/theo-doi-ung-tuyen.css)
- [apps/frontend/app/(public)/career/viec-lam.css](../apps/frontend/app/(public)/career/viec-lam.css)
- [apps/frontend/app/(public)/career/error.tsx](../apps/frontend/app/(public)/career/error.tsx)
- [apps/frontend/app/(public)/career/chi-tiet-tuyen-dung.css](../apps/frontend/app/(public)/career/chi-tiet-tuyen-dung.css)
- [apps/frontend/app/(public)/career/cac-buoc-dang-tuyen.tsx](../apps/frontend/app/(public)/career/cac-buoc-dang-tuyen.tsx)
- [apps/frontend/app/(public)/career/dang-tin-tuyen-dung.css](../apps/frontend/app/(public)/career/dang-tin-tuyen-dung.css)
- [apps/frontend/app/(public)/career/tieu-de-cong-viec.css](../apps/frontend/app/(public)/career/tieu-de-cong-viec.css)
- [apps/frontend/app/(public)/career/loading.tsx](../apps/frontend/app/(public)/career/loading.tsx)
- [apps/frontend/app/(public)/career/quan-ly-tin-tuyen-dung.css](../apps/frontend/app/(public)/career/quan-ly-tin-tuyen-dung.css)
- [apps/frontend/app/(public)/career/viec-lam-da-luu.css](../apps/frontend/app/(public)/career/viec-lam-da-luu.css)
- [apps/frontend/app/(public)/career/search/page.tsx](../apps/frontend/app/(public)/career/search/page.tsx)
- [apps/frontend/app/(public)/trang-danh-muc.css](../apps/frontend/app/(public)/trang-danh-muc.css)
- `apps/frontend/app/(public)/community/community-ui.tsx` — tên trong kế hoạch cũ, không có trong cây nguồn hiện tại
- [apps/frontend/app/(public)/community/cong-dong.css](../apps/frontend/app/(public)/community/cong-dong.css)
- [apps/frontend/app/(public)/community/error.tsx](../apps/frontend/app/(public)/community/error.tsx)
- [apps/frontend/app/(public)/community/loading.tsx](../apps/frontend/app/(public)/community/loading.tsx)
- [apps/frontend/app/(public)/community/page.tsx](../apps/frontend/app/(public)/community/page.tsx)
- [apps/frontend/app/(public)/community/the-bai-viet.tsx](../apps/frontend/app/(public)/community/the-bai-viet.tsx)
- [apps/frontend/app/(public)/community/posts/[id]/page.tsx](../apps/frontend/app/(public)/community/posts/[id]/page.tsx)
- [apps/frontend/app/(public)/community/profiles/[id]/page.tsx](../apps/frontend/app/(public)/community/profiles/[id]/page.tsx)
- [apps/frontend/app/(public)/community/thao-tac-tuong-tac.tsx](../apps/frontend/app/(public)/community/thao-tac-tuong-tac.tsx)
- [apps/frontend/app/(public)/trang-chi-tiet.css](../apps/frontend/app/(public)/trang-chi-tiet.css)
- [apps/frontend/app/(public)/events/bieu-tuong-su-kien.tsx](../apps/frontend/app/(public)/events/bieu-tuong-su-kien.tsx)
- [apps/frontend/app/(public)/events/su-kien.css](../apps/frontend/app/(public)/events/su-kien.css)
- [apps/frontend/app/(public)/giao-dien-trang-chu.css](../apps/frontend/app/(public)/giao-dien-trang-chu.css)
- [apps/frontend/app/(public)/news/tin-tuc.css](../apps/frontend/app/(public)/news/tin-tuc.css)
- [apps/frontend/app/(public)/dieu-huong-cong-khai.tsx](../apps/frontend/app/(public)/dieu-huong-cong-khai.tsx)
- [apps/frontend/app/(public)/giao-dien-cong-khai.css](../apps/frontend/app/(public)/giao-dien-cong-khai.css)
- [apps/frontend/app/admin/quan-tri-noi-dung.css](../apps/frontend/app/admin/quan-tri-noi-dung.css)
- [apps/frontend/app/giao-dien-co-ban.css](../apps/frontend/app/giao-dien-co-ban.css)
- [apps/frontend/app/components/o-chon-dia-diem.css](../apps/frontend/app/components/o-chon-dia-diem.css)
- [apps/frontend/app/components/o-chon-dia-diem.tsx](../apps/frontend/app/components/o-chon-dia-diem.tsx)
- `apps/frontend/app/components/page-state.tsx` — tên trong kế hoạch cũ, không có trong cây nguồn hiện tại
- [apps/frontend/app/components/o-nhap-mat-khau.css](../apps/frontend/app/components/o-nhap-mat-khau.css)
- `apps/frontend/app/error.tsx` — tên trong kế hoạch cũ, không có trong cây nguồn hiện tại
- [apps/frontend/app/su-kien.css](../apps/frontend/app/su-kien.css)
- `apps/frontend/app/loading.tsx` — tên trong kế hoạch cũ, không có trong cây nguồn hiện tại
- [apps/frontend/app/giao-dien-khong-tim-thay.css](../apps/frontend/app/giao-dien-khong-tim-thay.css)
- [apps/frontend/app/not-found.tsx](../apps/frontend/app/not-found.tsx)
- [docs/dieu-chinh-giao-dien.md](../docs/dieu-chinh-giao-dien.md)
- [scripts/kiem-tra-giao-dien.mjs](../scripts/kiem-tra-giao-dien.mjs)

## Kết quả xác minh

- Lint: đạt, không có cảnh báo ở lần chạy cuối
- Typecheck backend/frontend: đạt
- Unit tests: 26/26 đạt
- Production build frontend (bản sao source): đạt
- Build backend: đạt
- Giao diện: 141 lượt mở trang ở 1440px, 768px và 390px; 45 lượt ở phiên cựu sinh viên. 0 lỗi tràn ngang/JavaScript/HTTP 5xx. Kết quả máy đọc: `artifacts/ui-review/final/results.json`.

Ảnh minh chứng:

- [Quản trị desktop](../artifacts/ui-review/final/1440--admin-staff.png)
- [Hồ sơ nghề nghiệp](../artifacts/ui-review/final/1440--career-tab-profile-member.png)
- [Dialog chỉnh hồ sơ](../artifacts/ui-review/final/390-profile-editor.png)
- [Đăng nhập mobile](../artifacts/ui-review/final/390--account.png)
