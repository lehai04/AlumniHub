/**
 * VAI TRÒ: Danh mục và dữ liệu dịch vụ dành cho cựu sinh viên.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export type ServiceContent = {
  id: string;
  category: "benefits" | "library";
  title: string;
  body: string;
  starts_at: string;
  ends_at: string | null;
  status: "draft" | "submitted" | "published" | "withdrawn";
  revision: number;
};

export const serviceLabels = { benefits: "Ưu đãi Alumni", library: "Thư viện" };
