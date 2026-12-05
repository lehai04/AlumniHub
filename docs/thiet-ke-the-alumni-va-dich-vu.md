# Thẻ Alumni và Dịch vụ

Trang công khai tổng hợp tại `/alumni-card`. Theo ảnh tham chiếu mới, menu có Tin tức, Sự kiện, Việc làm, Cộng đồng, Dịch vụ và Thẻ Alumni; mục Dịch vụ mở `/alumni-card#services`, không tạo trang nghiệp vụ độc lập. Nút Thẻ của tôi giữ trên header. `/services`, `/services#benefits` và `/services#library` tiếp tục chuyển sang phần tương ứng. Nội dung hiệu lực đọc từ API Dịch vụ và biên tập tại `/admin/services`.

## Mẫu thẻ hiện hành và tài nguyên ZIP

Người dùng đã xác nhận đổi cả mẫu thẻ sang bản đỏ của ảnh tham chiếu mới. `the-do-van-lang.tsx` dựng thẻ bằng HTML/SVG: logo trắng, nền đỏ burgundy, sóng sáng vàng trên thẻ banner, biểu tượng chim cách điệu trên thẻ thành viên. Tên hạng lấy từ vai trò thật. Ba ảnh ZIP thứ hai vẫn được giữ nguyên tại `apps/frontend/public/assets/alumni-cards/official/` để tham khảo trong CMS:

| Hạng | Vai trò backend | Ảnh | Màu |
| --- | --- | --- | --- |
| VLU Alumni — Thành viên | Mặc định khi có thẻ | `2.png` | Navy |
| VLU Connect — Gắn kết | `engagement` còn hiệu lực | `4.png` | Burgundy |
| VLU Ambassador — Đại sứ | `ambassador` còn hiệu lực | `6.png` | Gold |

Nếu có cả hai vai trò, thẻ Đại sứ được ưu tiên. Chỉ sử dụng vai trò đang có hiệu lực do backend trả về; chỉnh nội dung giới thiệu hạng trong CMS không thay đổi quyền tài khoản.

Thẻ mặc định mới không sử dụng chữ “Họ Tên / Mã ALN” gắn sẵn trong PNG. Thông tin chủ thẻ, ngành, khóa, mã Alumni và ngày cấp thật hiển thị bên cạnh, như bố cục tham chiếu. Không sinh barcode mới. ZIP thứ nhất có tên và barcode mẫu nên không được đưa vào tài nguyên công khai. Các ID mẫu ZIP mặc định của bản CMS trước được diễn giải thành mẫu đỏ khi đọc; ảnh minh họa tùy chỉnh do Admin thêm vẫn chọn được.

Theo yêu cầu bổ sung, thẻ cá nhân đã duyệt hiển thị trực tiếp họ tên và mã Alumni lấy từ `/api/applications/mine`. Không lấy tên hoặc mã từ URL hay dữ liệu mẫu. Banner giới thiệu vẫn là mẫu chung. Tên dài được xuống tối đa hai dòng trên mặt thẻ, có đầy đủ tên trong mô tả truy cập/tooltip và phần thông tin kế bên. Quản lý và xét duyệt hạng theo đề xuất đã được chấp thuận được bổ sung tại `/admin/card-tiers`; xem [quy trình vận hành](quan-ly-hang-the.md).

## Giao diện và nội dung

Màn hình mặc định theo ảnh mới: banner cong có đường viền đỏ, khung Thẻ của tôi với tiêu đề bên trong, ba ô giới thiệu có icon bên trái, đối tượng và hạng thẻ hai cột, giới thiệu CLB, hai carousel nhân sự thấp có nút ở hai mép và chấm chỉ vị trí, hàng bốn ảnh hoạt động, footer burgundy. Dịch vụ/chính sách chỉ mở khi truy cập `#services`, `#benefits` hoặc `#library`; FAQ mở qua `#faq`. Các phần này vẫn dùng dữ liệu CMS và liên kết chức năng thật, đồng thời không làm thay đổi bố cục mặc định của ảnh tham chiếu. Album giữ ảnh đầy đủ trong lightbox; thumbnail hiển thị ảnh đầu tiên. Toàn bộ card nhân sự có liên kết hồ sơ khi CMS cung cấp URL.

Hồ sơ chờ duyệt không có hình thẻ cá nhân hoặc barcode. Khách có CTA đăng nhập/đăng ký theo cấu hình backend. Hồ sơ đã duyệt có chi tiết thẻ, liên kết sự kiện, hồ sơ nghề nghiệp, lịch sử ứng tuyển và đề nghị/đề cử vai trò. Dữ liệu riêng tư chỉ đọc qua `/api/applications/mine` với cookie chủ phiên.

