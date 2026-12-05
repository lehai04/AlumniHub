const actions: Record<string, string> = {
  create_job: "Tạo tin tuyển dụng",
  edit_job: "Cập nhật tin tuyển dụng",
  moderate_job: "Duyệt nội dung tuyển dụng",
  publish: "Gửi tin để xét duyệt",
  close: "Đóng nhận hồ sơ",
  hide: "Ẩn nội dung",
  delete: "Xóa nội dung",
  export_applications: "Xuất danh sách ứng tuyển ra Excel",
  review_report: "Xử lý báo cáo vi phạm",
  catalog: "Cập nhật danh mục",
  download_application_cv: "Tải hồ sơ ứng viên",
  apply: "Nộp hồ sơ ứng tuyển",
  application_status: "Cập nhật trạng thái ứng tuyển",
  internal_note: "Thêm ghi chú xử lý",
  schedule_interview: "Lên lịch phỏng vấn",
  interview_response: "Phản hồi lịch phỏng vấn",
  submit_post: "Gửi bài viết để xét duyệt",
  approve: "Phê duyệt nội dung",
  reject: "Từ chối nội dung",
  restore: "Khôi phục nội dung",
  dismiss: "Kết thúc xử lý báo cáo",
  revoke: "Thu hồi quyền thành viên",
  reinstate: "Khôi phục quyền thành viên",
};
const entities: Record<string, string> = {
  job: "Tin tuyển dụng",
  report: "Báo cáo tuyển dụng",
  catalog: "Danh mục",
  application: "Hồ sơ ứng tuyển",
  interview: "Lịch phỏng vấn",
  post: "Bài viết cộng đồng",
  community_report: "Báo cáo cộng đồng",
  alumni_membership: "Quyền thành viên",
};
export const catalogKinds: Record<string, string> = {
  category: "Ngành nghề",
  location: "Địa điểm",
  education: "Học vấn",
  industry: "Lĩnh vực doanh nghiệp",
};
export function auditAction(value: string) {
  return actions[value] ?? "Cập nhật thông tin";
}
export function auditEntity(value: string) {
  return entities[value] ?? "Nội dung hệ thống";
}
export function staffActor(value?: string | null) {
  if (!value) return "Chưa ghi nhận";
  if (/^(?:(?:staff|local):)?admin$/.test(value)) return "Quản trị viên";
  if (/^(?:(?:staff|local):)?reviewer$/.test(value))
    return "Người duyệt nội dung";
  if (/^[a-f0-9]{8}-[a-f0-9-]{27}$/i.test(value)) return "Thành viên Alumni";
  return value;
}

/** Giữ hướng dẫn tiếng Việt; lỗi mạng và mã kỹ thuật được thay bằng lời nhắn dễ hiểu. */
export function cmsMessage(value: string) {
  return /[àáảãạăâđèéẻẽẹêìíỉĩịòóỏõọôơùúủũụưỳýỷỹỵ]/i.test(value) &&
    !/\b(?:Error|TypeError|fetch|ECONNREFUSED|SELECT|INSERT|undefined)\b/.test(
      value,
    )
    ? value
    : "Thao tác chưa hoàn tất. Vui lòng kiểm tra kết nối và thử lại.";
}
