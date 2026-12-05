/**
 * VAI TRÒ: Banner đầu trang cộng đồng theo trạng thái thành viên.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import Link from "next/link";
import { readPageIntro } from "../../../lib/noi-dung-cong-khai";
import { SectionBanner } from "../banner-gioi-thieu";
import { FeedIcon } from "./bieu-tuong-bang-tin";

export async function CommunityBanner({ member }: { member: boolean }) {
  const intro = await readPageIntro("community");
  return (
    <SectionBanner
      eyebrow="Cộng đồng cựu sinh viên Văn Lang"
      title={
        <>
          Cùng một khởi đầu.
          <br />
          Thêm nhiều kết nối.
        </>
      }
      description="Gặp lại bạn học, chia sẻ kinh nghiệm và đồng hành trên những chặng đường mới."
      image="/images/cong-dong/banner-cong-dong-van-lang.jpg"
      alt="Khuôn viên Trường Đại học Văn Lang"
      caption="Nơi hành trình của chúng ta bắt đầu"
      actions={
        <>
          <Link
            className="button"
            href={member ? "/community?tab=people" : "/account"}
          >
            <FeedIcon name="people" />
            {member ? "Khám phá mạng lưới" : "Tham gia cộng đồng"}
          </Link>
          {member && (
            <Link
              className="section-banner-secondary"
              href="/career?tab=profile"
            >
              <FeedIcon name="briefcase" />
              Hồ sơ nghề nghiệp
              <FeedIcon name="arrow" />
            </Link>
          )}
          {intro.linkUrl && intro.linkLabel && (
            <Link className="section-banner-secondary" href={intro.linkUrl}>
              {intro.linkLabel}
              <FeedIcon name="arrow" />
            </Link>
          )}
        </>
      }
    />
  );
}
