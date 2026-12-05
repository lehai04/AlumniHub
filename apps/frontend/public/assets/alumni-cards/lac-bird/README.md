# Nền thẻ chim Lạc

Nguồn tham chiếu: ảnh “Bộ ba thẻ dập chìm chim Lạc.png” do người dùng cung cấp ngày 03/12/2026.
Tạo bằng công cụ imagegen tích hợp, chế độ chỉnh sửa ảnh tham chiếu. Bản gốc được giữ nguyên.

- `member-background.png`: thẻ trên cùng, xanh navy, chim Lạc khắc chìm cùng tông.
- `engagement-background.png`: thẻ giữa, đỏ burgundy, chim Lạc và trống đồng chìm.
- `ambassador-background.png`: thẻ dưới cùng, đen than, chim Lạc và trống đồng chìm.

Prompt chung: Tách riêng nền của đúng thẻ tương ứng từ ảnh tham chiếu, giữ màu, bố cục chim Lạc, họa tiết khắc chìm và chất liệu hạt mịn. Xóa toàn bộ chữ, logo, tên, mã, vạch dọc và mã vạch; tái tạo nền phía dưới. Xuất mặt phẳng chữ nhật nằm ngang tỷ lệ 2:1 tràn viền, không phối cảnh, không nền kem bên ngoài, không chữ, không chim kim loại sáng hoặc nổi 3D.

Prompt Member: chỉ dùng thẻ navy trên cùng; giữ chim Lạc nét xanh tối, không thêm trống đồng.
Prompt Connector: chỉ dùng thẻ burgundy giữa; giữ trống đồng và chim Lạc đỏ tối cùng tông.
Prompt Ambassador: chỉ dùng thẻ đen dưới cùng; giữ trống đồng tối và điểm sáng ấm rất nhỏ trên đuôi chim.

Logo, tiêu đề, hạng, tên và mã thẻ được dựng bằng component ReferenceAlumniCard. Tên và mã chỉ lấy từ hồ sơ chủ thẻ đã được duyệt; mã vạch thật được lấy từ API riêng của phiên đăng nhập. Không đưa thông tin cá nhân trong ảnh tham chiếu vào asset công khai.
