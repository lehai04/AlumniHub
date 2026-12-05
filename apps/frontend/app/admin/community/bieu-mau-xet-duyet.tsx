/**
 * VAI TRÒ: Gửi quyết định xét duyệt yêu cầu cộng đồng.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { Submission } from "../../components/gui-bieu-mau";

export function ReviewForm({
  section,
  id,
  status,
}: {
  section: "roles" | "posts" | "collaborations";
  id: string;
  status: string;
}) {
  if (section === "roles")
    return <Link href="/admin/card-tiers">Mở quản lý hạng thẻ</Link>;
  if (section === "collaborations" && status === "closed") return null;
  const actions =
    section === "posts"
      ? status === "visible"
        ? [["hide", "Ẩn bài"]]
        : [
            ["show", status === "pending" ? "Duyệt và hiển thị" : "Hiện lại"],
            ...(status === "pending" ? [["hide", "Ẩn bài"]] : []),
          ]
      : status === "pending"
        ? [["forward", "Ghi nhận chuyển xử lý"]]
        : [["close", "Kết thúc xử lý"]];
  return (
    <Submission
      path={`/api/admin/community/${section}/${id}`}
      method="PATCH"
      success="Đã cập nhật trạng thái."
    >
      {section === "collaborations" && status === "pending" && (
        <label>
          Khoa hoặc trường tiếp nhận{" "}
          <input name="unit" maxLength={160} required />
        </label>
      )}
      {section !== "posts" && (
        <label>
          Ghi chú cho người gửi (tùy chọn){" "}
          <textarea name="note" maxLength={1500} />
        </label>
      )}
      <div className="form-actions">
        {actions.map(([value, label]) => (
          <button
            key={value}
            name="action"
            value={value}
            className="button button-outline"
            type="submit"
          >
            {label}
          </button>
        ))}
      </div>
    </Submission>
  );
}
