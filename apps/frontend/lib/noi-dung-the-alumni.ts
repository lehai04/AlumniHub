/** Nội dung giới thiệu độc lập với quyền cấp thẻ và vai trò trong backend. */
export type HubImage = {
  src: string;
  alt: string;
  fit: "cover" | "contain";
  x: number;
  y: number;
  zoom: number;
};
export type HubEntry = {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  href: string;
  label: string;
  icon: string;
  visible: boolean;
  images: HubImage[];
  date: string;
  faculty: string;
  cohort: string;
  term: string;
  unit: string;
  mission: string;
  goal: string;
  highlights: string;
};
export const hubSections = {
  introductions: "Giới thiệu về thẻ Alumni",
  eligibility: "Đối tượng nhận thẻ",
  tiers: "Hạng thẻ và vai trò",
  services: "Dịch vụ dành cho Alumni",
  club: "Câu lạc bộ Cựu sinh viên VLU",
  leaders: "Nhân sự chủ chốt CLB",
  liaisons: "Ban liên lạc Cựu sinh viên",
  activities: "Hoạt động nổi bật của cộng đồng Alumni",
  faqs: "Câu hỏi thường gặp",
  cardSamples: "Mẫu thiết kế thẻ",
} as const;
export type HubSection = keyof typeof hubSections;
export type HubContent = {
  version: 1;
  heroVisible: boolean;
  primaryLabel: string;
  secondaryLabel: string;
  heroCardId: string;
  heroX: number;
  heroY: number;
  heroZoom: number;
  liaisonsDescription: string;
  sections: Record<HubSection, HubEntry[]>;
};
export const hubIcons = [
  "file",
  "heart",
  "grid",
  "user",
  "star",
  "calendar",
  "briefcase",
  "bookmark",
  "globe",
  "cap",
  "mail",
  "link",
] as const;
export function newHubEntry(title = ""): HubEntry {
  return {
    id: "",
    title,
    subtitle: "",
    body: "",
    href: "",
    label: "",
    icon: "file",
    visible: true,
    images: [],
    date: "",
    faculty: "",
    cohort: "",
    term: "",
    unit: "",
    mission: "",
    goal: "",
    highlights: "",
  };
}
const entry = (
  id: string,
  title: string,
  body: string,
  icon = "file",
  href = "",
): HubEntry => ({ ...newHubEntry(title), id, body, icon, href });
export const defaultHubContent: HubContent = {
  version: 1,
  heroVisible: true,
  primaryLabel: "Đăng ký thẻ Alumni",
  secondaryLabel: "Quản lý thẻ của tôi",
  heroCardId: "reference-red",
  heroX: 50,
  heroY: 45,
  heroZoom: 1,
  liaisonsDescription:
    "Ban liên lạc Cựu sinh viên là cầu nối giữa Nhà trường và cộng đồng cựu sinh viên, hỗ trợ duy trì kết nối, phối hợp tổ chức hoạt động và phát triển mạng lưới Alumni.",
  sections: {
    introductions: [
      entry(
        "about",
        "Thẻ Alumni là gì?",
        "Là thẻ định danh dành cho cựu sinh viên Trường Đại học Văn Lang.",
        "file",
      ),
      entry(
        "benefits",
        "Lợi ích khi sở hữu thẻ",
        "Tiếp cận ưu đãi, dịch vụ và cơ hội việc làm theo chính sách của VLU.",
        "heart",
      ),
      entry(
        "usage",
        "Cách sử dụng thẻ điện tử",
        "Sử dụng thẻ dễ dàng qua Alumni Hub và các nền tảng số được hỗ trợ.",
        "grid",
      ),
    ],
    eligibility: [
      entry(
        "graduate",
        "Cựu sinh viên Trường Đại học Văn Lang đã được xác minh tốt nghiệp, có nhu cầu kết nối và sử dụng dịch vụ.",
        "",
      ),
      entry("verified", "Có tài khoản trên VLU Alumni Hub.", ""),
    ],
    tiers: [
      {
        ...entry(
          "member",
          "Member",
          "Thẻ điện tử dành cho cựu sinh viên đã được xác minh; kết nối sự kiện, việc làm và quyền lợi chung.",
          "user",
        ),
        subtitle: "Thành viên",
      },
      {
        ...entry(
          "engagement",
          "Connector",
          "Vai trò Gắn kết dành cho cựu sinh viên đồng hành trong hoạt động kết nối và hỗ trợ cộng đồng, theo xét duyệt hiện hành.",
          "heart",
        ),
        subtitle: "Gắn kết",
      },
      {
        ...entry(
          "ambassador",
          "Ambassador",
          "Vai trò Đại sứ dành cho cựu sinh viên có đóng góp nổi bật và được xét duyệt. Quyền lợi thực hiện theo chính sách từng chương trình.",
          "star",
        ),
        subtitle: "Đại sứ",
      },
    ],
    services: [
      entry(
        "benefits",
        "Ưu đãi Alumni",
        "Khám phá các chương trình ưu đãi đang có hiệu lực dành cho cựu sinh viên.",
        "heart",
        "#benefits",
      ),
      entry(
        "library",
        "Thư viện",
        "Tra cứu tài liệu, học liệu và thông tin quyền sử dụng thư viện.",
        "bookmark",
        "#library",
      ),
      entry(
        "events",
        "Sự kiện và đăng ký tham gia",
        "Cập nhật và đăng ký hoạt động của Nhà trường và cộng đồng Alumni.",
        "calendar",
        "/events",
      ),
      entry(
        "career",
        "Kết nối việc làm",
        "Khám phá cơ hội tuyển dụng và kết nối doanh nghiệp.",
        "briefcase",
        "/career",
      ),
      entry(
        "profile",
        "Hồ sơ nghề nghiệp",
        "Quản lý CV, kinh nghiệm, kỹ năng và thông tin nghề nghiệp.",
        "file",
        "/career?tab=profile",
      ),
      entry(
        "support",
        "Hỗ trợ cộng đồng Alumni",
        "Chia sẻ, tìm kiếm hỗ trợ và kết nối cùng cộng đồng.",
        "globe",
        "/community",
      ),
    ],
    club: [
      entry(
        "club",
        "Câu lạc bộ Cựu sinh viên VLU",
        "Không gian kết nối, giao lưu và hợp tác giữa các thế hệ cựu sinh viên, cùng lan tỏa giá trị Văn Lang đến cộng đồng.",
        "globe",
        "/community",
      ),
    ],
    leaders: [],
    liaisons: [],
    activities: [],
    faqs: [
      entry(
        "what",
        "Thẻ Alumni là gì?",
        "Thẻ điện tử định danh cựu sinh viên đã được Nhà trường xác minh. Bạn có thể truy cập thông tin thẻ qua tài khoản trên Alumni Hub.",
      ),
      entry(
        "join",
        "Làm sao để gia nhập cộng đồng Cựu sinh viên?",
        "Đăng ký tài khoản Alumni, gửi thông tin để Nhà trường xác minh và truy cập mục Cộng đồng. Hướng dẫn tham gia Câu lạc bộ được cập nhật tại phần giới thiệu CLB.",
      ),
      entry(
        "services",
        "Tôi có thể sử dụng những dịch vụ, ưu đãi nào?",
        "Xem mục Dịch vụ dành cho Alumni trên trang này. Ưu đãi và quyền thư viện chỉ áp dụng theo nội dung đang có hiệu lực do Nhà trường công bố.",
      ),
      entry(
        "approval",
        "Khi nào tôi nhận được thẻ Alumni?",
        "Thẻ và mã Alumni được cấp sau khi hồ sơ được Nhà trường xác minh và duyệt. Trạng thái hồ sơ được cập nhật tại mục Thẻ của tôi.",
      ),
      entry(
        "help",
        "Tôi cần liên hệ ai khi gặp vấn đề về thẻ?",
        "Bạn có thể sử dụng kênh hỗ trợ VHub của Trường Đại học Văn Lang được liên kết ở chân trang.",
      ),
    ],
    cardSamples: [
      {
        ...entry("member", "Member — Thành viên", "Màu xanh navy"),
        images: [
          {
            src: "/assets/alumni-cards/lac-bird/member-background.png",
            alt: "Mẫu thẻ Member — Thành viên",
            fit: "contain",
            x: 50,
            y: 50,
            zoom: 1,
          },
        ],
      },
      {
        ...entry("engagement", "Connector — Gắn kết", "Màu đỏ burgundy"),
        images: [
          {
            src: "/assets/alumni-cards/lac-bird/engagement-background.png",
            alt: "Mẫu thẻ Connector — Gắn kết",
            fit: "contain",
            x: 50,
            y: 50,
            zoom: 1,
          },
        ],
      },
      {
        ...entry("ambassador", "Ambassador — Đại sứ", "Màu đen than"),
        images: [
          {
            src: "/assets/alumni-cards/lac-bird/ambassador-background.png",
            alt: "Mẫu thẻ Ambassador — Đại sứ",
            fit: "contain",
            x: 50,
            y: 50,
            zoom: 1,
          },
        ],
      },
    ],
  },
};