CMS không tự tạo nhân sự hay ảnh hoạt động chính thức. Các danh sách chưa có dữ liệu được công bố hiển thị trạng thái trống. Backend cấp thẻ hiện chỉ hỗ trợ chờ duyệt và đã cấp; không bổ sung nghiệp vụ từ chối hoặc yêu cầu bổ sung hồ sơ trong thay đổi này.

## CMS

Mở `/admin/pages/alumni-card`, hoặc chọn **Thẻ Alumni và Dịch vụ** trong menu quản trị. Admin có thể:

- Sửa tiêu đề, mô tả, nền, căn chỉnh ảnh, mẫu thẻ minh họa và nhãn nút trên banner; ẩn banner. CTA tài khoản vẫn theo trạng thái thật.
- Sửa giới thiệu, đối tượng, hạng thẻ, thứ tự và liên kết dịch vụ.
- Quản lý giới thiệu CLB, sứ mệnh, mục tiêu, hoạt động tiêu biểu và hướng dẫn/liên kết tham gia.
- Quản lý riêng nhân sự CLB và Ban liên lạc: họ tên, chức vụ, ảnh, mô tả, khoa, khóa, nhiệm kỳ, đơn vị; kéo tay nắm hoặc dùng nút lên/xuống để sắp xếp.
- Quản lý album nhiều ảnh, ảnh đại diện đầu tiên, ngày, chú thích, nội dung và bài viết liên quan.
- Thêm, sửa, ẩn, sắp xếp FAQ và nhóm câu hỏi.
- Lưu bản nháp, xem trước bằng các component của trang công khai và công bố theo revision. Nội dung chưa lưu không thể công bố; revision cũ bị từ chối để tránh ghi đè thay đổi của người khác.

Ảnh nhận JPG, PNG và WebP, tối đa 2 MB và 40 triệu điểm ảnh. Backend giải mã ảnh bằng sharp, kiểm tra MIME, dung lượng, giới hạn pixel và từ chối ảnh nhiều trang/ảnh lỗi. Hình gốc được giữ nguyên; fit, vị trí ngang/dọc và mức phóng lưu riêng để tạo khung cắt không phá hủy ảnh. Có xem trước, căn khuôn mặt, giữ trọn ảnh tập thể, gỡ và thay ảnh. Thẻ luôn hiển thị theo tỷ lệ gốc; lightbox giữ toàn bộ ảnh và hỗ trợ bàn phím, nút, ESC, vuốt ngang.

Nội dung dùng văn bản thuần và được React escape. Backend xác thực schema lồng nhau, URL, ID, ngày, thông tin ảnh và giới hạn dữ liệu; loại bỏ mục bị ẩn khỏi phản hồi công khai. Ảnh upload chỉ có URL công khai khi được gắn vào mục đã công bố và đang hiển thị. File nháp được xem qua route Admin có kiểm tra quyền.

## Dữ liệu và API

Không thêm migration và không ghi dữ liệu khởi tạo lên database đang dùng. Tái sử dụng bảng `website_page_cms` với `draft`/`published`, thêm chuỗi JSON có schema `content.alumniHub`; các trường nội dung cũ được giữ khi lưu.

Tái sử dụng:

- `GET /api/pages/alumni-card`: nội dung công khai đã lọc mục ẩn.
- `GET/PATCH /api/admin/pages/alumni-card`: đọc/lưu nháp, chỉ Admin.
- `POST /api/admin/pages/alumni-card/publish`: công bố với revision.
- `/api/(admin/)pages/alumni-card/image`: ảnh nền trang hiện có.
- `GET /api/services`: ưu đãi/thư viện đã công bố và đang hiệu lực.
- `GET /api/applications/mine`: hồ sơ chủ phiên.

Mở rộng route ảnh: `PUT/GET/DELETE /api/admin/pages/alumni-card/images/alumni<32 ký tự hex>` và `GET /api/pages/alumni-card/images/alumni<32 ký tự hex>`. Ảnh được lưu trong cùng tài liệu CMS để kế thừa ranh giới nháp/công bố. Giới hạn mỗi mục 30 ảnh, mỗi nhóm 100 mục, tài liệu nội dung 90.000 ký tự và tổng khóa tài liệu 210 để chặn tải dữ liệu không giới hạn; mọi mục đã công bố đều xem được bằng carousel, không cắt danh sách ở frontend.

## Tệp chính

