# Nghiệm thu modal ứng tuyển — 30/11/2026

Đã triển khai trực tiếp trong mã nguồn Alumni Hub theo ảnh tham chiếu: desktop hai cột, header/footer cố định, nội dung cuộn riêng; mobile toàn màn hình với hướng dẫn thu gọn, safe area và kích thước theo VisualViewport.

## Hành vi đã triển khai

- Thông tin vị trí và doanh nghiệp lấy từ tin đang chọn; thông tin liên hệ lấy từ hồ sơ đăng nhập và chỉ chỉnh sửa cho lần ứng tuyển.
- Hai phương thức CV loại trừ nhau: chọn CV sở hữu hoặc tải CV mới bằng chọn tệp/kéo thả. Hiển thị định dạng, ngày thêm và dung lượng nếu có; xem CV qua endpoint được xác thực hiện có.
- Đọc giới hạn dung lượng và MIME từ `GET /api/career/cvs/config`, dùng cùng chính sách với backend. Mặc định thực tế là 5 MB, không tăng lên 10 MB. Backend tiếp tục kiểm tra chữ ký và nội dung PDF/DOC/DOCX.
- Tên CV có thể chỉnh sửa; hiển thị tệp, thay/xóa lựa chọn, tiến trình upload, loading và lỗi dễ hiểu. Kho tối đa 5 CV theo nghiệp vụ hiện tại.
- Thư giới thiệu tùy chọn, giới hạn giao diện 1.000 ký tự trong giới hạn backend 4.000; giữ câu hỏi sàng lọc hiện có.
- Consent mặc định bỏ chọn; chỉ cho gửi khi đủ dữ liệu hợp lệ. Ghi nhận consent tại backend như hiện tại.
- Giữ CV vừa tải và chuyển sang CV đã có trước khi gửi hồ sơ. Nếu bước apply lỗi, thử lại bằng CV đó, không tải thêm bản trùng.
- Chỉ hiện thành công khi API trả xác nhận và mã hồ sơ. Hiển thị thời điểm nộp do backend trả; dẫn đến lịch sử ứng tuyển hoặc tìm việc. Đóng modal cập nhật trang bằng router refresh, không reload toàn bộ trình duyệt.
- Focus trap, Escape, khôi phục focus khi hủy, xác nhận bỏ thay đổi, ngăn double click và ngăn đóng khi đang gửi. Khi thành công chuyển focus đến tiêu đề.
- Trạng thái hết hạn/đóng lấy từ backend; kiểm tra lại định kỳ khi modal mở và backend vẫn kiểm tra tại thời điểm gửi.

## Kết quả kiểm thử

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run typecheck` | Qua backend và frontend |
| Biome trên 13 file mã nguồn liên quan | Qua, không lỗi/cảnh báo |
| `npm test` | 32/32 qua |
| `node scripts/kiem-tra-nen-tang-nghe-nghiep.mjs --modal` | 45 kiểm tra PostgreSQL/HTTP và bộ kiểm tra trình duyệt qua |
| Desktop 1440, tablet 820, mobile 390 | Không tràn ngang; header/footer nằm trong modal |
| PDF sai chữ ký | Bị từ chối ở giao diện |
| CV mới → apply lỗi giả lập có chủ đích → retry thật | 1 upload, 2 lần gọi apply, đúng 1 CV mới và 1 hồ sơ được lưu |
| Ứng tuyển bằng CV đã lưu | API và database xác nhận thành công, không tăng số CV |
| Thay thông tin liên hệ khi ứng tuyển | Snapshot dùng thông tin mới; hồ sơ cá nhân không đổi |
| Consent, focus trap, Escape và focus sau khi hủy | Qua |
| Mobile mở mới | Accordion hướng dẫn mặc định thu gọn |
| Lỗi JavaScript runtime trong các luồng kiểm tra | Không có page error |

Kiểm thử dùng PostgreSQL Docker tạm và dữ liệu QA; container tự dọn sau khi chạy. Thất bại apply đầu tiên được chèn tại trình duyệt để kiểm tra phục hồi; upload và các lần apply thành công dùng API/backend/database thật. Luồng sản phẩm không dùng mock.

Ảnh và bằng chứng: `artifacts/modal-ung-tuyen/1440.png`, `820.png`, `390.png`, `mobile-existing.png`, `success.png`, `results.json`. Trong JSON, trường width là chiều rộng khung modal đo được.

Phạm vi kiểm tra trình duyệt là Chromium với viewport tương ứng; chưa kiểm tra trên iPhone/iPad vật lý hoặc bàn phím ảo Safari. Các cảnh báo dev của trang có sẵn về tối ưu ảnh LCP không phải lỗi runtime của modal.

## File thay đổi

| File | Nội dung |
| --- | --- |
| `apps/frontend/app/(public)/career/gui-ung-tuyen.tsx` | Vòng đời dialog, focus, đóng/hủy, success state, VisualViewport |
| `apps/frontend/app/(public)/career/ho-so-ung-tuyen.tsx` | Form, CV cũ/mới, upload, validation, consent, retry và hướng dẫn |
| `apps/frontend/app/(public)/career/thiet-ke-modal-ung-tuyen.css` | Giao diện responsive theo tham chiếu |
| `apps/frontend/app/(public)/career/bieu-mau-viec-lam.tsx` | Bỏ ApplyForm cũ sau khi chuyển sang component chuyên biệt |
| `apps/frontend/app/(public)/career/jobs/[id]/page.tsx` | Điểm tích hợp modal trên trang chi tiết |
| `apps/frontend/lib/viec-lam.ts` | Kiểu metadata CV: ngày thêm, dung lượng |
| `apps/backend/src/tep-ho-so-nghe-nghiep.ts` | Xuất chính sách CV dùng chung với validator |
| `apps/backend/src/may-chu-http.ts` | Endpoint cấu hình CV trong nhánh yêu cầu đăng nhập Alumni hiện có |
| `apps/backend/src/nen-tang-nghe-nghiep.ts` | Trả dung lượng CV bằng octet_length, không trả nội dung tệp trong danh sách |
| `apps/backend/tests/nen-tang-nghe-nghiep.test.ts` | Kiểm tra giới hạn cấu hình thống nhất với validator |
| `scripts/kiem-tra-modal-ung-tuyen.mjs` | Kiểm tra trình duyệt với backend và database thật |
| `scripts/kiem-tra-nen-tang-nghe-nghiep.mjs` | Thêm tùy chọn --modal vào kiểm tra tích hợp tách biệt |
| `apps/frontend/next.config.mjs` | ALUMNI_QA_DEV cho thư mục build riêng, tránh ảnh hưởng phiên dev đang chạy |
| `apps/frontend/tsconfig.json` | Next bổ sung đường dẫn kiểu sinh tự động của .next-qa |
| `.gitignore` | Bỏ qua build .next-qa |
| `docs/nghiem-thu-modal-ung-tuyen.md` | Báo cáo này |