export function parseHubContent(content: Record<string, string>): HubContent {
  if (!content.alumniHub) return structuredClone(defaultHubContent);
  // Backend xác thực schema khi lưu. Bản cũ thiếu nhóm sẽ nhận nhóm mặc định.
  const parsed = JSON.parse(content.alumniHub) as HubContent;
  if (["member", "engagement", "ambassador"].includes(parsed.heroCardId))
    parsed.heroCardId = "reference-red";
  // Chỉ đổi tên/màu và ảnh mẫu mặc định cũ; giữ nguyên nội dung CMS đã biên tập riêng.
  const legacyTitles: Record<string, string> = {
    "VLU Alumni": "Member",
    "VLU Connect": "Connector",
    "VLU Ambassador": "Ambassador",
    "VLU Alumni — Thành viên": "Member — Thành viên",
    "VLU Connect — Gắn kết": "Connector — Gắn kết",
    "VLU Ambassador — Đại sứ": "Ambassador — Đại sứ",
  };
  for (const section of ["tiers", "cardSamples"] as const) {
    for (const item of parsed.sections?.[section] ?? []) {
      if (!["member", "engagement", "ambassador"].includes(item.id)) continue;
      item.title = legacyTitles[item.title] ?? item.title;
      if (item.id === "ambassador" && item.body === "Màu vàng gold")
        item.body = "Màu đen than";
      for (const image of item.images ?? []) {
        if (image.src === `/assets/alumni-cards/metal/${item.id}-preview.webp`)
          image.src = `/assets/alumni-cards/lac-bird/${item.id}-background.png`;
        image.alt = image.alt
          .replace("VLU Alumni — Thành viên", "Member — Thành viên")
          .replace("VLU Connect — Gắn kết", "Connector — Gắn kết")
          .replace("VLU Ambassador — Đại sứ", "Ambassador — Đại sứ");
      }
    }
  }
  return {
    ...defaultHubContent,
    ...parsed,
    sections: { ...defaultHubContent.sections, ...parsed.sections },
  };
}

export function safeHubLink(value: string) {
  if (!value || value !== value.trim() || /[\\\s\p{Cc}]/u.test(value))
    return false;
  if (value.startsWith("#")) return value.length > 1;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !url.username && !url.password;
  } catch {
    return false;
  }
}
