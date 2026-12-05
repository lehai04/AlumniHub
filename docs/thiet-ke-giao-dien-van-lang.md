# Thiết kế và chuyển động VLU

Lớp thiết kế chung cho giao diện công khai được nhập ở `apps/frontend/app/(public)/layout.tsx`. Giữ font IBM Plex Sans cho nội dung, Plus Jakarta Sans cho tiêu đề và nhận diện đỏ–xanh đậm Văn Lang.

## Các tệp chỉnh sửa

| Tệp trong `apps/frontend/app/(public)/` | Nội dung |
| --- | --- |
| `nhan-dien-van-lang.css` | Màu nền, viền, bo góc, bóng thẻ, nút, biểu mẫu, menu và hiệu ứng hover |
| `tuong-tac-trang-cong-khai.tsx` | Hiệu ứng xuất hiện khi cuộn; danh sách loại thẻ áp dụng nằm ở `revealTargets` |
| `dieu-huong-cong-khai.tsx` | Menu điện thoại: đóng/mở, Escape, trả focus, bấm ra ngoài và chọn liên kết |
| `banner-gioi-thieu.tsx` / `banner-gioi-thieu.css` | Banner ảnh tràn toàn bộ chiều ngang màn hình, sát dưới header, không bo góc hoặc chừa lề ngoài. Chữ nằm trên ảnh, căn cùng lề nội dung bên dưới; dùng cho Trang chủ, Tin tức, Sự kiện, Việc làm, Cộng đồng, Tìm cựu sinh viên và các trang giới thiệu |
| `community/dieu-huong-cong-dong.tsx` / `.css` | Menu Cộng đồng dạng chữ và gạch chân đỏ; nút Cá nhân mở các hoạt động, hỗ trợ Escape và bấm ra ngoài |

## Quy ước

- Nền xám sáng, thẻ trắng, viền nhẹ. Đỏ VLU dùng cho lựa chọn, thao tác chính và dấu nhấn ở tiêu đề.
- Khung thẻ giữ nguyên vị trí khi hover; ảnh tăng tỷ lệ tối đa 1.035 trên thiết bị có chuột. Nút có phản hồi khi bấm. Không phóng cả thẻ, không dùng ánh sáng hoặc chuyển động lặp trang trí. Ảnh banner giữ nguyên khi rê chuột để chữ có điểm tựa ổn định.
- Phản hồi màu/viền/bóng và menu: 200 ms. Ảnh: 500 ms. Xuất hiện khi cuộn: 500 ms, dịch lên 16 px. Dùng chung cubic-bezier(0.4, 0, 0.2, 1), các biến `--vlu-feedback`, `--vlu-image-duration`, `--vlu-ease` trong CSS nhận diện; Web Animations dùng cùng easing.
- Các khối đang nằm trong màn hình hiển thị ngay. Hiệu ứng cuộn chạy một lần cho mỗi phần tử nằm dưới màn hình, qua Web Animations và IntersectionObserver; không sửa thuộc tính HTML đang được React hydrate.
- Khi người dùng bật giảm chuyển động, bỏ hiệu ứng cuộn, dịch chuyển và phóng ảnh; giữ trạng thái màu/viền và khả năng đọc nội dung. Thay đổi tùy chọn trong lúc mở trang cũng được áp dụng.
- Nội dung vẫn hiển thị nếu JavaScript hoặc API animation không khả dụng. Các animation do lớp dùng chung tạo được hủy khi phần tử bị gỡ hoặc thành phần unmount.
- Menu website trên điện thoại hiển thị một cột phủ phần màn hình dưới header, có vùng cuộn riêng và hàng liên kết cao tối thiểu 64 px. Mở menu chuyển focus vào liên kết đầu; Tab giữ trong header/menu, Escape đóng và trả focus. Khóa cuộn nền và tự đóng khi chuyển lên desktop. Menu Cộng đồng giữ dải chữ cuộn ngang với nút Cá nhân nhỏ. Thiết bị không có chuột không dùng hiệu ứng nâng thẻ.
- Header desktop có dải xanh đậm giới thiệu Alumni Hub và liên kết về Nhà trường. Mobile ẩn dải này để dành chỗ cho logo và thao tác.
- Banner dùng ảnh toàn chiều ngang, lớp tối trung tính tăng dần xuống dưới, tiêu đề có vạch đỏ 5 px. Chữ 32–52 px; mô tả 16 px; mobile xếp dọc, không ép tiêu đề vào một dòng.

## Khảo sát bổ sung ngày 30/11/2026

