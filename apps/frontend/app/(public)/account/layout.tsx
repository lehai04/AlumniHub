/**
 * VAI TRÒ: Khung bố cục dùng chung trong khu vực (public)/account.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { privateRobots } from "../../../lib/toi-uu-tim-kiem";

export const metadata: Metadata = {
  title: "Tài khoản Alumni",
  robots: privateRobots,
};

export default function AccountLayout({ children }: { children: ReactNode }) {
  return children;
}
