/**
 * VAI TRÒ: Danh mục điều hướng của khu quản trị.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export const contentMenu = [
  {
    href: "/admin/pages/alumni-card",
    label: "Thẻ Alumni và Dịch vụ",
    description: "Banner, giới thiệu thẻ, CLB, nhân sự, album và FAQ",
  },
  {
    href: "/admin/homepage",
    label: "Trang chủ",
    description: "Nội dung và ảnh trang chủ",
  },
  {
    href: "/admin/news",
    label: "Tin tức",
    description: "Soạn bài, biên tập ảnh và công bố tin",
    also: "/admin/items/news",
  },
  {
    href: "/admin/events",
    label: "Sự kiện",
    description: "Biên tập sự kiện, quản lý đăng ký và xuất Excel",
    also: "/admin/items/events",
  },
  {
    href: "/admin/services",
    label: "Ưu đãi và Thư viện",
    description: "Soạn và duyệt nội dung dịch vụ cựu sinh viên",
  },
];

export const operationsMenu = [
  {
    href: "/admin/giving",
    label: "Đồng hành & Tài trợ",
    description: "Duyệt chương trình, cấp quyền đơn vị và xác nhận tài trợ",
  },
  {
    href: "/admin/card-tiers",
    label: "Quản lý hạng thẻ",
    description: "Xác nhận đóng góp, xét duyệt và rà soát hạng thẻ",
  },
  {
    href: "/admin/career",
    label: "Việc làm và tuyển dụng",
    description: "Kiểm duyệt tin cựu sinh viên, tuyển dụng và báo cáo vi phạm",
  },
  {
    href: "/admin/applications",
    label: "Hồ sơ và thẻ Alumni",
    description: "Xét duyệt hồ sơ và cấp thẻ Alumni",
  },
  {
    href: "/admin/community",
    label: "Cộng đồng và hợp tác",
    description: "Kiểm duyệt bài, xét vai trò và tiếp nhận hợp tác",
  },
];