- `apps/frontend/app/(public)/alumni-card/`: trang, trạng thái cá nhân, ảnh/lightbox, các section, CSS và loading.
- `the-do-van-lang.tsx`, `doi-chieu-anh-mau.css` trong thư mục trên: thẻ đỏ và các tỷ lệ/chi tiết đối chiếu ảnh mới. Các hiệu chỉnh header/footer được giới hạn trên trang Thẻ Alumni.
- `apps/frontend/app/components/horizontal-draggable-carousel.tsx`: Pointer Events, cuộn cảm ứng tự nhiên, snap, bàn phím và trạng thái nút độc lập.
- `apps/frontend/lib/noi-dung-the-alumni.ts`: kiểu dữ liệu và nội dung mặc định từ yêu cầu đã xác nhận.
- `apps/frontend/lib/the-alumni-ca-nhan.ts`: đọc hồ sơ theo phiên, chọn mẫu theo vai trò.
- `apps/frontend/app/admin/pages/[page]/bien-tap-the-alumni.tsx`: trình quản trị và xem trước.
- `apps/backend/src/noi-dung-the-alumni.ts`: schema, lọc nội dung và quyền xem ảnh công khai.
- `apps/backend/src/noi-dung-trang-chu.ts`, `may-chu-http.ts`: mở rộng lưu CMS và route ảnh có phân quyền.
- `apps/frontend/app/api/[...path]/route.ts`: cho phép riêng route ảnh Alumni Admin có năm đoạn, giữ nguyên giới hạn của các route khác.

Các tệp điều hướng, header, footer, trang Dịch vụ cũ và danh sách menu quản trị được cập nhật để nối các chức năng này. Thêm sharp làm dependency trực tiếp của backend; không thêm thư viện carousel.

## Kiểm chứng

Chạy `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test` và `npm.cmd run build`. Kiểm thử tích hợp chạy sau build bằng `node scripts/kiem-tra-the-alumni.mjs`; cần Docker và Chrome local.

Script tích hợp không đọc `.env`. Nó tạo PostgreSQL tạm, áp dụng migration, chạy backend và Next production trên cổng loopback ngẫu nhiên; kiểm tra CMS, quyền, bản nháp/công bố, chính sách hiệu lực, cấp thẻ, dữ liệu riêng tư và giao diện tại 1440/768/390/320 px. Dữ liệu nhân sự/album kiểm thử chỉ tồn tại trong database tạm. Container và tiến trình thử nghiệm được dọn sau khi chạy.

Ảnh chụp, log và kết quả được lưu tại `artifacts/alumni-card-review/`. `final-1440.png` và `final-390.png` dùng nội dung mặc định, sau khi bỏ fixture trên database tạm. Các ảnh khác minh họa ca kiểm thử, không phải nhân sự hay hoạt động chính thức.

Kết quả nghiệm thu: typecheck và build production thành công; 35/35 test backend đạt. Kiểm thử tích hợp đạt sáu nhóm kiểm tra, gồm các kích thước màn hình nêu trên, kéo chuột/bàn phím, đóng/mở FAQ, lightbox/đổi ảnh/vuốt, chuyển đường dẫn Dịch vụ cũ, dữ liệu thẻ theo phiên và luồng CMS qua lớp proxy thật. Upload và sắp xếp nhân sự được kiểm tra bằng thao tác trình duyệt, sau đó đối chiếu dữ liệu đã công bố. Không ghi nhận lỗi console trong các ca nghiệm thu. Xem `artifacts/alumni-card-review/results.json` và log kiểm tra để đối chiếu.



## Mẫu thẻ và giao diện giới thiệu — 02/12/2026

- Thay nền thẻ bằng ba mẫu chim hạc / trống đồng mới: Alumni xanh navy, Connect đỏ burgundy, Ambassador vàng. Nền WebP đặt tại `apps/frontend/public/assets/alumni-cards/crane/`, được tách chữ từ ảnh tham chiếu bằng imagegen; đây là nền dựng lại từ ảnh, không phải tệp thiết kế gốc.
- `the-do-van-lang.tsx` tiếp tục dùng tên, mã Alumni và mã vạch Code 128 của người đăng nhập. Logo, tiêu đề, hạng và dữ liệu cá nhân là lớp HTML riêng; ảnh nền không chứa thông tin cá nhân. Barcode xem trước chỉ là họa tiết; bản tải xuống giữ PNG đen trên trắng.
- `HubIntroduction` trong `noi-dung-trang-the.tsx` dùng bố cục bốn khối theo ảnh tham chiếu: giới thiệu, ảnh ba hạng thẻ, đối tượng nhận thẻ và vai trò. Danh sách vai trò dùng biểu tượng vương miện hồng / đỏ cam / vàng; nội dung các mục và trạng thái ẩn/hiện tiếp tục lấy từ CMS. Đoạn giới thiệu đối tượng nhận thẻ dùng nội dung từ ảnh tham chiếu.
- `gioi-thieu-alumni.css` giới hạn phạm vi trong `.alumni-overview`, dùng nền trắng ngà, điểm nhấn đỏ Văn Lang và chuyển về một cột ở màn hình nhỏ. Ảnh bên phải dùng nguyên ảnh thứ hai người dùng cung cấp tại `apps/frontend/public/assets/alumni-cards/three-membership-tiers.png`, giữ đầy đủ tỷ lệ và không cắt nội dung.
- Quy trình tinh chỉnh giao diện tham khảo unslop của Damir Sokolovsky (@heydamir), CC-BY-4.0.
