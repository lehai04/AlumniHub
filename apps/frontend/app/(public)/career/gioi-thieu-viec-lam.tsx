/**
 * VAI TRÒ: Giao diện giới thiệu cổng nghề nghiệp.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import Image from "next/image";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import {
  type CareerListing,
  careerListing,
  industries,
  jobCategory,
  jobEmployment,
} from "../../../lib/du-lieu-xem-thu-viec-lam";
import { type Job, workModes } from "../../../lib/viec-lam";
import { useSavedJobs } from "../../../lib/viec-lam-da-luu";
import { LocationFields } from "../../components/o-chon-dia-diem";
import { CareerIcon, CompanyMark } from "./bieu-tuong-viec-lam";
import { JobTitle } from "./tieu-de-cong-viec";
import "./giao-dien-trang-viec-lam.css";

type Search = {
  category?: string;
  employment?: string;
  sort?: string;
  alumni?: string;
  q: string;
  location: string;
  mode: string;
  provinceCode?: string;
  wardCode?: string;
  wardName?: string;
};
type Intro = {
  title: string;
  description: string;
  image?: string;
  alt: string;
  linkUrl?: string;
  linkLabel?: string;
};
const filters = [
  ["all", "Tất cả"],
  ["full-time", "Toàn thời gian"],
  ["part-time", "Bán thời gian"],
  ["intern", "Thực tập"],
  ["remote", "Làm việc từ xa"],
] as const;
const employmentLabels = {
  freelance: "Freelance",
  "full-time": "Toàn thời gian",
  intern: "Thực tập",
  "part-time": "Bán thời gian",
};
function compactSalary(job: CareerListing) {
  const details = job.details;
  if (
    details?.salaryMode === "range" &&
    (!details.currency || details.currency === "VND") &&
    details.salaryMin !== null &&
    details.salaryMax !== null &&
    details.salaryMin >= 1000000
  ) {
    const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });
    return `${number.format(details.salaryMin / 1000000)} – ${number.format(details.salaryMax / 1000000)} triệu/tháng`;
  }
  return job.salary ?? "Thỏa thuận";
}
const campaigns = [
  {
    title: "Kết nối hôm nay.\nVững bước ngày mai.",
    text: "Khám phá cơ hội việc làm, thực tập và phát triển sự nghiệp cùng cộng đồng cựu sinh viên VLU.",
    action: "Khám phá ngay",
    href: "#career-jobs",
  },
  {
    title: "Hồ sơ chỉn chu.\nSẵn sàng cơ hội mới.",
    text: "Cập nhật kinh nghiệm, kỹ năng và CV của bạn tại một nơi.",
    action: "Hoàn thiện hồ sơ",
    href: "/career?tab=profile",
  },
  {
    title: "Cơ hội tốt.\nĐừng bỏ lỡ.",
    text: "Lưu những vị trí bạn quan tâm và quay lại ứng tuyển khi sẵn sàng.",
    action: "Việc làm đã lưu",
    href: "/career?tab=saved",
  },
];

export function CareerLanding({
  jobs,
  totalJobs,
  categories,
  intro,
  initialSearch,
  accountId,
}: {
  jobs: CareerListing[];
  totalJobs: number;
  categories: string[];
  intro: Intro;
  initialSearch: Search;
  accountId?: string;
}) {
  const [topIndustries, setTopIndustries] = useState<
    { category: string; count: number }[] | null
  >(null);
  const [rankingError, setRankingError] = useState(false);
  const displayedIndustries = [
    ...(topIndustries ?? []),
    ...Array.from(new Set([...categories, ...industries.map(([name]) => name)]))
      .filter((name) => !topIndustries?.some((item) => item.category === name))
      .map((category) => ({
        category,
        count: topIndustries === null ? null : 0,
      })),
  ].slice(0, 5);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending || document.visibilityState === "hidden") return;
      pending = true;
      try {
        const response = await fetch("/api/career-public/top-industries", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Ranking unavailable");
        const ranking = await response.json();
        if (!controller.signal.aborted) {
          setTopIndustries(ranking);
          setRankingError(false);
        }
      } catch {
        if (!controller.signal.aborted) setRankingError(true);
      } finally {
        pending = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const [search, setSearch] = useState(initialSearch);
  const [keyword, setKeyword] = useState(initialSearch.q);
  const [filter, setFilter] = useState(
    initialSearch.alumni === "1" ? "alumni" : initialSearch.employment || "all",
  );
  const [category, setCategory] = useState(initialSearch.category ?? "");
  const [pagination, setPagination] = useState({ query: "", page: 1 });
  const [limit, setLimit] = useState(6);
  const [message, setMessage] = useState("");
  const [campaign, setCampaign] = useState(0);
  const [sort, setSort] = useState(initialSearch.sort || "newest");
  const [applied, setApplied] = useState({
    search: initialSearch,
    category: initialSearch.category ?? "",
    filter:
      initialSearch.alumni === "1"
        ? "alumni"
        : initialSearch.employment || "all",
    sort: initialSearch.sort || "newest",
  });
  const [validation, setValidation] = useState("");
  const [result, setResult] = useState({ jobs, total: totalJobs });
  const [loading, setLoading] = useState(
    Boolean(
      initialSearch.q ||
        initialSearch.location ||
        initialSearch.mode ||
        initialSearch.category ||
        initialSearch.employment ||
        initialSearch.alumni ||
        (initialSearch.sort && initialSearch.sort !== "newest"),
    ),
  );
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const firstLoad = useRef(true);
  const {
    ids: saved,
    toggle,
    loading: savedLoading,
    error: savedError,
  } = useSavedJobs(accountId);
  const [savingId, setSavingId] = useState<string | null>(null);
  const categoryChoices = [
    ...new Set([...industries.map(([label]) => label), ...categories]),
  ].map(
    (label) =>
      [
        label,
        industries.find(([name]) => name === label)?.[1] ?? "briefcase",
      ] as const,
  );
  async function toggleSaved(job: CareerListing) {
    if (savingId || savedLoading) return;
    setSavingId(job.id);
    try {
      const error = await toggle(job.id);
      setMessage(
        error ??
          `${saved.includes(job.id) ? "Đã bỏ lưu" : "Đã lưu"} việc làm “${job.title}”.`,
      );
    } finally {
      setSavingId(null);
    }
  }
  function showResults() {
    document.getElementById("career-jobs")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }
  function find(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applySearch();
  }
  function applySearch() {
    if (
      !keyword.trim() &&
      !category &&
      !search.location &&
      !search.provinceCode &&
      !search.wardCode &&
      !search.mode &&
      filter === "all"
    ) {
      setValidation(
        "Vui lòng nhập từ khóa hoặc chọn ít nhất một bộ lọc trước khi tìm kiếm.",
      );
      if (!sheetOpen)
        document
          .querySelector<HTMLInputElement>('.career-finder input[name="q"]')
          ?.focus();
      return;
    }
    setValidation("");
    const next = { ...search, q: keyword.trim() };
    setSearch(next);
    setApplied({ search: next, category, filter, sort });
    setLimit(6);
    sheet.current?.close();
    showResults();
  }
  function resetDraft() {
    setKeyword("");
    setSearch({ q: "", location: "", mode: "" });
    setCategory("");
    setFilter("all");
    setSort("newest");
    setValidation("");
  }
  function reset() {
    resetDraft();
    setLimit(6);
    setApplied({
      search: { q: "", location: "", mode: "" },
      category: "",
      filter: "all",
      sort: "newest",
    });
  }

  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({
    q: applied.search.q,
    location: applied.search.location,
    provinceCode: applied.search.provinceCode,
    wardCode: applied.search.wardCode,
    mode: applied.search.mode,
    category: applied.category,
  })) {
    if (value) query.set(key, value);
  }
  if (applied.filter === "alumni") query.set("alumni", "1");
  if (["intern", "part-time", "full-time"].includes(applied.filter))
    query.set("employment", applied.filter);
  if (applied.filter === "remote") query.set("mode", "remote");
  query.set("sort", applied.filter === "newest" ? "newest" : applied.sort);
  query.set("pageSize", "50");
  const queryString = query.toString();
  const syncedQuery = useRef(queryString);
  useEffect(() => {
    if (syncedQuery.current === queryString) return;
    syncedQuery.current = queryString;
    const urlQuery = new URLSearchParams(queryString);
    urlQuery.delete("pageSize");
    if (urlQuery.get("sort") === "newest") urlQuery.delete("sort");
    window.history.replaceState(
      null,
      "",
      `/career${urlQuery.size ? `?${urlQuery}` : ""}#career-jobs`,
    );
  }, [queryString]);
  const resultPage = pagination.query === queryString ? pagination.page : 1;
  const previousQuery = useRef(queryString);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Retry deliberately reruns a failed API request.
  useEffect(() => {
    if (previousQuery.current !== queryString) {
      previousQuery.current = queryString;
      setPagination({ query: queryString, page: 1 });
      if (resultPage !== 1) return;
    }
    if (firstLoad.current) {
      firstLoad.current = false;
      if (queryString === "sort=newest&pageSize=50") return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`/api/career-public/search?${queryString}&page=${resultPage}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            "Không tải được danh sách việc làm. Vui lòng thử lại.",
          );
        return response.json() as Promise<{ jobs: Job[]; total: number }>;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setResult((current) => ({
          jobs:
            resultPage > 1
              ? [...current.jobs, ...data.jobs.map(careerListing)]
              : data.jobs.map(careerListing),
          total: data.total,
        }));
        setLimit(resultPage > 1 ? resultPage * 50 : 6);
      })
      .catch((cause) => {
        if (!controller.signal.aborted)
          setError(
            cause instanceof Error
              ? cause.message
              : "Không kết nối được máy chủ.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString, resultPage, retry]);
  useEffect(() => {
    if (!sheetOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [sheetOpen]);
  const visible = result.jobs;
  const companyCount =
    jobs.length === totalJobs
      ? new Set(jobs.map((job) => job.company.trim().toLowerCase())).size
      : null;
  const demo = jobs.some((job) => job.demo);
  const appliedActive = Boolean(
    applied.search.q ||
      applied.search.location ||
      applied.search.wardCode ||
      applied.search.mode ||
      applied.category ||
      applied.filter !== "all",
  );
  const active = Boolean(
    search.q ||
      search.location ||
      search.wardCode ||
      search.mode ||
      category ||
      filter !== "all",
  );

  return (
    <div className="career-landing career-refined">
      {/* Banner riêng của trang Việc làm: giữ dữ liệu CMS và đặt tìm kiếm ngay trên ảnh. */}
      <header className="career-masthead">
        <Image
          className="career-masthead-image"
          src={
            intro.image?.startsWith("/api/pages/")
              ? intro.image
              : "/images/dung-chung/banner-van-lang.jpg"
          }
          alt={intro.alt || "Trường Đại học Văn Lang"}
          fill
          sizes="100vw"
          preload
          unoptimized
        />
        <div className="career-masthead-content">
          <p className="career-masthead-eyebrow">
            <Link href="/">VLU Alumni Hub</Link>
            <span aria-hidden="true">/</span>Việc làm
          </p>
          <div className="career-masthead-heading">
            <div>
              <h1 id="career-title">Cơ hội việc làm</h1>
              <p>
                Kết nối cựu sinh viên VLU với doanh nghiệp uy tín,
                <br />
                đồng hành trên hành trình sự nghiệp bền vững.
              </p>
            </div>
            <a
              href={
                intro.linkUrl && intro.linkLabel
                  ? intro.linkUrl
                  : "/career?tab=profile"
              }
            >
              {intro.linkUrl && intro.linkLabel
                ? intro.linkLabel
                : "Hồ sơ nghề nghiệp"}
              <CareerIcon name="arrow" />
            </a>
          </div>
          <div className="career-masthead-search">
            <form action="/career" className="career-finder" onSubmit={find}>
              <label>
                <CareerIcon name="search" />
                <span className="career-sr-only">
                  Vị trí tuyển dụng, tên công ty
                </span>
                <input
                  name="q"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Từ khóa công việc"
                  maxLength={160}
                />
              </label>
              <label className="career-category">
                <CareerIcon name="grid" />
                <span className="career-sr-only">Danh mục nghề</span>
                <select
                  name="category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="">Tất cả ngành nghề</option>
                  {categoryChoices.map(([label]) => (
                    <option key={label}>{label}</option>
                  ))}
                </select>
              </label>
              <LocationFields
                compact
                value={{
                  province: search.location,
                  provinceCode: search.provinceCode,
                  wardCode: search.wardCode,
                  wardName: search.wardName,
                }}
                onChange={(next) => {
                  setSearch({
                    ...search,
                    location: next.province,
                    provinceCode: next.provinceCode,
                    wardCode: next.wardCode,
                    wardName: next.wardName,
                  });
                }}
              />
              <label className="career-hero-mode">
                <span className="career-sr-only">Hình thức làm việc</span>
                <select
                  aria-label="Hình thức làm việc trên banner"
                  value={search.mode}
                  onChange={(event) =>
                    setSearch({ ...search, mode: event.target.value })
                  }
                >
                  <option value="">Hình thức làm việc</option>
                  {Object.entries(workModes).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">
                <CareerIcon name="search" />
                Tìm kiếm ngay
              </button>
              <button
                type="button"
                className="career-hero-filter"
                onClick={() => {
                  sheet.current?.showModal();
                  setSheetOpen(true);
                }}
              >
                <CareerIcon name="layers" />
                Bộ lọc tìm kiếm
              </button>
            </form>
            {validation && (
              <p className="career-search-validation" role="alert">
                {validation}
              </p>
            )}
            <div className="career-suggestions">
              <strong>Tìm kiếm phổ biến:</strong>
              {[
                "Marketing",
                "Thiết kế",
                "CNTT",
                "Kinh doanh",
                "Tài chính",
                "Thực tập",
              ].map((label) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    resetDraft();
                    if (label === "Thực tập") setFilter("intern");
                    else if (label === "CNTT")
                      setCategory("Công nghệ thông tin");
                    else if (label === "Tài chính")
                      setCategory("Tài chính – Kế toán");
                    else {
                      setSearch({ q: label, location: "", mode: "" });
                      setKeyword(label);
                    }
                    showResults();
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="career-live-summary">
            <div>
              <CareerIcon name="briefcase" />
              <p>
                <strong>{totalJobs.toLocaleString("vi-VN")}</strong>
                <span>Việc làm đang tuyển</span>
              </p>
            </div>
            {companyCount !== null && (
              <div>
                <CareerIcon name="home" />
                <p>
                  <strong>{companyCount.toLocaleString("vi-VN")}</strong>
                  <span>Đơn vị có tin tuyển dụng</span>
                </p>
              </div>
            )}
            <div>
              <CareerIcon name="user" />
              <p>
                <strong>{categories.length}</strong>
                <span>Ngành nghề trên hệ thống</span>
              </p>
            </div>
            {accountId && (
              <div>
                <CareerIcon name="heart" />
                <p>
                  <strong>{saved.length}</strong>
                  <span>Việc làm đã lưu</span>
                </p>
              </div>
            )}
          </div>
        </div>
      </header>
      <section className="career-explore" aria-label="Khám phá nghề nghiệp">
        <div className="career-discovery">
          <nav
            className="career-category-menu"
            aria-label="Khám phá ngành nghề"
          >
            <h2>
              <CareerIcon name="layers" />
              Danh mục ngành nghề
            </h2>
            <button
              type="button"
              aria-pressed={!category}
              onClick={() => {
                resetDraft();
                showResults();
              }}
            >
              <CareerIcon name="briefcase" />
              <span>Tất cả ngành nghề</span>
              <span aria-hidden="true">›</span>
            </button>
            {categoryChoices.map(([label, icon]) => (
              <button
                type="button"
                key={label}
                aria-pressed={category === label}
                onClick={() => {
                  resetDraft();
                  setCategory(label);
                  showResults();
                }}
              >
                <CareerIcon name={icon} />
                <span>{label}</span>
                <span aria-hidden="true">›</span>
              </button>
            ))}
          </nav>
          <div className="career-discovery-main">
            <section
              className="career-campaign"
              aria-label="Đồng hành nghề nghiệp"
            >
              <div className="career-campaign-photo">
                <Image
                  src={
                    [
                      "/images/trang-chu/co-hoi-nghe-nghiep-01.jpg",
                      "/images/trang-chu/co-hoi-nghe-nghiep-03.png",
                      "/images/trang-chu/co-hoi-nghe-nghiep-02.jpg",
                    ][campaign]
                  }
                  alt="Ảnh minh họa hoạt động làm việc và trao đổi chuyên môn"
                  fill
                  sizes="(max-width: 760px) 40vw, 30vw"
                  unoptimized
                />
              </div>
              <div
                className="career-campaign-copy"
                aria-live="polite"
                key={campaign}
              >
                <span>VLU Career Connect</span>
                <h2>{campaigns[campaign].title}</h2>
                <p>{campaigns[campaign].text}</p>
                <Link href={campaigns[campaign].href}>
                  {campaigns[campaign].action}
                  <CareerIcon name="arrow" />
                </Link>
              </div>
              {/* Đổi banner theo thao tác; không tự chạy để tránh làm gián đoạn khi đọc. */}
              <div className="career-campaign-controls">
                <button
                  type="button"
                  aria-label="Banner trước"
                  onClick={() =>
                    setCampaign(
                      (campaign + campaigns.length - 1) % campaigns.length,
                    )
                  }
                >
                  ‹
                </button>
                <div className="career-campaign-dots">
                  {campaigns.map((item, index) => (
                    <button
                      type="button"
                      key={item.title}
                      aria-label={`Xem banner ${index + 1}`}
                      aria-pressed={index === campaign}
                      onClick={() => setCampaign(index)}
                    >
                      <span />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="Banner tiếp theo"
                  onClick={() => setCampaign((campaign + 1) % campaigns.length)}
                >
                  ›
                </button>
              </div>
            </section>
            <nav className="career-shortcuts" aria-label="Tiện ích việc làm">
              {(
                [
                  [
                    "/career?tab=recruit",
                    "briefcase",
                    "Đăng tin tuyển dụng",
                    "Chia sẻ cơ hội với Alumni",
                  ],
                  [
                    "#career-jobs",
                    "send",
                    "Ứng tuyển nhanh",
                    "Chỉ với một tài khoản VLU",
                  ],
                  [
                    "/career?tab=profile",
                    "user",
                    "Hồ sơ của tôi",
                    "Quản lý CV và đơn ứng tuyển",
                  ],
                ] as const
              ).map(([href, icon, title, text]) => (
                <Link key={href} href={href}>
                  <span>
                    <CareerIcon name={icon} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <small>{text}</small>
                  </div>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <section
        className="career-featured"
        id="career-jobs"
        aria-labelledby="career-jobs-title"
      >
        <div className="career-section-heading">
          <h2 id="career-jobs-title">
            <span>
              <CareerIcon name="briefcase" />
            </span>
            Việc làm nổi bật
          </h2>
          <nav className="career-filters" aria-label="Lọc việc làm">
            {filters.map(([id, label]) => (
              <button
                type="button"
                key={id}
                aria-pressed={filter === id}
                onClick={() => {
                  setFilter(id);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
        <details className="career-advanced-filters">
          <summary aria-label="Bộ lọc nâng cao" title="Bộ lọc nâng cao">
            <CareerIcon name="layers" />
          </summary>
          <div className="career-filter-bar">
            <strong>Lọc theo:</strong>
            <label>
              <span className="career-sr-only">Nguồn việc làm</span>
              <select
                aria-label="Nguồn việc làm"
                value={filter === "alumni" ? "alumni" : "all"}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">Tất cả nguồn tin</option>
                <option value="alumni">Từ cộng đồng Alumni</option>
              </select>
            </label>
            <label>
              <span className="career-sr-only">Lọc ngành nghề</span>
              <select
                aria-label="Lọc ngành nghề"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                }}
              >
                <option value="">Tất cả ngành nghề</option>
                {categoryChoices.map(([label]) => (
                  <option key={label}>{label}</option>
                ))}
              </select>
            </label>
            <LocationFields
              compact
              value={{
                province: search.location,
                provinceCode: search.provinceCode,
                wardCode: search.wardCode,
                wardName: search.wardName,
              }}
              onChange={(next) => {
                setSearch({
                  ...search,
                  location: next.province,
                  provinceCode: next.provinceCode,
                  wardCode: next.wardCode,
                  wardName: next.wardName,
                });
              }}
            />
            <label>
              <span className="career-sr-only">Hình thức làm việc</span>
              <select
                aria-label="Hình thức làm việc"
                value={search.mode}
                onChange={(event) => {
                  setSearch({ ...search, mode: event.target.value });
                }}
              >
                <option value="">Mọi hình thức làm việc</option>
                {Object.entries(workModes).map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="career-sr-only">Sắp xếp việc làm</span>
              <select
                aria-label="Sắp xếp việc làm"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  if (filter === "newest") setFilter("all");
                }}
              >
                <option value="newest">Mới nhất</option>
                <option value="salary">Mức lương</option>
                <option value="deadline">Hạn ứng tuyển</option>
              </select>
            </label>
            {active && (
              <button type="button" onClick={reset}>
                Xóa bộ lọc
              </button>
            )}
          </div>
        </details>
        <div className="career-result-meta" data-active={active || loading}>
          <p>
            {loading
              ? "Đang tìm việc làm…"
              : `${result.total.toLocaleString("vi-VN")} việc làm`}
            {applied.category && ` · ${applied.category}`}
            {applied.search.q && ` · “${applied.search.q}”`}
          </p>
          <button
            className="career-mobile-filter"
            type="button"
            onClick={() => {
              sheet.current?.showModal();
              setSheetOpen(true);
            }}
          >
            <CareerIcon name="layers" />
            Bộ lọc
          </button>
        </div>
        <div className="career-search-apply">
          <p>Nhập từ khóa hoặc chọn bộ lọc, rồi bấm Tìm kiếm.</p>
          <button
            type="button"
            className="button button-primary"
            onClick={applySearch}
          >
            Tìm kiếm
          </button>
        </div>
        <output className="career-feedback" aria-live="polite">
          {message || savedError}
        </output>
        {error && (
          <div className="career-empty" role="alert">
            <h3>Chưa tải được việc làm</h3>
            <p>{error}</p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => setRetry(retry + 1)}
            >
              Thử lại
            </button>
          </div>
        )}
        {loading && (
          <div className="career-job-grid" role="status">
            <span className="career-sr-only">Đang tải danh sách việc làm</span>
            {[0, 1, 2, 3, 4, 5].map((id) => (
              <div className="career-job-skeleton" key={id} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
            ))}
          </div>
        )}
        <div
          className="career-job-grid"
          aria-busy={loading}
          hidden={loading || Boolean(error)}
        >
          {visible.slice(0, limit).map((job) => (
            <article className="career-job-card" key={job.id}>
              <div className="career-job-top">
                <CompanyMark
                  brand={job.brand}
                  company={job.company}
                  logo={job.company_logo}
                />
                <div>
                  <p>{job.company}</p>
                  {job.company_verified && (
                    <span className="career-verified">
                      <CareerIcon name="check" />
                      Đã xác minh
                    </span>
                  )}
                </div>
              </div>
              <h3 className="career-job-title">
                <JobTitle job={job} />
              </h3>
              <div className="career-job-facts">
                <span className="career-salary">
                  <CareerIcon name="money" />
                  {compactSalary(job)}
                </span>
                <span>
                  <CareerIcon name="pin" />
                  {[job.details?.wardName, job.location]
                    .filter(Boolean)
                    .join(", ")}
                </span>
                <span className="career-job-experience">
                  <CareerIcon name="briefcase" />
                  {job.experience ?? "Xem chi tiết"}
                </span>
                <span className="career-job-employment">
                  <CareerIcon name="briefcase" />
                  <em>
                    {job.closed_at || job.expired
                      ? job.expired
                        ? "Đã hết hạn"
                        : "Đã đóng tuyển"
                      : employmentLabels[jobEmployment(job)]}
                  </em>
                </span>
              </div>
              <div className="career-job-tags">
                {jobCategory(job) && (
                  <span title={jobCategory(job)}>
                    {jobCategory(job) === "Công nghệ thông tin"
                      ? "CNTT"
                      : jobCategory(job)}
                  </span>
                )}
                {(job.details?.skills || "")
                  .split(/[,;]+/)
                  .map((skill) => skill.trim())
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
              </div>
              <div className="career-card-actions">
                <Link href={`/career/jobs/${job.id}`}>
                  Ứng tuyển ngay <CareerIcon name="arrow" />
                </Link>
                <button
                  type="button"
                  aria-pressed={saved.includes(job.id)}
                  disabled={savedLoading || savingId === job.id}
                  aria-label={`${saved.includes(job.id) ? "Bỏ lưu" : "Lưu"} ${job.title}`}
                  onClick={() => toggleSaved(job)}
                >
                  <CareerIcon name="heart" />
                  <span className="career-sr-only">
                    {saved.includes(job.id) ? "Đã lưu" : "Lưu việc làm"}
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>
        {!loading && !error && result.total === 0 && (
          <div className="career-empty">
            <CareerIcon name="search" />
            <h3>
              {appliedActive
                ? "Không tìm thấy việc làm phù hợp"
                : "Chưa có việc làm đang tuyển"}
            </h3>
            <p>
              {appliedActive
                ? "Thử từ khóa khác hoặc mở rộng bộ lọc để khám phá thêm cơ hội."
                : "Các tin đã được duyệt sẽ xuất hiện tại đây."}
            </p>
            <button
              className="button button-outline"
              type="button"
              onClick={reset}
            >
              Xem tất cả việc làm
            </button>
          </div>
        )}
        {!loading && !error && visible.length > limit && (
          <button
            type="button"
            className="career-more"
            onClick={() => setLimit(limit + 6)}
          >
            Xem thêm việc làm <CareerIcon name="arrow" />
          </button>
        )}
        {!loading &&
          !error &&
          result.total > visible.length &&
          limit >= visible.length && (
            <button
              type="button"
              className="career-more"
              onClick={() =>
                setPagination({ query: queryString, page: resultPage + 1 })
              }
            >
              Xem thêm kết quả
              <CareerIcon name="arrow" />
            </button>
          )}
        {demo && (
          <p className="career-demo-note">
            Các tin và tên doanh nghiệp trên đây chỉ minh họa giao diện, không
            phải thông báo tuyển dụng hoặc xác nhận quan hệ đối tác.
          </p>
        )}
        {accountId && (
          <Link
            className="button button-primary career-recruit-link"
            href="/career?tab=recruit"
          >
            <CareerIcon name="briefcase" />
            Đăng tin tuyển dụng
            <CareerIcon name="arrow" />
          </Link>
        )}
      </section>

      <section
        className="career-industries"
        aria-labelledby="career-industries-title"
      >
        <header>
          <h2 id="career-industries-title">
            <CareerIcon name="grid" />
            Top 5 ngành tuyển dụng nhiều
          </h2>
          <Link href="/career">
            Xem tất cả
            <CareerIcon name="arrow" />
          </Link>
        </header>
        <p className="career-industries-note">
          Xếp hạng theo số tin đang tuyển. Cập nhật mỗi 30 giây.
        </p>
        {rankingError && (
          <p role="status">
            Chưa cập nhật được bảng xếp hạng. Hệ thống sẽ tự thử lại.
          </p>
        )}
        {topIndustries === null && !rankingError && (
          <p role="status">Đang tải các ngành tuyển dụng…</p>
        )}
        <div>
          {displayedIndustries.map(({ category: label, count }, index) => (
            <button
              type="button"
              key={label}
              aria-pressed={category === label}
              onClick={() => {
                const nextCategory = label;
                const nextSearch = { q: "", location: "", mode: "" };
                setCategory(nextCategory);
                setSearch(nextSearch);
                setApplied({
                  search: nextSearch,
                  category: nextCategory,
                  filter: "all",
                  sort,
                });
                setLimit(6);
                setKeyword("");
                setFilter("all");
                showResults();
              }}
            >
              <CareerIcon
                name={
                  industries.find(([name]) => name === label)?.[1] ??
                  "briefcase"
                }
              />
              <strong>
                {index + 1}. {label}
              </strong>
              <small>
                {count === null
                  ? "Chưa có số liệu"
                  : `${count.toLocaleString("vi-VN")} tin đang tuyển`}
              </small>
              <CareerIcon name="arrow" />
            </button>
          ))}
        </div>
      </section>
      <dialog
        ref={sheet}
        className="career-filter-sheet"
        aria-labelledby="career-filter-title"
        onClose={() => setSheetOpen(false)}
      >
        <header>
          <h2 id="career-filter-title">Bộ lọc việc làm</h2>
          <button
            type="button"
            aria-label="Đóng bộ lọc"
            onClick={() => sheet.current?.close()}
          >
            <CareerIcon name="close" />
          </button>
        </header>
        <div className="career-sheet-fields">
          {validation && (
            <p className="career-filter-validation" role="alert">
              {validation}
            </p>
          )}
          <label>
            Ngành nghề
            <select
              aria-label="Ngành nghề trong bộ lọc"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">Tất cả ngành nghề</option>
              {categoryChoices.map(([label]) => (
                <option key={label}>{label}</option>
              ))}
            </select>
          </label>
          <LocationFields
            value={{
              province: search.location,
              provinceCode: search.provinceCode,
              wardCode: search.wardCode,
              wardName: search.wardName,
            }}
            onChange={(next) =>
              setSearch((previous) => ({
                ...previous,
                location: next.province,
                provinceCode: next.provinceCode,
                wardCode: next.wardCode,
                wardName: next.wardName,
              }))
            }
          />
          <label>
            Hình thức làm việc
            <select
              value={search.mode}
              onChange={(event) =>
                setSearch({ ...search, mode: event.target.value })
              }
            >
              <option value="">Tất cả hình thức</option>
              {Object.entries(workModes).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sắp xếp
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                if (filter === "newest") setFilter("all");
              }}
            >
              <option value="newest">Mới nhất</option>
              <option value="salary">Mức lương</option>
              <option value="deadline">Hạn ứng tuyển</option>
            </select>
          </label>
        </div>
        <footer>
          <button
            type="button"
            className="button button-outline"
            onClick={reset}
          >
            Xóa bộ lọc
          </button>
          <button
            type="button"
            className="button button-primary"
            onClick={() => {
              applySearch();
            }}
          >
            Tìm kiếm
          </button>
        </footer>
      </dialog>
    </div>
  );
}
