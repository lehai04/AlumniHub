/**
 * VAI TRÒ: Gửi yêu cầu ghi dữ liệu và chuẩn hóa lỗi API.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
const errors: Record<string, string> = {
  invalid_giving_fields:
    "Kiểm tra các trường bắt buộc, ngày, số tiền và thông tin liên hệ.",
  giving_unit_required:
    "Tài khoản chưa được cấp quyền đại diện Khoa/Trường hoặc đã bị khóa.",
  giving_transition:
    "Trạng thái hoặc phiên bản đã thay đổi. Tải lại trang và kiểm tra trước khi tiếp tục.",
  giving_pdf_limit: "Mỗi chương trình tối đa 5 PDF, mỗi file không quá 10 MB.",
  giving_pdf_required: "Tài liệu phải là file PDF hợp lệ, tối đa 10 MB.",
  giving_documents_required:
    "Thêm ít nhất một hồ sơ PDF trước khi gửi kiểm duyệt.",
  giving_closed: "Chương trình đã kết thúc hoặc chưa mở tiếp nhận đăng ký.",
  giving_expired: "Hạn tiếp nhận đã qua. Cập nhật ngày trước khi gửi duyệt.",
  giving_already_registered:
    "Bạn đã đăng ký chương trình này. Xem mục Tài trợ của tôi để theo dõi.",
  giving_not_found:
    "Không tìm thấy chương trình, tài liệu hoặc đăng ký tài trợ.",
  notification_not_found:
    "Thông báo đã bị xóa hoặc không thuộc tài khoản của bạn.",
  invalid_notification_preferences:
    "Cài đặt thông báo chưa hợp lệ. Vui lòng thử lại.",
  invalid_notification_cursor:
    "Danh sách thông báo đã thay đổi. Vui lòng tải lại.",
  invalid_reaction: "Chọn cảm xúc hợp lệ.",
  comments_closed: "Tác giả đã tắt bình luận cho bài viết này.",
  empty_comment: "Nhập bình luận hoặc đính kèm ảnh/GIF.",
  invalid_comment_media: "Chọn tối đa 4 ảnh/GIF, mỗi tệp không quá 10 MB.",
  self_repost: "Bạn không thể đăng lại bài viết của chính mình.",
  owner_required: "Chỉ tác giả được thực hiện thao tác này.",
  career_rate_limited:
    "Bạn thao tác quá nhanh. Vui lòng chờ một phút rồi thử lại.",
  invalid_post_extras: "Kiểm tra nội dung bổ sung của bài viết.",
  invalid_audience: "Chọn đối tượng xem bài viết hợp lệ.",
  invalid_schedule: "Chọn giờ đăng trong tương lai, tối đa một năm.",
  invalid_tags:
    "Một số người được gắn thẻ không còn khả dụng. Vui lòng chọn lại.",
  invalid_background: "Chọn màu nền hợp lệ.",
  background_conflict:
    "Nền màu chỉ dành cho văn bản tối đa 300 ký tự, không có tệp hoặc poll.",
  invalid_poll: "Nhập câu hỏi và từ 2 đến 10 lựa chọn khác nhau.",
  invalid_vote: "Chọn đáp án đúng theo thiết lập cuộc thăm dò.",
  already_voted: "Bạn đã bình chọn trong cuộc thăm dò này.",
  poll_closed: "Cuộc thăm dò đã kết thúc.",
  event_unavailable: "Sự kiện không còn được công bố. Vui lòng chọn lại.",
  job_unavailable: "Tin tuyển dụng không còn được công bố. Vui lòng chọn lại.",
  invalid_milestone: "Kiểm tra tên, loại và ngày của cột mốc.",
  tier_confirmation_required:
    "Cần xác nhận đóng góp của đơn vị Alumni trước khi duyệt hạng.",
  invalid_article_author: "Tên tác giả hoặc đơn vị biên soạn tối đa 120 ký tự.",
  invalid_article_tags: "Nhập tối đa 8 tag, mỗi tag từ 1 đến 48 ký tự.",
  invalid_profile_cover: "Ảnh bìa chưa hợp lệ. Vui lòng chọn ảnh khác.",
  invalid_profile_avatar:
    "Ảnh đại diện chưa hợp lệ. Chọn ảnh JPG, PNG hoặc WebP khác.",
  backend_unavailable:
    "Dịch vụ đang tạm thời không khả dụng. Vui lòng thử lại sau.",
  internal_error: "Máy chủ gặp lỗi khi xử lý yêu cầu. Vui lòng thử lại sau.",
  authentication_required: "Phiên đã hết hoặc bạn chưa đăng nhập.",
  media_upload_busy: "Đang có tệp được tải lên. Vui lòng chờ rồi thử lại.",
  verified_alumni_required:
    "Chức năng dành cho cựu sinh viên đã xác minh và được cấp thẻ Alumni.",
  revision_changed: "Nội dung đã thay đổi. Tải lại trang trước khi duyệt.",
  connection_exists:
    "Hai bạn đã kết nối hoặc đang có lời mời. Xem mục Kết nối để xử lý.",
  invalid_connection_transition:
    "Lời mời đã đổi trạng thái. Vui lòng tải lại trang.",
  report_already_pending:
    "Bạn đã gửi báo cáo cho nội dung này, đang chờ xử lý.",
  invalid_post_media:
    "Mỗi bài tối đa 10 ảnh và 1 video; chỉ dùng tệp do bạn tải lên.",
  invalid_link: "Nhập liên kết HTTP hoặc HTTPS hợp lệ.",
  empty_post: "Thêm nội dung, liên kết hoặc tệp trước khi gửi bài.",
  forbidden: "Tài khoản này không có quyền thực hiện thao tác.",
  already_registered: "Tài khoản của bạn đã đăng ký sự kiện này.",
  registration_closed: "Sự kiện đã đóng đăng ký.",
  registration_deadline_passed: "Đã hết hạn đăng ký sự kiện.",
  event_full: "Sự kiện không còn đủ chỗ cho nhóm của bạn.",
  capacity_below_registrations: "Sức chứa mới thấp hơn số người đã đăng ký.",
  invalid_guests: "Số người đi cùng phải là số nguyên từ 0 đến 5.",
  invalid_guest_limit:
    "Giới hạn người đi cùng phải từ 0 đến 5 và nhỏ hơn sức chứa.",
  invalid_guest_details:
    "Vui lòng nhập đủ họ tên, số điện thoại hợp lệ cho từng người đi kèm và kiểm tra email nếu có.",
  guest_limit_exceeded: "Số người đi cùng vượt giới hạn của sự kiện.",
  reregistration_self_only:
    "Sau khi hủy, bạn chỉ có thể đăng ký lại cho bản thân.",
  cancellation_deadline_passed: "Đã hết hạn hủy đăng ký sự kiện.",
  registration_not_found:
    "Lượt đăng ký đã thay đổi. Tải lại trang để xem trạng thái mới nhất.",
  invalid_event: "Kiểm tra tiêu đề, địa điểm, thời gian và sức chứa.",
  invalid_slug: "Mã sự kiện chỉ gồm chữ thường, số và dấu gạch nối.",
  slug_taken: "Mã sự kiện đã tồn tại.",
  login_rate_limited:
    "Có quá nhiều lượt đăng nhập. Vui lòng thử lại sau một phút.",
  invalid_credentials: "Tên tài khoản hoặc mật khẩu chưa đúng.",
  invalid_community_fields: "Kiểm tra các trường bắt buộc và giới hạn ký tự.",
  invalid_evidence: "Nhập liên kết minh chứng HTTPS hợp lệ.",
  invalid_nominee: "Nhập mã Alumni của một cựu sinh viên khác đã được cấp thẻ.",
  active_role_request: "Vai trò này đang chờ duyệt hoặc còn hiệu lực.",
  community_transition:
    "Yêu cầu đã đổi trạng thái. Tải lại trang để xem tình trạng mới nhất.",
  locations_unavailable:
    "Chưa xác thực được địa điểm do nguồn danh mục tạm thời không phản hồi. Vui lòng thử lại.",
  invalid_province: "Chọn tỉnh/thành phố trong danh mục hiện hành.",
  invalid_ward:
    "Phường/xã không thuộc tỉnh/thành phố đã chọn. Vui lòng chọn lại.",
  invalid_career_fields: "Kiểm tra dữ liệu bắt buộc và định dạng đã nhập.",
  already_applied: "Bạn đã nộp hồ sơ cho tin này.",
  own_job: "Bạn không thể ứng tuyển vào tin tuyển dụng của mình.",
  job_closed: "Tin này đã đóng nhận ứng tuyển.",
  cv_not_found: "Không tìm thấy CV thuộc kho của bạn.",
  invalid_application: "Kiểm tra các trường bắt buộc và định dạng thông tin.",
  invalid_article: "Nhập tiêu đề và nội dung hợp lệ cho bản tin.",
  application_exists:
    "Email hoặc mã định danh đã được sử dụng trong một hồ sơ.",
  graduation_verification_required: "Cần xác nhận đã đối chiếu tốt nghiệp.",
};

export async function mutate(
  path: string,
  method: string,
  body: Record<string, unknown> = {},
) {
  return (await mutationResult(path, method, body)).error;
}

// Buộc tải trang đăng nhập mới để cả header và vùng quản lý bỏ phiên cũ.
export function redirectExpiredUnitSession(path: string, status: number) {
  if (
    status === 401 &&
    (path === "/api/unit/giving" || path.startsWith("/api/unit/giving/")) &&
    typeof window !== "undefined"
  ) {
    window.location.replace("/unit/login?reason=session-expired");
  }
}

export async function mutationResult(
  path: string,
  method: string,
  body: Record<string, unknown> = {},
) {
  try {
    const result = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    redirectExpiredUnitSession(path, result.status);
    const payload = await result.json();
    if (result.ok) return { error: null, data: payload };
    return {
      error:
        errors[payload.error] ?? "Thao tác chưa thành công. Vui lòng thử lại.",
      data: null,
    };
  } catch {
    return {
      error: "Không kết nối được với máy chủ. Vui lòng thử lại.",
      data: null,
    };
  }
}
