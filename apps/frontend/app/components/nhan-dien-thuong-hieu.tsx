/**
 * VAI TRÒ: Logo và tên thương hiệu dùng chung.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";

// Dùng một nguồn logo cho website, tài khoản và khu vực quản trị.
export function BrandMark() {
  return (
    <Image
      className="university-logo"
      src="/images/thuong-hieu/logo-van-lang.png"
      alt="Trường Đại học Văn Lang"
      width={173}
      height={43}
      unoptimized
    />
  );
}
