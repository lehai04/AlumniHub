# Ẩn ngành Truyền thông đa phương tiện — 10/12/2026

Gỡ lựa chọn mã `7320104` khỏi `vluMajorGroups`, nguồn danh sách ngành cho biểu mẫu đăng ký hồ sơ Alumni tại `/account`. Các nhóm và ngành còn lại giữ nguyên. Đây là thay đổi danh sách hiển thị; hồ sơ đã lưu và API/DB không thay đổi.

## Kiểm tra

- PASS: đối chiếu danh sách với HEAD, chỉ loại mã `7320104`.
- PASS: `npm run lint` (98 warnings, 25 infos có sẵn), `npm run format:check`, `npm run typecheck`, `npm test` (56/56), `npm run build` (backend và frontend).
- PASS: review diff và `git diff --check`.
- NOT RUN: browser/device/E2E và smoke API/DB; thay đổi chỉ nằm ở danh sách lựa chọn phía frontend.

Các lệnh chạy trên working tree hiện tại có thay đổi hiện đại hóa chưa commit từ trước; kết quả không chứng nhận riêng một checkout sạch của commit này. Commit ẩn ngành chỉ chứa danh sách ngành và ghi chú này.

## Nợ kiểm chứng

Chưa xác nhận dropdown trên trình duyệt hoặc website đã triển khai. Cần kiểm tra `/account` trên môi trường nghiệm thu trước phát hành; build không thay thế E2E và push Git không chứng nhận production đã cập nhật.
