"use client";

import Image from "next/image";
import Link from "next/link";
import { type ChangeEvent, type DragEvent, useRef, useState } from "react";
import {
  type HubContent,
  type HubEntry,
  type HubImage,
  type HubSection,
  hubIcons,
  hubSections,
  newHubEntry,
  parseHubContent,
} from "../../../../lib/noi-dung-the-alumni";
import type { Homepage } from "../../../../lib/noi-dung-trang-chu";
import { HubImageFrame } from "../../../(public)/alumni-card/anh-va-thu-vien";
import {
  HubCardSamples,
  HubCommunity,
  HubIntroduction,
  HubServiceLinks,
} from "../../../(public)/alumni-card/noi-dung-trang-the";
import { cmsMessage } from "../../ngon-ngu-quan-tri";
import "../../../(public)/alumni-card/the-cuu-sinh-vien-moi.css";
import "../../../(public)/alumni-card/doi-chieu-anh-mau.css";
import { ReferenceAlumniCard } from "../../../(public)/alumni-card/the-do-van-lang";
import "./bien-tap-the-alumni.css";

const endpoint = "/api/admin/pages/alumni-card";
const sectionHelp: Partial<Record<HubSection, string>> = {
  club: "Nội dung: giới thiệu, sứ mệnh, hoạt động tiêu biểu và mục tiêu. Ảnh tập thể nên dùng Giữ trọn ảnh để tránh cắt thành viên.",
  leaders:
    "Ảnh gốc nên có tỷ lệ 4:5; khung hiển thị ngang theo mẫu mới. Căn vị trí khuôn mặt trong khung xem trước. Kéo tay nắm hoặc dùng nút Lên/Xuống để sắp xếp.",
  liaisons:
    "Danh sách độc lập với nhân sự CLB. Khung ảnh ngang theo mẫu mới; căn khuôn mặt trong phần xem trước. Có thể ghi khoa/ngành, khóa và đơn vị đại diện.",
  activities:
    "Mỗi mục là một album. Ảnh đầu tiên làm ảnh đại diện. Tỷ lệ gợi ý 4:3 hoặc 3:2; lightbox luôn giữ trọn ảnh gốc.",
  cardSamples:
    "Ba mẫu chính thức: Thành viên navy, Gắn kết burgundy, Đại sứ gold. Phần này chỉ giới thiệu thiết kế; không thay đổi thẻ hoặc quyền của tài khoản.",
  services:
    "Đường dẫn tới chức năng thực tế. Nội dung ưu đãi và thư viện có hiệu lực tiếp tục quản lý tại mục Ưu đãi và Thư viện.",
  tiers:
    "Chỉnh phần giới thiệu không thay đổi vai trò hoặc quyền sử dụng dịch vụ của tài khoản.",
};
const fieldLabels: Partial<Record<keyof HubEntry, string>> = {
  title: "Tiêu đề / họ tên",
  subtitle: "Chức vụ / nhóm / nội dung phụ",
  body: "Nội dung",
  href: "Đường dẫn nội bộ hoặc HTTP/HTTPS",
  label: "Nhãn liên kết",
  date: "Ngày hoạt động",
  faculty: "Khoa / ngành",
  cohort: "Khóa",
  term: "Nhiệm kỳ",
  unit: "Đơn vị đại diện",
  mission: "Sứ mệnh",
  goal: "Mục tiêu phát triển",
  highlights: "Hoạt động tiêu biểu",
};
const baseImage = (src: string): HubImage => ({
  src,
  alt: "",
  fit: "contain",
  x: 50,
  y: 50,
  zoom: 1,
});
const metaFields = {
  title: "Tiêu đề banner",
  description: "Mô tả banner",
  imageAlt: "Mô tả ảnh banner",
  linkLabel: "Nhãn liên kết bổ sung",
  linkUrl: "Địa chỉ liên kết bổ sung",
};