Đã xem các mẫu trang và tương tác dưới đây trên website thật. Đây là khảo sát theo loại bố cục, không phải đọc toàn bộ bài viết và mọi URL. Các quan sát là trạng thái tại thời điểm khảo sát, không phải bộ quy chuẩn thương hiệu chính thức.

| Website | Trang đã xem | Nội dung kiểm tra |
| --- | --- | --- |
| VLU | [Trang chủ](https://www.vlu.edu.vn/) | Header hai tầng, slideshow ảnh, menu desktop mở dạng bảng lớn; menu mobile dọc và mở nhóm Về Văn Lang |
| VLU | [Giới thiệu](https://www.vlu.edu.vn/about-us) | Breadcrumb, tiêu đề trên ảnh, vạch đỏ cạnh tiêu đề, khối thành tựu |
| VLU | [Đào tạo](https://www.vlu.edu.vn/academics) | Banner ảnh, tiêu đề và lời dẫn, các khối chương trình |
| VLU | [Tin và sự kiện](https://www.vlu.edu.vn/news-events) | Tin dẫn ảnh bên trái, khối nội dung xanh đậm bên phải |
| VLU | [Danh sách tin](https://www.vlu.edu.vn/news-events/news/search) | Cột bộ lọc, nhóm mở/đóng và ô tìm kiếm; chỉ xem giao diện, chưa kiểm tra truy vấn lọc |
| VLU | [Bài tin](https://www.vlu.edu.vn/news/truong-dai-hoc-van-lang-va-bao-dan-tri-ky-ket-hop-tac-thuc-day-ket-noi-giao-duc-va-bao-chi) | Desktop và viewport 390 px: breadcrumb, tiêu đề, tác giả/ngày, chia sẻ và ảnh |
| VLU | [Sự kiện](https://www.vlu.edu.vn/events/vlu-career-day-2026-see-your-value-be-valued) | Thời gian, địa điểm, ảnh và biểu mẫu; không gửi đăng ký |
| VGS | [Trang chủ](https://vgs.edu.vn/vi) | Hero đổi ảnh, xuất hiện khi cuộn, logo giữa header; mobile dùng ảnh dọc, menu phủ màn hình |
| VGS | [Giới thiệu](https://vgs.edu.vn/vi/about-vi) | Mảng đỏ, các khối sứ mệnh và triết lý, chuyển động xuất hiện |
| VGS | [Đào tạo](https://vgs.edu.vn/vi/academics) | Desktop và 390 px: ba khối chương trình, nút Expand details và bố cục một cột |
| VGS | [Tin tức](https://vgs.edu.vn/vi/tin-tuc-vgs) | Hero cắt chéo, slideshow, thẻ tin và danh sách sự kiện |
| VGS | [Bài tin](https://vgs.edu.vn/vi/news/van-lang-global-school-ki-ket-hop-tac-chien-luoc-cung-universitas-bina-bangsa-indonesia) | Tiêu đề đỏ căn giữa, ngày/nhãn nhỏ, cột nội dung và ảnh rộng |
| VGS | [Sự kiện](https://vgs.edu.vn/vi/events/welcome-days-van-lang-global-school) | 390 px: tiêu đề, mô tả, thông tin sự kiện và chia sẻ xếp dọc |
| VGS | [Hỗ trợ](https://vgs.edu.vn/vi/ho-tro-sinh-vien), [Tuyển sinh](https://vgs.edu.vn/vi/tuyen-sinh-vi) | 390 px: banner, nội dung hỗ trợ, khối giá trị; mở/đóng vùng tìm kiếm |

### Tương tác và mức độ kiểm chứng

- Đã trực tiếp mở menu VLU desktop, menu mobile VLU/VGS và nhóm con; mở tìm kiếm VGS, bấm mở chi tiết chương trình, cuộn qua các khối có hiệu ứng. Viewport điện thoại là mô phỏng 390 × 844, chưa phải kiểm tra trên thiết bị cảm ứng thật.
- Hover được đối chiếu qua CSS đang tải của trang: VLU có ảnh scale(1.1), liên kết đỏ/gạch chân và underline scaleX; VGS có scale 1.05, đổi màu chữ/nền và underline. Công cụ trình duyệt trong phiên khảo sát không có thao tác hover con trỏ độc lập, nên không coi đây là kiểm thử trực tiếp mọi trạng thái hover.
- VGS có transition màu khoảng 300 ms, header/logo khoảng 500 ms với cubic-bezier(0.4, 0, 0.2, 1). Đã quan sát nội dung chuyển từ opacity 0 sang hiển thị sau khi cuộn/tải; chưa đo frame-by-frame toàn bộ animation.
- Một số ảnh xuất hiện trễ khi chụp ngay sau điều hướng; đánh giá bố cục dựa thêm vào trạng thái đã tải. Không đưa độ trễ tải ảnh đó vào Alumni Hub.

### Cách áp dụng

Alumni Hub giữ nhận diện và tài nguyên sẵn có. Áp dụng header hai tầng desktop, banner có vạch đỏ và nền tối trung tính từ VLU; menu mobile một cột rộng theo VGS. Giữ reveal một lần 500 ms và hover ảnh nhẹ 1.035 phù hợp việc đọc/tìm thông tin. Không sao chép nguyên bộ chữ riêng vlgDisplay/vlgSans/vlgGrotesk của VGS hoặc các hiệu ứng chiếm toàn màn hình vào luồng tài khoản/việc làm.

### Kiểm tra trực tiếp hover và animation trên Alumni Hub

Lần kiểm tra tiếp theo đã đặt con trỏ thật lên các phần tử và xác nhận `:hover` trong DOM đang chạy, kết hợp chụp màn hình và đọc computed style. Phần này bổ sung cho việc đối chiếu CSS website nguồn ở trên.

| Thành phần | Trước tinh chỉnh | Kết quả kiểm tra sau tinh chỉnh |
| --- | --- | --- |
| Menu desktop | Underline 240 ms, chữ đổi màu tức thì | Chữ đỏ và underline cùng 200 ms; giữ dấu trang hiện tại |
| Nút header / banner | Header 180–240 ms, banner bị CSS trang chủ ghi đè thành 160 ms | Cả hai 200 ms cùng easing; đã kích hoạt hover thật và thấy nền đổi màu |
| Thẻ sự kiện trang chủ | Khung nâng 4 px; ảnh 600 ms | Computed transform khung `none`; ảnh tiến tới scale 1.035 trong 500 ms |
| Thẻ trang Sự kiện | Khung nâng 3 px/200 ms và bóng riêng | Khung đứng yên; bóng dùng token chung; ảnh 500 ms, đo scale 1.0346 khi đang kết thúc hover |
| Tin ngắn | Tiêu đề đổi đỏ tức thì | Chuyển màu 200 ms; ảnh nhỏ giữ nguyên để không lấn chữ |
| Tin trong danh sách | Ảnh có zoom nhưng vùng ảnh chưa cắt nội dung | Đã xác nhận hover scale khoảng 1.035/500 ms và `overflow: hidden` ở vùng ảnh |
| Thẻ việc làm | Viền/bóng 160 ms; giữ vị trí riêng | Giữ thẻ ổn định để thao tác lưu/xem thông tin; viền/nền/bóng dùng 200 ms cùng easing |
| Banner | Zoom nền 1.025 theo hover toàn banner | Đã rê chuột lên banner/nút và đo transform ảnh `none` |
| Reveal khi cuộn | 500 ms, easing khác CSS chung | Quan sát nội dung đi từ opacity gần 0 tới 1, translate 16 px về none; dùng easing chung, chạy một lần |
| Menu mobile 390 px | Xuất hiện 180 ms | Đã mở trực tiếp: animation 200 ms; focus vào menu, khóa cuộn nền; Escape đóng/trả focus và khôi phục cuộn |

Các quy tắc giảm chuyển động vẫn giữ nguyên: bỏ reveal bằng JavaScript, tắt thời gian chuyển động CSS và không zoom ảnh. Lần này chưa đổi tùy chọn giảm chuyển động của hệ điều hành để kiểm tra trực tiếp chế độ đó. Kiểm tra hover chỉ áp dụng các mẫu trên, không tuyên bố đã kiểm thử mọi nút hoặc màn hình có đăng nhập.

Đã chạy thêm bản production build ở máy local và hover trực tiếp thẻ Sự kiện/Tin tức: khung sự kiện giữ transform none, ảnh dùng transition 500 ms, tiêu đề tin dùng transition màu 200 ms đúng như môi trường dev; không ghi nhận lỗi console trong tab production. Máy chủ kiểm tra tạm đã được dừng sau khi xem.

### Kiểm tra bản áp dụng

- Đã xem local ở desktop 1280 px và mobile 390 px: trang chủ, sự kiện, tin tức, bài tin, dịch vụ, việc làm và cộng đồng (các trang được chọn theo thành phần dùng chung).
- Menu mobile: đo hàng liên kết 64 px; mở chuyển focus vào Tin tức, khóa cuộn body; Escape đóng menu, trả focus về nút Mở menu và khôi phục overflow.
- Không phát hiện tràn ngang trên các mẫu mobile đã đo. Các trang công khai tiếp tục tải nội dung từ backend local.
- Lint, typecheck, build và 31 bài test đạt. Hai bài test HTTP cần chạy ngoài sandbox vì kết nối loopback bị EACCES trong sandbox.
- Chưa kiểm tra trên điện thoại thật, chưa kiểm tra toàn bộ luồng tài khoản/đăng ký sau thay đổi giao diện này. Không triển khai lên môi trường đang vận hành.

### Rà soát trang con và khu vực thành viên, ngày 30/11/2026

Đã tạo một tài khoản Alumni mẫu riêng trong database local theo yêu cầu người dùng để đăng nhập kiểm tra, không thay đổi tài khoản có sẵn. Không ghi thông tin đăng nhập vào mã nguồn hoặc tài liệu.

| Nhóm trang | Kiểm tra trực tiếp | Điều chỉnh |
| --- | --- | --- |
| Chi tiết sự kiện | Desktop 1280 px, mobile 390 px; tiêu đề, poster, thông tin và nút đăng ký | Hiện h1 thay vì ẩn; breadcrumb; ảnh contain có giới hạn chiều cao; xanh đậm/đỏ nhận diện; bỏ khoảng trắng min-height 1100 px; nội dung 16 px |
| Tài khoản | Đăng nhập, đăng ký, khôi phục mật khẩu trên desktop/mobile | Màu đỏ và focus cùng token; nút bo 8 px; ô nhập tối thiểu 44 px; trang khôi phục có khung trắng, lời dẫn và biểu mẫu 16 px |
| Thẻ và dịch vụ | Trang thẻ sau đăng nhập, thông tin điều kiện, dịch vụ đang trống | Nhóm thông tin thẻ hai cột desktop/một cột mobile; tiêu đề vạch đỏ; trạng thái trống dịch vụ nằm trong khung nội dung |
| Hồ sơ nghề nghiệp | Desktop 1280 px, mobile 390 px và đo ở 320 px; mở/đóng hộp chỉnh sửa | Nền trung tính; tab 3 cột desktop/2 cột mobile, không còn scrollbar ngang; phản hồi màu 200 ms cùng easing |
| Nghề nghiệp | Chi tiết tin, việc làm đã lưu, lịch sử ứng tuyển, thông báo, kho CV, danh sách tin và bước đầu đăng tin | Ô tìm kiếm/biểu mẫu 16 px; bộ lọc 44 px; cỡ chữ thao tác lớn hơn; tùy chọn thông báo xếp một cột mobile; sửa biểu tượng phóng lớn ở thanh ứng tuyển cố định thành 20 px, nút 48 px |
| Cộng đồng | Bảng tin, danh bạ, hồ sơ thành viên và trang bài viết/bình luận trên mobile | Kiểm tra bố cục, vùng cuộn và reveal; tiếp tục dùng bộ nhận diện/chuyển động chung |

- Đã lưu một tin mẫu vào tài khoản kiểm thử để xem trạng thái danh sách có dữ liệu. Lịch sử ứng tuyển kiểm tra trạng thái trống; không gửi đơn, đăng bài, tải CV hay gửi yêu cầu khôi phục mật khẩu.
- Hover thật trên nút đăng ký sự kiện: màu kết thúc rgb(169, 21, 40), transition 0.2 s. Thanh ứng tuyển mobile sau sửa cao khoảng 73 px, biểu tượng 20 px, nút 48 px.
- Các mẫu đã đo gồm sự kiện, khôi phục mật khẩu, hồ sơ, thông báo và bài viết cộng đồng: scrollWidth không vượt viewport. Tab hồ sơ không tràn vùng chứa ở 320, 390 và 1280 px.
- Không ghi nhận lỗi console trong tab kiểm tra cuối lượt. Đây là kiểm tra bằng viewport trình duyệt, chưa kiểm tra điện thoại thật, dữ liệu đầy đủ mọi trạng thái ứng tuyển hay từng bước gửi duyệt đăng tuyển.
- Thay đổi thực hiện ở local, chưa triển khai. Lint, typecheck, production build và 31 bài test đạt.

Quy trình tinh chỉnh tham khảo **unslop** của Damir Sokolovsky (@heydamir), CC BY 4.0.
