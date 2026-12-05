# Giao diện Việc làm

[Hồ sơ nghề nghiệp: giao diện, chỉnh sửa, ảnh đại diện và quản lý CV](ho-so-nghe-nghiep.md).

[Việc làm đã lưu: nút lưu, bộ lọc, phân trang và dữ liệu trình duyệt](viec-lam-da-luu.md).

Mở `/career` để xem trang Cơ hội việc làm. Bản hiện tại thực hiện theo ảnh và yêu cầu redesign người dùng cung cấp: đỏ `#D71932`, burgundy `#870D2D`, tiêu đề `#181B3B`, nền `#F6F7F9`, khung nội dung tối đa 1280 px. Giữ hai phông chữ chung của Alumni Hub. Các phần ghi lịch sử bên dưới mô tả những phiên bản trước.

## Bản redesign theo ảnh tham chiếu — 30/11/2026

### Tinh chỉnh sát ảnh và đồng bộ footer

- Header trang Việc làm một tầng; giảm tỷ lệ hero, danh mục, lối tắt và thẻ. Thanh tìm kiếm có từ khóa, ngành, tỉnh và hình thức; phường/xã tiếp tục truy cập qua bộ lọc nâng cao/bottom sheet.
- Hàng lọc nhanh khớp mẫu: Tất cả, Toàn thời gian, Bán thời gian, Thực tập, Làm việc từ xa. Bộ lọc nguồn Alumni và sắp xếp vẫn có trong phần nâng cao.
- Thẻ dùng hình tim, tiêu đề toàn chiều ngang, lương rút gọn từ số thật (ví dụ 18–28 triệu/tháng); các nhãn và hành động xếp cùng hàng. Không thay doanh nghiệp, tin hoặc trạng thái thật bằng dữ liệu trong ảnh tham chiếu.
- Chỉ số gồm tổng tin, số đơn vị có tin khi đã tải đủ danh sách, số ngành trong catalogs; tài khoản thành viên thêm số tin đã lưu. Không gọi các đơn vị này là đối tác đã xác minh hay dùng tỷ lệ hài lòng giả.
- Footer tách thành `chan-trang.tsx` và `chan-trang.css`, dùng chung trong public layout. Bốn cột, logo trắng, nền burgundy, đường cong và minh họa tòa nhà bằng SVG. Bỏ CSS footer riêng của Trang chủ. Giữ liên kết hỗ trợ hợp lệ; các kênh Facebook, YouTube, Instagram và TikTok đối chiếu trực tiếp từ footer [VLU](https://www.vlu.edu.vn/).
- Desktop có sáu ô ngành với ảnh nền nhẹ từ tài sản sẵn có. Ảnh hero và banner truyền thông vẫn là ảnh dự án; chưa có tệp ảnh gốc tương ứng trong mẫu nên không tuyên bố bản này trùng 100% từng pixel với ảnh.
- Kiểm tra desktop 1058 px và mobile 390 px: không tràn ngang; thẻ desktop khoảng 174–190 px; bộ lọc Thực tập trả ba tin local; Escape đóng sheet và khôi phục cuộn. Footer kiểm tra ở Trang chủ, Tin tức, Sự kiện, Việc làm, Cộng đồng, Dịch vụ và Thẻ Alumni.
- Typecheck/build đạt; 32 bài test đạt. Lint không có lỗi, còn các cảnh báo specificity trong CSS trang chi tiết tuyển dụng ngoài phần chỉnh lần này.

Tệp bổ sung hoặc điều chỉnh trong lượt này: `chan-trang.tsx`, `chan-trang.css`, `layout.tsx`, `giao-dien-trang-chu.css`, `career/gioi-thieu-viec-lam.tsx`, `career/giao-dien-trang-viec-lam.css`, `career/bieu-tuong-viec-lam.tsx`, `alumni-card/page.tsx` và tài liệu này.

- Hero toàn chiều ngang dùng ảnh khuôn viên Văn Lang sẵn có, lớp phủ burgundy, breadcrumb, tiêu đề và lời dẫn theo yêu cầu. Nếu Admin công bố ảnh riêng qua API CMS thì giữ ảnh đó. Không sinh ảnh AI hoặc dùng ảnh tham chiếu làm giao diện.
- Thanh tìm kiếm giữ từ khóa/ngành/tỉnh/phường, lọc ngay trên `/career`. Từ khóa không bị xóa khi thay đổi địa điểm. Danh mục dùng taxonomy có sẵn và bổ sung lựa chọn từ API catalogs.
- Chỉ hiển thị số **việc làm đang tuyển** từ `total` của API tìm kiếm. Chưa có thống kê doanh nghiệp/cựu sinh viên/độ hài lòng nên không hiển thị các số đó.
- Danh mục bên trái; banner VLU Career Connect và bốn lối tắt bên phải. Carousel có trước/sau và pagination chọn từng slide, không tự chạy. Liên kết dẫn tới chức năng thật.
- Bộ lọc ngành, tỉnh/phường, hình thức, sắp xếp, thực tập, bán thời gian và Alumni gọi `/api/career-public/search`. Bộ lọc Alumni dùng `alumni=1` do backend xác minh chủ tin có thẻ; không suy ra từ nhãn demo. Hủy truy vấn cũ khi đổi bộ lọc để tránh ghi đè kết quả mới.
- Lưới 3/2/1 cột. Tiêu đề rõ, mức lương đỏ, kỹ năng lấy từ dữ liệu, logo dùng ảnh doanh nghiệp khi có hoặc chữ viết tắt. Chỉ hiện xác minh khi `company_verified` đúng. Không thêm badge nổi bật vào từng tin nếu dữ liệu không xác nhận.
- Nút lưu giữ API và quyền hiện tại, có trạng thái đang tải và phản hồi lỗi. Bấm vùng trống của thẻ mở chi tiết; tiêu đề giữ tính năng xem trước có sẵn, nút lưu và liên kết người đăng vẫn thao tác riêng.
- Mobile có bottom sheet lọc, đóng bằng nút hoặc Escape, khóa cuộn nền và trả focus theo hành vi dialog chuẩn. 320 px xếp hai nút tìm kiếm thành hai hàng; các nút chính cao tối thiểu 44–48 px.
- Có skeleton khi lọc, trạng thái chưa có tin/không phù hợp/lỗi kèm thử lại. Trang tìm kiếm ném lỗi tải tới error boundary thay vì báo sai thành không có kết quả.
- Header dùng điều hướng chung, thêm liên kết thông báo và avatar biểu tượng mặc định khi chưa có ảnh từ session. Footer giữ các URL đang có; không thêm kênh liên hệ hay thông tin pháp lý không có nguồn.

### Kiểm tra

- Đã xem desktop 1280 px, tablet 768 px, mobile 390 và 320 px; đo scrollWidth không vượt viewport, lưới đúng 3/2/1 cột.
- Tìm `Front-end`: chuyển đúng URL tìm kiếm và trả về tin mẫu tương ứng. Từ khóa không tồn tại: trạng thái không tìm thấy kết quả.
- Lọc Công nghệ thông tin: hai tin trong dữ liệu local. Lọc Hồ Chí Minh: năm tin; danh mục phường/xã tải 169 lựa chọn (gồm lựa chọn trống), không dùng danh mục giả.
- Chuyển slide, mở/đóng sheet, lưu và bỏ lưu trên tài khoản mẫu, mở chi tiết việc làm đã kiểm tra trực tiếp. Thao tác lưu được trả về trạng thái ban đầu sau thử.
- Không gửi đơn ứng tuyển hay sửa tài khoản thật. Chưa kiểm tra điện thoại vật lý và chưa chủ động làm gián đoạn backend để thử trạng thái lỗi bằng trình duyệt.

### Tệp thay đổi trong lần redesign

- `apps/frontend/app/(public)/career/gioi-thieu-viec-lam.tsx`
- `apps/frontend/app/(public)/career/giao-dien-trang-viec-lam.css`
- `apps/frontend/app/(public)/career/page.tsx`
- `apps/frontend/app/(public)/career/search/page.tsx`
- `apps/frontend/app/(public)/layout.tsx`
- `apps/frontend/app/(public)/nhan-dien-van-lang.css`
- `apps/frontend/app/(public)/banner-gioi-thieu.css`
- `docs/thiet-ke-viec-lam.md`
- `biome.json`: bỏ qua đầu ra `.next-qa` tự sinh, cùng cách bỏ qua `.next` và `.next-admin`.
- `apps/frontend/tsconfig.json`: chỉ chuẩn hóa định dạng, giữ nguyên các đường dẫn type của Next hiện có.

Kiểm tra mã nguồn: `npm run lint`, `npm run typecheck`, `npm run build` và 31 bài `npm test` đạt. Tab preview cuối không ghi nhận lỗi console. Hover thẻ dùng transition 180 ms, nâng tối đa 2 px; khách bấm lưu chuyển tới đăng nhập. Bản này thực hiện ở local, chưa deploy.

## Điều chỉnh giao diện ngày 30/11/2026

- Tiêu đề, mô tả, liên kết CMS và form tìm kiếm nằm trong một banner. Ảnh Admin đã công bố tiếp tục được sử dụng; ảnh mặc định đổi sang `images/trang-chu/co-hoi-nghe-nghiep-02.jpg`. Form giữ các trường từ khóa, ngành nghề, tỉnh/thành và phường/xã, lọc ngay trên `/career`.
- Banner đồng hành dùng ảnh nghề nghiệp sẵn có trong dự án, đổi ảnh cùng nội dung khi bấm trước/sau; không tự chạy. Trên điện thoại, ảnh nằm trên phần chữ để dễ đọc.
- Thẻ việc làm có tiêu đề lớn hơn, mức lương và địa điểm tách dòng, chỉ giữ một nút lưu ở cuối thẻ. Khách bấm lưu tiếp tục được đưa đến đăng nhập theo nghiệp vụ hiện có; danh sách đã lưu của thành viên vẫn dùng API.
- Muốn chỉnh màu và khoảng cách của bản này: mở `apps/frontend/app/(public)/career/giao-dien-trang-viec-lam.css`. Quy tắc có phạm vi `.career-refined` để không đổi trang hồ sơ, ứng tuyển hoặc quản trị. Bố cục vẫn nằm trong `gioi-thieu-viec-lam.tsx`. Các đoạn bên dưới ghi lại những lần triển khai trước.
- Đã kiểm tra giao diện 1440/768/390 px, form nằm trong banner và không tràn ngang; đổi banner, lọc ngành, xóa bộ lọc, xem thêm, khách lưu việc chuyển đăng nhập và gửi tìm kiếm đúng từ khóa/ngành đều đạt. Không thử ghi danh sách đã lưu bằng tài khoản thật trong lần chỉnh giao diện này. Frontend TypeScript/build và Biome cho các file thay đổi đạt.
- Chạy lại: `node scripts/kiem-tra-giao-dien-viec-lam.mjs`; thêm `--khong-chup` nếu không cần xuất ảnh. Kết quả và ảnh nằm trong `artifacts/lam-dep-viec-lam/`.

Tham khảo quy trình thiết kế [unslop của Damir Sokolovsky](https://heydamir.design/unslop), CC BY 4.0; dùng lại ảnh trong dự án, không sinh ảnh mới.

## Chức năng

- Tìm theo tên vị trí/công ty, hỗ trợ tiếng Việt không dấu; lọc địa điểm, hình thức, thực tập, bán thời gian và ngành nghề. Có nút xóa bộ lọc, trạng thái rỗng và xem thêm từng sáu tin.
- Chọn danh mục nghề ngay trên thanh tìm kiếm hoặc qua danh mục bên cạnh banner. Bộ lọc ngành, địa điểm và hình thức luôn hiện ở đầu danh sách. Điện thoại dùng bộ chọn nghề trên thanh tìm kiếm để tránh kéo dài trang.
- Banner có ba nội dung về tìm việc, hồ sơ và tin đã lưu, đổi bằng nút trước/sau; liên kết dẫn đến chức năng tương ứng. Không tự chuyển trong lúc người dùng đọc. Nội dung nằm ở hằng `campaigns` trong `gioi-thieu-viec-lam.tsx`; ảnh và nội dung giới thiệu vẫn lấy từ CMS.
- Lưu/bỏ lưu tin bằng nút trên thẻ hoặc biểu tượng đánh dấu; mở danh sách tại `/career?tab=saved`. Danh sách giữ trên trình duyệt này, tách theo ID tài khoản hoặc khách; chưa đồng bộ giữa nhiều thiết bị. Không lưu hồ sơ cá nhân hay CV vào localStorage.
- Tin thật được lấy qua API hiện có khi tài khoản đã được cấp thẻ. Chi tiết và ứng tuyển tiếp tục dùng `/career/jobs/[id]`; hồ sơ, kho CV, tuyển dụng và lịch sử giữ nguyên chức năng và quyền truy cập.
- Khách và tài khoản chưa có tin để hiển thị được xem chín tin minh họa. Bấm tiêu đề mở hộp thoại chi tiết, Escape hoặc nút đóng sẽ đóng hộp thoại. Tin mẫu không tạo lượt ứng tuyển và không được ghi vào database.
- Mục việc phù hợp tìm theo chuyên ngành trong hồ sơ. Nếu chưa có chuyên ngành, giao diện hướng dẫn cập nhật hồ sơ. Các tên doanh nghiệp đang minh họa, không xác nhận quan hệ đối tác.

## Chỉnh nội dung và hình ảnh

| Thành phần | Vị trí |
| --- | --- |
| Tiêu đề, mô tả, ảnh và liên kết banner | CMS `/admin/pages/career`, lưu nháp rồi công bố |
| Ảnh banner mặc định | `apps/frontend/public/images/trang-chu/co-hoi-nghe-nghiep-02.jpg` |
| Chín tin minh họa và danh sách ngành | `apps/frontend/lib/du-lieu-xem-thu-viec-lam.ts` |
| Biểu tượng và cách hiển thị tên doanh nghiệp | `apps/frontend/app/(public)/career/bieu-tuong-viec-lam.tsx` |
| Bố cục và tương tác trang tìm việc | `apps/frontend/app/(public)/career/gioi-thieu-viec-lam.tsx` |
| Kiểu dáng và breakpoint trang Việc làm mới | `apps/frontend/app/(public)/career/giao-dien-trang-viec-lam.css` (dùng cùng nền tảng `viec-lam.css`) |

Ảnh khuôn viên lấy từ [website Văn Lang](https://www.vlu.edu.vn/news/thong-bao-tuyen-sinh-lien-thong-trinh-do-cao-dang-len-dai-hoc-nam-2025-1). Logo VLU dùng cùng tệp logo đã thống nhất toàn website. Tên các doanh nghiệp khác được trình bày bằng chữ và màu để minh họa; có thể thay bằng tài sản nhận diện được cung cấp sau.

Thay đổi này không thêm dependency, không sửa migration và không ghi đè dữ liệu tuyển dụng. Bản sao trang và CSS trước khi sửa nằm trong `artifacts/career-design/before/`. Chạy `npm.cmd run check` để kiểm tra tự động trên database tạm.

Lần chỉnh theo TopCV ngày 26/11/2026 có bản sao trước sửa và ảnh hai kích thước ở `artifacts/career-topcv/`. Đã thử đổi banner, tìm `ke toan` trả hai tin, lọc thực tập/thiết kế, trạng thái rỗng khi lọc từ xa, xem chi tiết và lưu/bỏ lưu giữ sau khi tải lại. Điện thoại 390 px không tràn ngang; trình duyệt không báo lỗi console.

`npm.cmd run check` đã đạt đầy đủ lint, typecheck, test, build, audit và 13 nhóm smoke trên database dùng một lần sau lần chỉnh này. Log: `artifacts/career-topcv/check.log`. Database đang dùng và `.env` giữ nguyên.

## Đã kiểm tra

Ngày 26/11/2026: `npm.cmd run check` đạt lint, typecheck, 8 test backend, build, audit và 13 nhóm smoke test (gồm Career Hub và CMS trang Việc làm). Trên trình duyệt đã thử lưu/bỏ lưu và giữ sau khi tải lại, mở/đóng chi tiết, lọc thực tập, tìm `ke toan` không dấu trả đúng hai tin mẫu, xem thêm từ 6 lên 9 tin. Đã đối chiếu bố cục máy tính và điện thoại 390 px; trang không tràn ngang. Log nằm ở `artifacts/career-design/check.log`.

Trang kết quả tìm kiếm riêng đã được bỏ. Đường dẫn cũ `/career/search?...` chỉ chuyển hướng về `/career?...#career-jobs`, giữ bộ lọc. Tìm kiếm và tải thêm kết quả dùng trực tiếp danh sách của trang Việc làm.

### Kiểm tra tìm kiếm desktop/mobile ngày 30/11/2026

- Tìm kiếm cập nhật state và URL bằng History API, không điều hướng hoặc tải lại trang; giữ loại việc, sắp xếp, ngành và địa điểm. Đặt lại xóa cả URL; từ khóa gợi ý đồng bộ ô nhập.
- Desktop: thực tập + mức lương + từ khóa giữ nguyên sau submit và reload; từ khóa không tồn tại trả 0; Marketing + Enter trả 1; từ xa trả 2 trên bộ dữ liệu mẫu local.
- Mobile 390px: CNTT + TP.HCM trả 2; thêm Front-end còn 1; đặt lại về 12, xem thêm hiển thị đủ 12. Không tràn ngang; đóng bộ lọc bằng Escape khôi phục cuộn.
- URL cũ `/career/search?...` chuyển về `/career?...#career-jobs`, giữ CNTT/TP.HCM. Không còn liên kết giao diện tới trang tìm kiếm riêng; không có lỗi console trong các bước kiểm tra.

### Luồng áp dụng tìm kiếm theo nút bấm

Người dùng nhập từ khóa hoặc chọn tối thiểu một điều kiện ngành, địa điểm, hình thức/loại việc, rồi bấm **Tìm kiếm ngay** trên banner hoặc **Tìm kiếm** ở danh sách/bảng lọc mobile. Các lựa chọn đang chỉnh chưa đổi kết quả hay URL; khi xác nhận mới áp dụng đồng thời và hiện kết quả ngay trong `#career-jobs`. Tìm kiếm trống hiện hướng dẫn, không thực hiện yêu cầu tìm kiếm. Chỉ thay đổi sắp xếp chưa được coi là điều kiện tìm kiếm. Đặt lại vẫn đưa về toàn bộ việc làm.

Kiểm tra trực tiếp: desktop chọn CNTT + TP.HCM vẫn giữ 12 việc làm trước khi bấm, bấm mới trả 2; nhập Front-end vẫn giữ 2 cho tới khi bấm rồi trả 1. Mobile thay hình thức sang từ xa chưa đổi URL trước khi xác nhận; bấm tìm kiếm trả 0 đúng điều kiện kết hợp. Cả banner và hộp lọc mobile từ chối tìm kiếm trống bằng hướng dẫn tiếng Việt; không tràn ngang và không điều hướng sang trang khác.

### Kết quả kiểm tra tổng thể sau thay đổi

`npm run check` kết thúc mã 0: lint sạch, typecheck, 35 unit test, build, audit (0 lỗ hổng), migration/seed chạy hai lần trên PostgreSQL Docker biệt lập, smoke test API/CMS/SEO đều đạt. Database local đang dùng và `.env` không bị thay đổi bởi bộ kiểm tra.

Đã sửa tên script migration/seed cũ trong runner; dùng ảnh PNG fixture giải mã hợp lệ; cập nhật các assertion cho nhãn thẻ, CTA ứng tuyển, trạng thái chưa có tin và điều hướng hiện tại. Các lỗi liên kết CMS thật được khắc phục tại danh sách Tin tức, banner Cộng đồng và chi tiết Sự kiện. CSS được sắp lại theo độ ưu tiên để hết cảnh báo specificity; ngoại lệ `!important` chỉ giữ tại quy tắc giảm chuyển động có giải thích.
