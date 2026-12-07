/**
 * VAI TRÒ: Danh mục trang dùng chung cho menu và quản trị.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export const publicPages = {
  news: {
    label: "Tin tức",
    title: "Tin tức Alumni",
    description: "Cập nhật từ Nhà trường và cộng đồng cựu sinh viên Văn Lang.",
    image: "/images/tin-tuc/banner-tin-tuc.png",
  },
  events: {
    label: "Sự kiện",
    title: "Sự kiện cựu sinh viên",
    description: "Xem lịch hoạt động, địa điểm và tình trạng đăng ký.",
    image: "/images/su-kien/banner-su-kien-thiet-ke.png",
  },
  career: {
    label: "Việc làm",
    title: "Career Hub",
    description:
      "Tìm việc, ứng tuyển và đăng tuyển trong cộng đồng cựu sinh viên.",
  },
  community: {
    label: "Cộng đồng",
    title: "Cộng đồng Alumni",
    description:
      "Bảng tin, bài viết và kết nối trong cộng đồng cựu sinh viên Văn Lang.",
  },
  services: {
    label: "Dịch vụ",
    title: "Ưu đãi và Thư viện",
    description:
      "Tra cứu ưu đãi Alumni và quyền sử dụng thư viện của Trường Đại học Văn Lang.",
  },
  "alumni-card": {
    label: "Thẻ Alumni",
    title: "Thẻ Alumni Văn Lang",
    description:
      "Tấm thẻ kết nối bền vững giữa cựu sinh viên và Trường Đại học Văn Lang, mở ra hệ sinh thái ưu đãi, dịch vụ và cơ hội đồng hành lâu dài.",
  },
} as const;

export type PublicPage = keyof typeof publicPages;

export const publicNavigation = [
  ...Object.entries(publicPages)
    .filter(([page]) => page !== "services")
    .map(([page, { label }]) => ({
      href: `/${page}`,
      label,
    })),
  { href: "/giving", label: "Đồng hành & Tài trợ" },
];

export function isPublicPage(page: string): page is PublicPage {
  return Object.hasOwn(publicPages, page);
}

export function publicPageFields(page: PublicPage) {
  const { title, description } = publicPages[page];
  return {
    title: ["Tiêu đề trang", title],
    description: ["Nội dung giới thiệu", description],
    imageAlt: ["Mô tả ảnh", ""],
    linkLabel: ["Chữ hiển thị của link", ""],
    linkUrl: ["Địa chỉ link nội bộ hoặc HTTP/HTTPS", ""],
  } as const;
}
