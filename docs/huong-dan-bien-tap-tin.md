# Soạn tin tức có định dạng

1. Vào **Quản trị → Tin tức**, nhập tiêu đề và tạo bản nháp để mở bộ soạn thảo.
2. Dùng thanh công cụ để chọn phông, cỡ chữ, màu, tiêu đề, đậm/nghiêng/gạch chân, căn lề, danh sách, bảng và liên kết. Chèn ảnh bằng **Chèn ảnh trong bài** hoặc dán ảnh từ clipboard.
3. **Nhập từ Word** nhận `.docx` tối đa 20 MB. Chọn thêm vào cuối bài hoặc thay toàn bộ nội dung. Tệp `.doc` cần được lưu thành `.docx` trong Word trước khi nhập.
4. Dán bằng **Ctrl+V** để giữ định dạng có trong clipboard; **Ctrl+Shift+V** để dán văn bản thuần. Một số nguồn chỉ sao chép văn bản, không cung cấp định dạng hoặc ảnh cho trình duyệt.
5. Bấm **Mở bản xem trước**, chọn máy tính hoặc điện thoại. Khung này dùng cùng thành phần và CSS với trang công khai, bao gồm nội dung đang chỉnh chưa lưu.
6. **Lưu bản nháp** rồi **Công bố**. Bài đang công khai không đổi trong lúc chỉnh nháp.

Ảnh trong bài hỗ trợ JPG, PNG, WebP, tối đa 2 MB/ảnh và 100 ảnh/bài. Ảnh nháp yêu cầu phiên admin; ảnh chỉ được công khai khi bài đã công bố thực sự tham chiếu tới ảnh đó. Bài cũ dạng văn bản giữ nguyên cách hiển thị, không tự chuyển chuỗi HTML cũ thành mã thực thi.

Nhập Word giữ định dạng chữ, căn lề, thụt lề, danh sách, bảng, ảnh và liên kết thông thường. Khổ giấy, ngắt trang, đầu/chân trang, đối tượng nổi, công thức, SmartArt và phông không có trên máy người đọc không được bảo đảm giống bản in Word. Nội dung không được gửi tới dịch vụ chuyển đổi bên ngoài.

Khi triển khai phiên bản này, chạy migration `020_news_inline_images.sql` bằng quy trình migration sẵn có trước khi dùng chức năng tải ảnh nội dung.
