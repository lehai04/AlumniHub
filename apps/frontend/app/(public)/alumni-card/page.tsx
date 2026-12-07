import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { type ServiceContent, serviceLabels } from "../../../lib/dich-vu";
import {
  eventDate,
  readBackend,
  readSession,
  readUnitSession,
} from "../../../lib/ket-noi-may-chu";
import { parseHubContent, safeHubLink } from "../../../lib/noi-dung-the-alumni";
import type { Homepage } from "../../../lib/noi-dung-trang-chu";
import {
  alumniCardType,
  readMyAlumniProfile,
} from "../../../lib/the-alumni-ca-nhan";
import { privateRobots, sectionMetadata } from "../../../lib/toi-uu-tim-kiem";
import {
  HubCardSamples,
  HubCommunity,
  HubIntroduction,
  HubServiceLinks,
} from "./noi-dung-trang-the";
import { MyAlumniCard } from "./the-cua-toi";
import { ReferenceAlumniCard } from "./the-do-van-lang";
import "./the-cuu-sinh-vien.css";
import "./the-cuu-sinh-vien-moi.css";
import "./doi-chieu-anh-mau.css";
import "./gioi-thieu-alumni.css";

export async function generateMetadata() {
  const [metadata, { account }] = await Promise.all([
    sectionMetadata("alumni-card"),
    readSession(),
  ]);
  return account ? { ...metadata, robots: privateRobots } : metadata;
}

export default async function CardOverview() {
  const { account: unitAccount } = await readUnitSession();
  if (unitAccount) redirect("/giving/manage");
  const [
    pageResponse,
    servicesResponse,
    { account, registrationEnabled },
    profile,
  ] = await Promise.all([
    readBackend("/api/pages/alumni-card"),
    readBackend("/api/services"),
    readSession(),
    readMyAlumniProfile(),
  ]);
  if (!pageResponse.ok || !servicesResponse.ok)
    throw new Error("Alumni page content unavailable");
  const page: Homepage = await pageResponse.json();
  const services: ServiceContent[] = await servicesResponse.json();
  const data = parseHubContent(page.content);
  const approved = Boolean(
    profile?.code && profile.issued_at && !profile.revoked_at,
  );
  const title = page.content.title?.trim() || "Thẻ Alumni Văn Lang";
  const description =
    page.content.description ??
    "Tấm thẻ kết nối bền vững giữa cựu sinh viên và Trường Đại học Văn Lang, mở ra hệ sinh thái ưu đãi, dịch vụ và cơ hội đồng hành lâu dài.";
  const heroCard = data.sections.cardSamples.find(
    (item) => item.id === data.heroCardId && item.visible,
  )?.images[0]?.src;
  return (
    <div className="alumni-hub-page hub-reference-layout">
      {data.heroVisible && (
        <header className="hub-hero">
          <svg
            className="hub-hero-ribbon"
            viewBox="0 0 1280 300"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path d="M105-20C-20 42-45 190 104 276C315 317 1017 326 1194 282C1248 267 1283 248 1300 220" />
            <path d="M96-20C-27 44-49 199 100 282C313 323 1016 332 1199 288C1254 273 1287 253 1300 231" />
          </svg>
          <Image
            className="hub-hero-background"
            style={{
              objectPosition: `${data.heroX}% ${data.heroY}%`,
              transform: `scale(${data.heroZoom})`,
              transformOrigin: `${data.heroX}% ${data.heroY}%`,
            }}
            src={
              page.hero
                ? `/api/pages/alumni-card/image?v=${page.revision}`
                : "/images/dung-chung/banner-van-lang.jpg"
            }
            alt={page.content.imageAlt || "Khuôn viên Trường Đại học Văn Lang"}
            fill
            sizes="100vw"
            preload
            unoptimized
          />
          <div className="hub-container hub-hero-inner">
            <div className="hub-hero-copy">
              <nav className="hub-breadcrumb" aria-label="Đường dẫn">
                <Link href="/">Văn Lang Alumni</Link>
                <span aria-hidden="true">/</span>
                <span>Thẻ Alumni</span>
              </nav>
              <h1>{title}</h1>
              <p>{description}</p>
              <div className="hub-actions">
                <Link
                  className="button button-primary"
                  href={
                    account
                      ? "#my-card"
                      : registrationEnabled
                        ? "/account?view=register&next=/alumni-card"
                        : "/account?next=/alumni-card"
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="M2 9h20M6 14h4M14 14h4M6 17h3" />
                  </svg>
                  {account
                    ? approved
                      ? "Xem thẻ của tôi"
                      : profile
                        ? "Theo dõi hồ sơ cấp thẻ"
                        : "Hướng dẫn đăng ký thẻ"
                    : registrationEnabled
                      ? data.primaryLabel
                      : "Đăng nhập"}{" "}
                  <span aria-hidden="true">→</span>
                </Link>
                <Link className="button button-outline" href="#my-card">
                  {data.secondaryLabel}
                </Link>
              </div>
              {safeHubLink(page.content.linkUrl || "") &&
                page.content.linkLabel && (
                  <Link className="hub-hero-extra" href={page.content.linkUrl}>
                    {page.content.linkLabel} →
                  </Link>
                )}
            </div>
            <div className="hub-hero-card">
              {!heroCard ||
              ["reference-red", "member", "engagement", "ambassador"].includes(
                data.heroCardId,
              ) ? (
                <ReferenceAlumniCard
                  variant="hero"
                  tier={
                    profile && approved ? alumniCardType(profile) : "member"
                  }
                />
              ) : (
                <Image
                  src={heroCard}
                  alt="Mẫu thiết kế thẻ Alumni Văn Lang"
                  width={821}
                  height={517}
                  preload
                  unoptimized
                />
              )}
            </div>
          </div>
        </header>
      )}
      <div className="hub-container hub-content">
        <MyAlumniCard />
        <HubIntroduction data={data} />
        <div className="hub-service-support">
          <HubCardSamples data={data} />
          <HubServiceLinks data={data} />
          <div className="hub-service-policies">
            {(["benefits", "library"] as const).map((category) => {
              const entries = services.filter(
                (entry) => entry.category === category,
              );
              return (
                <section className="hub-section" id={category} key={category}>
                  <h3>{serviceLabels[category]} đang hiệu lực</h3>
                  {entries.length ? (
                    entries.map((entry) => (
                      <article className="hub-panel" key={entry.id}>
                        <h4>{entry.title}</h4>
                        <p className="hub-policy-date">
                          Hiệu lực từ {eventDate(entry.starts_at)}
                          {entry.ends_at && ` đến ${eventDate(entry.ends_at)}`}
                        </p>
                        <p className="hub-preserve-lines">{entry.body}</p>
                      </article>
                    ))
                  ) : (
                    <p className="hub-empty">
                      Chưa có nội dung đang hiệu lực.{" "}
                      <Link href="/news">Xem thông báo của Nhà trường →</Link>
                    </p>
                  )}
                </section>
              );
            })}
          </div>
        </div>
        <HubCommunity data={data} />
      </div>
    </div>
  );
}
