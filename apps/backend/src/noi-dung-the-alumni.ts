/** Kiểm tra nội dung trang Thẻ Alumni trước khi lưu CMS; không sửa quyền cấp thẻ. */
import { ApiError } from "./su-kien.ts";

const sections = [
  "introductions",
  "eligibility",
  "tiers",
  "services",
  "club",
  "leaders",
  "liaisons",
  "activities",
  "faqs",
  "cardSamples",
];
const textFields = [
  "id",
  "title",
  "subtitle",
  "body",
  "href",
  "label",
  "icon",
  "date",
  "faculty",
  "cohort",
  "term",
  "unit",
  "mission",
  "goal",
  "highlights",
];
const icons = [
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
];
const fail = (): never => {
  throw new ApiError(400, "invalid_alumni_hub_content");
};
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return fail();
  return value as Record<string, unknown>;
}
function link(value: string) {
  if (!value) return true;
  if (value !== value.trim() || /[\\\s\p{Cc}]/u.test(value)) return false;
  if (value.startsWith("#")) return value.length > 1;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function validateAlumniHub(value: string, publishing = false) {
  if (value.length > 90000) fail();
  let document: Record<string, unknown>;
  try {
    document = object(JSON.parse(value));
  } catch {
    return fail();
  }
  if (document.version !== 1 || typeof document.heroVisible !== "boolean")
    fail();
  for (const field of ["primaryLabel", "secondaryLabel"])
    if (
      typeof document[field] !== "string" ||
      (document[field] as string).length > 100
    )
      fail();
  if (
    typeof document.heroCardId !== "string" ||
    !/^[a-zA-Z0-9-]{1,80}$/.test(document.heroCardId)
  )
    fail();
  if (
    typeof document.liaisonsDescription !== "string" ||
    document.liaisonsDescription.length > 4000
  )
    fail();
  for (const key of ["heroX", "heroY", "heroZoom"])
    if (
      typeof document[key] !== "number" ||
      !Number.isFinite(document[key]) ||
      (document[key] as number) < (key === "heroZoom" ? 1 : 0) ||
      (document[key] as number) > (key === "heroZoom" ? 3 : 100)
    )
      fail();
  if (
    Object.keys(document).some(
      (key) =>
        ![
          "version",
          "heroVisible",
          "primaryLabel",
          "secondaryLabel",
          "sections",
          "heroCardId",
          "heroX",
          "heroY",
          "heroZoom",
          "liaisonsDescription",
        ].includes(key),
    )
  )
    fail();
  const groups = object(document.sections);
  if (Object.keys(groups).some((key) => !sections.includes(key))) fail();
  for (const section of sections) {
    const entries = groups[section];
    if (!Array.isArray(entries) || entries.length > 100) fail();
    const ids = new Set<string>();
    for (const raw of entries as unknown[]) {
      const entry = object(raw);
      if (
        Object.keys(entry).some(
          (key) => ![...textFields, "visible", "images"].includes(key),
        )
      )
        fail();
      for (const key of textFields)
        if (
          typeof entry[key] !== "string" ||
          (entry[key] as string).length >
            (["body", "mission", "goal", "highlights"].includes(key)
              ? 4000
              : 500)
        )
          fail();
      const id = String(entry.id);
      if (publishing && entry.visible && !String(entry.title).trim()) fail();
      if (!/^[a-zA-Z0-9-]{1,80}$/.test(id) || ids.has(id)) fail();
      ids.add(id);
      if (
        !link(String(entry.href)) ||
        typeof entry.visible !== "boolean" ||
        !icons.includes(String(entry.icon))
      )
        fail();
      if (
        entry.date &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(String(entry.date)) ||
          !Number.isFinite(Date.parse(String(entry.date))) ||
          new Date(String(entry.date)).toISOString().slice(0, 10) !==
            entry.date)
      )
        fail();
      if (!Array.isArray(entry.images) || entry.images.length > 30) fail();
      const sources = new Set<string>();
      for (const rawImage of entry.images as unknown[]) {
        const img = object(rawImage);
        if (sources.has(String(img.src))) fail();
        sources.add(String(img.src));
        if (
          Object.keys(img).some(
            (key) => !["src", "alt", "fit", "x", "y", "zoom"].includes(key),
          )
        )
          fail();
        // Ảnh nội bộ, không cho nhúng tracking hoặc nội dung thực thi từ bên ngoài.
        if (
          typeof img.src !== "string" ||
          !/^\/(?:images\/|assets\/|api\/pages\/alumni-card\/images\/alumni[a-f0-9]{32}(?:\?|$))/.test(
            img.src,
          ) ||
          !link(img.src)
        )
          fail();
        if (
          typeof img.alt !== "string" ||
          img.alt.length > 500 ||
          !["cover", "contain"].includes(String(img.fit))
        )
          fail();
        for (const key of ["x", "y", "zoom"])
          if (
            typeof img[key] !== "number" ||
            !Number.isFinite(img[key]) ||
            (img[key] as number) < (key === "zoom" ? 1 : 0) ||
            (img[key] as number) > (key === "zoom" ? 3 : 100)
          )
            fail();
      }
    }
  }
  return value;
}

export function publicAlumniHub(value: string) {
  const document = JSON.parse(value);
  for (const section of sections)
    document.sections[section] = document.sections[section].filter(
      (entry: { visible: boolean }) => entry.visible,
    );
  return JSON.stringify(document);
}

export function alumniImageIsPublic(value: string | undefined, slot: string) {
  if (!value) return false;
  const document = JSON.parse(value);
  const path = `/api/pages/alumni-card/images/${slot}`;
  return Object.values(document.sections).some((entries) =>
    (entries as { visible: boolean; images: { src: string }[] }[]).some(
      (entry) =>
        entry.visible &&
        entry.images.some((image) => image.src.split("?")[0] === path),
    ),
  );
}
