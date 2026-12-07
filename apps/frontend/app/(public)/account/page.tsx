/**
 * VAI TRÒ: Nội dung trang trong khu vực (public)/account.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import { redirect } from "next/navigation";
import { readSession, readUnitSession } from "../../../lib/ket-noi-may-chu";
import { AuthEntry } from "./cong-dang-nhap";
import "./tai-khoan.css";

export default async function AccountPage() {
  const { account: unitAccount } = await readUnitSession();
  if (unitAccount) redirect("/giving/manage");
  const { account, localLogin, registrationEnabled, passwordResetEnabled } =
    await readSession();
  // Trang này chỉ dùng đăng nhập/đăng ký; thông tin thẻ ở /alumni-card.
  if (account) redirect("/");
  return (
    <AuthEntry
      registrationEnabled={registrationEnabled}
      localLogin={localLogin}
      passwordResetEnabled={passwordResetEnabled}
    />
  );
}
