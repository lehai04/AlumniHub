/**
 * VAI TRÒ: Hiển thị vị trí trang trong cấu trúc website.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
import { publicSiteOrigin } from "../../lib/toi-uu-tim-kiem";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD is serialized and all opening angle brackets are escaped.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export function Breadcrumbs({
  collection,
  label,
  title,
  slug,
}: {
  collection: "/news" | "/events";
  label: string;
  title: string;
  slug: string;
}) {
  const origin = publicSiteOrigin();
  return (
    <>
      {origin && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Trang chủ",
                item: `${origin}/`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: label,
                item: `${origin}${collection}`,
              },
              {
                "@type": "ListItem",
                position: 3,
                name: title,
                item: `${origin}${collection}/${slug}`,
              },
            ],
          }}
        />
      )}
    </>
  );
}