export function AlumniPageEditor({ initial }: { initial: Homepage }) {
  const [document, setDocument] = useState(initial);
  const [data, setData] = useState<HubContent>(() =>
    parseHubContent(initial.content),
  );
  const [meta, setMeta] = useState(() => ({
    title: initial.content.title || "Thẻ Alumni Văn Lang",
    description:
      initial.content.description ||
      "Tấm thẻ kết nối bền vững giữa cựu sinh viên và Trường Đại học Văn Lang, mở ra hệ sinh thái ưu đãi, dịch vụ và cơ hội đồng hành lâu dài.",
    imageAlt: initial.content.imageAlt || "",
    linkLabel: initial.content.linkLabel || "",
    linkUrl: initial.content.linkUrl || "",
  }));
  const [activeSection, setActiveSection] = useState<"hero" | HubSection>(
    "hero",
  );
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [heroPreview, setHeroPreview] = useState(
    initial.hero
      ? `${endpoint}/image?r=${initial.revision}`
      : "/images/dung-chung/banner-van-lang.jpg",
  );
  const revision = useRef(initial.revision);
  const moving = useRef<{ section: HubSection; index: number } | null>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const previewData: HubContent = {
    ...data,
    sections: Object.fromEntries(
      Object.entries(data.sections).map(([key, entries]) => [
        key,
        entries.map((item) => ({
          ...item,
          images: item.images.map((image) => ({
            ...image,
            src: image.src.startsWith("/api/pages/")
              ? `${image.src.replace("/api/pages/", "/api/admin/pages/")}${image.src.includes("?") ? "&" : "?"}r=${document.revision}`
              : image.src,
          })),
        })),
      ]),
    ) as HubContent["sections"],
  };

  async function request(
    path: string,
    method: string,
    body?: BodyInit,
    type?: string,
  ) {
    const response = await fetch(path, {
      method,
      body,
      headers: type ? { "content-type": type } : undefined,
    });
    if (!response.ok) {
      if (response.status === 409)
        throw new Error(
          "Bản nháp đã thay đổi hoặc vượt giới hạn ảnh. Tải lại trang để kiểm tra trước khi lưu tiếp.",
        );
      if (response.status === 413 || response.status === 415)
        throw new Error("Chọn ảnh JPG, PNG, WebP hợp lệ, tối đa 2 MB.");
      if (response.status === 401 || response.status === 403)
        throw new Error(
          "Phiên Admin đã hết hạn hoặc không có quyền chỉnh sửa.",
        );
      throw new Error(
        "Không lưu được. Kiểm tra các đường dẫn, nội dung và định dạng ảnh.",
      );
    }
    const result: Homepage = await response.json();
    revision.current = result.revision;
    setDocument(result);
    return result;
  }

  async function save(publish = false) {
    setPending(true);
    setMessage("");
    try {
      if (publish) {
        await request(
          `${endpoint}/publish`,
          "POST",
          JSON.stringify({ revision: revision.current }),
          "application/json",
        );
        setMessage("Đã công bố nội dung và ảnh lên trang Thẻ Alumni.");
      } else {
        await request(
          endpoint,
          "PATCH",
          JSON.stringify({
            revision: revision.current,
            content: {
              ...document.content,
              ...meta,
              alumniHub: JSON.stringify(data),
            },
          }),
          "application/json",
        );
        setDirty(false);
        setMessage(
          "Đã lưu bản nháp. Nội dung công khai chỉ thay đổi sau khi Công bố.",
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? cmsMessage(error.message)
          : "Chưa lưu được nội dung.",
      );
    } finally {
      setPending(false);
    }
  }

  function updateEntry(
    section: HubSection,
    index: number,
    patch: Partial<HubEntry>,
  ) {
    setData((current) => ({
      ...current,
      sections: {
        ...current.sections,
        [section]: current.sections[section].map((item, at) =>
          at === index ? { ...item, ...patch } : item,
        ),
      },
    }));
    setDirty(true);
  }
  function move(section: HubSection, from: number, to: number) {
    setData((current) => {
      const items = [...current.sections[section]];
      if (from < 0 || to < 0 || from >= items.length || to >= items.length)
        return current;
      const [item] = items.splice(from, 1);
      items.splice(to, 0, item);
      return {
        ...current,
        sections: { ...current.sections, [section]: items },
      };
    });
    setDirty(true);
  }
  function drop(event: DragEvent, section: HubSection, index: number) {
    event.preventDefault();
    if (moving.current?.section === section)
      move(section, moving.current.index, index);
    moving.current = null;
  }
  async function upload(
    event: ChangeEvent<HTMLInputElement>,
    section?: HubSection,
    index?: number,
  ) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    setPending(true);
    setMessage("");
    try {
      if (
        section !== undefined &&
        index !== undefined &&
        data.sections[section][index].images.length + files.length > 30
      )
        throw new Error("Mỗi mục có tối đa 30 ảnh.");
      for (const file of files) {
        if (
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 2097152
        )
          throw new Error("Chọn ảnh JPG, PNG hoặc WebP tối đa 2 MB mỗi ảnh.");
        const bitmap = await createImageBitmap(file);
        const pixels = bitmap.width * bitmap.height;
        bitmap.close();
        if (pixels > 40000000)
          throw new Error(
            "Ảnh vượt 40 triệu điểm ảnh. Vui lòng giảm kích thước ảnh trước khi tải.",
          );
        const slot = section
          ? `alumni${crypto.randomUUID().replaceAll("-", "")}`
          : "hero";
        const route = slot === "hero" ? "image" : `images/${slot}`;
        const updated = await request(
          `${endpoint}/${route}?revision=${revision.current}`,
          "PUT",
          file,
          file.type,
        );
        if (slot === "hero")
          setHeroPreview(`${endpoint}/image?r=${updated.revision}`);
        else if (section !== undefined && index !== undefined) {
          const addition: HubImage = {
            ...baseImage(`/api/pages/alumni-card/images/${slot}`),
            fit:
              section === "leaders" || section === "liaisons"
                ? "cover"
                : "contain",
            y: section === "leaders" || section === "liaisons" ? 20 : 50,
            alt: file.name.replace(/\.[^.]+$/, ""),
          };
          setData((current) => ({
            ...current,
            sections: {
              ...current.sections,
              [section]: current.sections[section].map((item, at) =>
                at === index
                  ? { ...item, images: [...item.images, addition] }
                  : item,
              ),
            },
          }));
        }
        setDirty(true);
      }
      setDirty(true);
      setMessage(
        "Đã tải ảnh vào bản nháp. Lưu nội dung rồi Công bố để hiển thị.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? cmsMessage(error.message)
          : "Ảnh không đọc được hoặc tải chưa thành công.",
      );
    } finally {
      input.value = "";
      setPending(false);
    }
  }

  return (
    <div className="alumni-editor">
      <div className="alumni-editor-toolbar">
        <button
          className="button"
          type="button"
          disabled={pending || !dirty}
          onClick={() => void save()}
        >
          Lưu bản nháp
        </button>
        <button
          className="button"
          type="button"
          onClick={() => preview.current?.showModal()}
        >
          Xem trước bản nháp
        </button>
        <button
          className="button button-primary"
          type="button"
          disabled={pending || dirty}
          onClick={() => void save(true)}
        >
          Công bố
        </button>
        <Link href="/alumni-card" target="_blank">
          Xem trang công khai ↗
        </Link>
        <output>{message}</output>
      </div>
      <p className="alumni-editor-note">
        Bản nháp và bản công bố được lưu riêng. Ẩn mục rồi lưu và công bố để gỡ
        khỏi trang. Ảnh gốc được giữ nguyên; các thanh căn chỉnh chỉ thay đổi
        khung hiển thị. Nội dung là văn bản thuần.
      </p>
      <fieldset className="cms-choice-bar alumni-editor-sections">
        <legend className="cms-sr-only">Chọn phần nội dung cần biên tập</legend>
        <button
          type="button"
          aria-pressed={activeSection === "hero"}
          onClick={() => setActiveSection("hero")}
        >
          Banner & Nút hành động
        </button>
        {(Object.entries(hubSections) as [HubSection, string][]).map(
          ([section, title]) => (
            <button
              key={section}
              type="button"
              aria-pressed={activeSection === section}
              onClick={() => setActiveSection(section)}
            >
              {title}
              <span>{data.sections[section].length}</span>
            </button>
          ),
        )}
      </fieldset>
      <fieldset disabled={pending}>
        <section
          className="alumni-editor-group"
          hidden={activeSection !== "hero"}
          aria-labelledby="cms-editor-hero"
        >
          <h2 id="cms-editor-hero">Banner và nút hành động</h2>
          <div className="alumni-editor-fields">
            <label className="alumni-editor-checkbox">
              <input
                type="checkbox"
                checked={data.heroVisible}
                onChange={(event) => {
                  setData({ ...data, heroVisible: event.target.checked });
                  setDirty(true);
                }}
              />
              Hiển thị banner
            </label>
            {Object.entries(metaFields).map(([key, label]) => (
              <label key={key}>
                {label}
                <textarea
                  aria-label={label}
                  value={meta[key as keyof typeof meta]}
                  maxLength={1200}
                  rows={key === "description" ? 3 : 2}
                  onChange={(event) => {
                    setMeta({ ...meta, [key]: event.target.value });
                    setDirty(true);
                  }}
                />
              </label>
            ))}
            <label>
              Nhãn nút đăng ký (khách chưa có tài khoản)
              <input
                value={data.primaryLabel}
                maxLength={100}
                onChange={(event) => {
                  setData({ ...data, primaryLabel: event.target.value });
                  setDirty(true);
                }}
              />
            </label>
            <label>
              Nhãn nút quản lý thẻ
              <input
                value={data.secondaryLabel}
                maxLength={100}
                onChange={(event) => {
                  setData({ ...data, secondaryLabel: event.target.value });
                  setDirty(true);
                }}
              />
            </label>
            <p>
              CTA sử dụng trạng thái tài khoản thật; người đã có hồ sơ sẽ được
              chuyển đến Thẻ của tôi. Ảnh minh họa thẻ theo mẫu đúng hạng đã
              được xác nhận.
            </p>
            <HubImageFrame
              image={{
                ...baseImage(heroPreview),
                fit: "cover",
                x: data.heroX,
                y: data.heroY,
                zoom: data.heroZoom,
              }}
              className="alumni-editor-hero-preview"
            />
            <label>
              Ảnh thẻ minh họa trên banner
              <select
                value={data.heroCardId}
                onChange={(event) => {
                  setData({ ...data, heroCardId: event.target.value });
                  setDirty(true);
                }}
              >
                <option value="reference-red">
                  Mẫu thẻ đỏ theo ảnh tham chiếu
                </option>
                {data.sections.cardSamples
                  .filter(
                    (item) =>
                      !["member", "engagement", "ambassador"].includes(item.id),
                  )
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
              </select>
            </label>
            {(["heroX", "heroY", "heroZoom"] as const).map((key) => (
              <label key={key}>
                {key === "heroX"
                  ? "Căn ngang ảnh banner"
                  : key === "heroY"
                    ? "Căn dọc ảnh banner"
                    : "Phóng khung ảnh banner"}{" "}
                ({data[key]})
                <input
                  type="range"
                  min={key === "heroZoom" ? 1 : 0}
                  max={key === "heroZoom" ? 3 : 100}
                  step={key === "heroZoom" ? 0.05 : 1}
                  value={data[key]}
                  onChange={(event) => {
                    setData({ ...data, [key]: Number(event.target.value) });
                    setDirty(true);
                  }}
                />
              </label>
            ))}
            <label>
              Ảnh nền banner · tỷ lệ gợi ý 21:9 hoặc 16:9 · JPG, PNG, WebP ≤ 2
              MB
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => void upload(event)}
              />
            </label>
            {document.hero && (
              <button
                className="button"
                type="button"
                onClick={async () => {
                  setPending(true);
                  try {
                    await request(
                      `${endpoint}/image?revision=${revision.current}`,
                      "DELETE",
                    );
                    setHeroPreview("/images/dung-chung/banner-van-lang.jpg");
                    setDirty(true);
                  } catch (error) {
                    setMessage(
                      error instanceof Error
                        ? cmsMessage(error.message)
                        : "Chưa gỡ được ảnh.",
                    );
                  } finally {
                    setPending(false);
                  }
                }}
              >
                Gỡ ảnh banner trong bản nháp
              </button>
            )}
          </div>
        </section>
        {(Object.entries(hubSections) as [HubSection, string][]).map(
          ([section, title]) => (
            <section
              className="alumni-editor-group"
              key={section}
              hidden={activeSection !== section}
              aria-labelledby={`cms-editor-${section}`}
            >
              <h2 id={`cms-editor-${section}`}>
                {title} <small>{data.sections[section].length} mục</small>
              </h2>
              <div className="alumni-editor-fields">
                {sectionHelp[section] && <p>{sectionHelp[section]}</p>}
                {section === "liaisons" && (
                  <label>
                    Giới thiệu Ban liên lạc
                    <textarea
                      rows={3}
                      maxLength={4000}
                      value={data.liaisonsDescription}
                      onChange={(event) => {
                        setData({
                          ...data,
                          liaisonsDescription: event.target.value,
                        });
                        setDirty(true);
                      }}
                    />
                  </label>
                )}
                {data.sections[section].map((item, index) => (
                  <article
                    className="alumni-editor-item"
                    key={item.id}
                    onDragOver={(event) => {
                      if (moving.current?.section === section)
                        event.preventDefault();
                    }}
                    onDrop={(event) => drop(event, section, index)}
                  >
                    <div className="alumni-editor-item-toolbar">
                      <span
                        draggable
                        onDragStart={(event) => {
                          moving.current = { section, index };
                          event.dataTransfer.setData("text/plain", item.id);
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        onDragEnd={() => {
                          moving.current = null;
                        }}
                        aria-hidden="true"
                        title="Kéo để sắp xếp"
                      >
                        ⠿
                      </span>
                      <strong>
                        {index + 1}. {item.title || "Mục mới"}
                      </strong>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => move(section, index, index - 1)}
                        aria-label={`Đưa ${item.title || "mục"} lên`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={index === data.sections[section].length - 1}
                        onClick={() => move(section, index, index + 1)}
                        aria-label={`Đưa ${item.title || "mục"} xuống`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setData((current) => ({
                            ...current,
                            sections: {
                              ...current.sections,
                              [section]: current.sections[section].filter(
                                (entry) => entry.id !== item.id,
                              ),
                            },
                          }));
                          setDirty(true);
                        }}
                      >
                        Xóa khỏi bản nháp
                      </button>
                    </div>
                    <label className="alumni-editor-checkbox">
                      <input
                        type="checkbox"
                        checked={item.visible}
                        onChange={(event) =>
                          updateEntry(section, index, {
                            visible: event.target.checked,
                          })
                        }
                      />
                      Hiển thị sau khi công bố
                    </label>
                    <div className="alumni-editor-field-grid">
                      {Object.entries(fieldLabels)
                        .filter(
                          ([key]) =>
                            [
                              "title",
                              "subtitle",
                              "body",
                              "href",
                              "label",
                            ].includes(key) ||
                            (["leaders", "liaisons"].includes(section) &&
                              ["faculty", "cohort", "term", "unit"].includes(
                                key,
                              )) ||
                            (section === "activities" && key === "date") ||
                            (section === "club" &&
                              ["mission", "goal", "highlights"].includes(key)),
                        )
                        .map(([field, label]) => (
                          <label
                            key={field}
                            htmlFor={`${section}-${item.id}-${field}`}
                          >
                            {section === "faqs" && field === "title"
                              ? "Câu hỏi"
                              : section === "faqs" && field === "body"
                                ? "Câu trả lời"
                                : label}
                            {["body", "mission", "goal", "highlights"].includes(
                              field,
                            ) ? (
                              <textarea
                                id={`${section}-${item.id}-${field}`}
                                rows={4}
                                maxLength={4000}
                                value={String(
                                  item[field as keyof HubEntry] || "",
                                )}
                                onChange={(event) =>
                                  updateEntry(section, index, {
                                    [field]: event.target.value,
                                  })
                                }
                              />
                            ) : (
                              <input
                                id={`${section}-${item.id}-${field}`}
                                type={field === "date" ? "date" : "text"}
                                maxLength={500}
                                value={String(
                                  item[field as keyof HubEntry] || "",
                                )}
                                onChange={(event) =>
                                  updateEntry(section, index, {
                                    [field]: event.target.value,
                                  })
                                }
                              />
                            )}
                          </label>
                        ))}
                      <label>
                        Biểu tượng
                        <select
                          value={item.icon}
                          onChange={(event) =>
                            updateEntry(section, index, {
                              icon: event.target.value,
                            })
                          }
                        >
                          {hubIcons.map((icon) => (
                            <option key={icon} value={icon}>
                              {icon}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {[
                      "club",
                      "leaders",
                      "liaisons",
                      "activities",
                      "cardSamples",
                    ].includes(section) && (
                      <div className="alumni-editor-images">
                        <label>
                          Tải ảnh ·{" "}
                          {section === "leaders" || section === "liaisons"
                            ? "tỷ lệ gợi ý 4:5"
                            : section === "cardSamples"
                              ? "giữ tỷ lệ thẻ gốc"
                              : "tỷ lệ gợi ý 16:9, 3:2 hoặc 4:3"}{" "}
                          · mỗi ảnh ≤ 2 MB
                          <input
                            type="file"
                            multiple
                            accept="image/jpeg,image/png,image/webp"
                            disabled={item.images.length >= 30}
                            onChange={(event) =>
                              void upload(event, section, index)
                            }
                          />
                        </label>
                        {item.images.map((image, at) => (
                          <ImageEditor
                            key={image.src}
                            image={{
                              ...image,
                              src: image.src.startsWith("/api/pages/")
                                ? `${image.src.replace(
                                    "/api/pages/",
                                    "/api/admin/pages/",
                                  )}?r=${document.revision}`
                                : image.src,
                            }}
                            portrait={
                              section === "leaders" || section === "liaisons"
                            }
                            onChange={(patch) =>
                              updateEntry(section, index, {
                                images: item.images.map(
                                  (current, imageIndex) =>
                                    imageIndex === at
                                      ? { ...current, ...patch }
                                      : current,
                                ),
                              })
                            }
                            onRemove={() =>
                              updateEntry(section, index, {
                                images: item.images.filter(
                                  (_, imageIndex) => imageIndex !== at,
                                ),
                              })
                            }
                            onMove={
                              at > 0
                                ? () => {
                                    const images = [...item.images];
                                    [images[at - 1], images[at]] = [
                                      images[at],
                                      images[at - 1],
                                    ];
                                    updateEntry(section, index, { images });
                                  }
                                : undefined
                            }
                          />
                        ))}
                      </div>
                    )}
                  </article>
                ))}
                <button
                  type="button"
                  className="button"
                  disabled={data.sections[section].length >= 100}
                  onClick={() => {
                    setData((current) => ({
                      ...current,
                      sections: {
                        ...current.sections,
                        [section]: [
                          ...current.sections[section],
                          { ...newHubEntry(), id: crypto.randomUUID() },
                        ],
                      },
                    }));
                    setDirty(true);
                  }}
                >
                  + Thêm mục
                </button>
              </div>
            </section>
          ),
        )}
      </fieldset>
      <p>
        <Link href="/admin/services">
          Quản lý nội dung ưu đãi và thư viện đang hiệu lực →
        </Link>
      </p>
      <dialog ref={preview} className="alumni-editor-preview">
        <div className="alumni-editor-preview-toolbar">
          <strong>Xem trước bản nháp · chưa công bố</strong>
          <button
            type="button"
            className="button"
            onClick={() => preview.current?.close()}
          >
            Đóng xem trước
          </button>
        </div>
        <div className="public-site hub-preview alumni-hub-page hub-reference-layout">
          {data.heroVisible && (
            <header className="hub-hero">
              <Image
                className="hub-hero-background"
                src={heroPreview}
                alt={meta.imageAlt}
                fill
                sizes="100vw"
                unoptimized
                style={{
                  objectPosition: `${data.heroX}% ${data.heroY}%`,
                  transform: `scale(${data.heroZoom})`,
                  transformOrigin: `${data.heroX}% ${data.heroY}%`,
                }}
              />
              <div className="hub-container hub-hero-inner">
                <div className="hub-hero-copy">
                  <p className="hub-breadcrumb">Văn Lang Alumni / Thẻ Alumni</p>
                  <h1>{meta.title}</h1>
                  <p>{meta.description}</p>
                  <div className="hub-actions">
                    <span className="button button-primary">
                      {data.primaryLabel}
                    </span>
                    <span className="button button-outline">
                      {data.secondaryLabel}
                    </span>
                  </div>
                </div>
                <figure className="hub-hero-card">
                  {[
                    "reference-red",
                    "member",
                    "engagement",
                    "ambassador",
                  ].includes(data.heroCardId) ? (
                    <ReferenceAlumniCard variant="hero" />
                  ) : (
                    <Image
                      src={
                        previewData.sections.cardSamples.find(
                          (item) => item.id === data.heroCardId,
                        )?.images[0]?.src ||
                        "/assets/alumni-cards/official/2.png"
                      }
                      alt="Mẫu thẻ Alumni"
                      width={821}
                      height={517}
                      unoptimized
                    />
                  )}
                </figure>
              </div>
            </header>
          )}
          <div className="hub-container hub-content">
            <HubIntroduction data={previewData} />
            <HubCardSamples data={previewData} />
            <HubServiceLinks data={previewData} />
            <HubCommunity data={previewData} />
          </div>
        </div>
      </dialog>
    </div>
  );
}

function ImageEditor({
  image,
  portrait,
  onChange,
  onRemove,
  onMove,
}: {
  image: HubImage;
  portrait: boolean;
  onChange: (patch: Partial<HubImage>) => void;
  onRemove: () => void;
  onMove?: () => void;
}) {
  return (
    <div className="alumni-editor-image">
      <HubImageFrame
        image={image}
        className={portrait ? "hub-person-photo" : ""}
      />
      <div>
        <label>
          Chú thích / mô tả ảnh
          <input
            value={image.alt}
            maxLength={500}
            onChange={(event) => onChange({ alt: event.target.value })}
          />
        </label>
        <label>
          Khung ảnh
          <select
            value={image.fit}
            onChange={(event) =>
              onChange({ fit: event.target.value as HubImage["fit"] })
            }
          >
            <option value="contain">Giữ trọn ảnh</option>
            <option value="cover">Cắt theo tỷ lệ khung</option>
          </select>
        </label>
        <label>
          Căn ngang ({image.x}%)
          <input
            type="range"
            min="0"
            max="100"
            value={image.x}
            onChange={(event) => onChange({ x: Number(event.target.value) })}
          />
        </label>
        <label>
          Căn dọc ({image.y}%)
          <input
            type="range"
            min="0"
            max="100"
            value={image.y}
            onChange={(event) => onChange({ y: Number(event.target.value) })}
          />
        </label>
        <label>
          Phóng vùng hiển thị ({image.zoom}×)
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={image.zoom}
            onChange={(event) => onChange({ zoom: Number(event.target.value) })}
          />
        </label>
        <div className="form-actions">
          {onMove && (
            <button type="button" onClick={onMove}>
              Đưa ảnh lên trước
            </button>
          )}
          <button type="button" onClick={onRemove}>
            Gỡ ảnh khỏi mục
          </button>
        </div>
      </div>
    </div>
  );
}
