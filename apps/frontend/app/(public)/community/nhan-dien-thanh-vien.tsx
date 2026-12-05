/**
 * VAI TRÒ: Hiển thị ảnh đại diện và nhận diện thành viên.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Image from "next/image";

export function MemberIdentity({
  name,
  avatar,
}: {
  name: string;
  avatar?: string;
}) {
  return (
    <span className="member-identity">
      {avatar ? (
        <Image src={avatar} alt="" width={120} height={120} unoptimized />
      ) : (
        <span aria-hidden="true">
          {name
            .trim()
            .split(/\s+/)
            .slice(-2)
            .map((part) => part[0])
            .join("")}
        </span>
      )}
    </span>
  );
}

export function cohortLabel(cohort: string) {
  return cohort ? (/^kh[oó]a\b/i.test(cohort) ? cohort : `Khóa ${cohort}`) : "";
}
