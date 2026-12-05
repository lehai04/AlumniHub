/**
 * VAI TRÒ: Đọc và kiểm tra danh mục địa điểm hành chính.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
import { ApiError } from "./su-kien.ts";

export type AdministrativeUnit = { code: string; name: string; kind: string };
type Listing = {
  items: AdministrativeUnit[];
  source: string;
  fetchedAt: string;
  stale: boolean;
};
const source = "https://provinces.open-api.vn/api/v2/";

export function locationStore(
  request: typeof fetch = fetch,
  now: () => number = Date.now,
) {
  const cache = new Map<string, { data: Listing; expires: number }>();
  const pending = new Map<string, Promise<Listing>>();
  async function load(key: string): Promise<Listing> {
    const saved = cache.get(key);
    if (saved && saved.expires > now()) return saved.data;
    const running = pending.get(key);
    if (running) return running;
    const result = (async () => {
      try {
        const response = await request(`${source}${key}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error("Location provider unavailable");
        const data = await response.json();
        const rows = key ? data.wards : data;
        if (!Array.isArray(rows) || !rows.length || rows.length > 5000)
          throw new Error("Invalid location response");
        const items = rows.map((row: Record<string, unknown>) => {
          const code = String(row.code).padStart(key ? 5 : 2, "0");
          if (
            !(key ? /^\d{5}$/ : /^\d{2}$/).test(code) ||
            typeof row.name !== "string" ||
            !row.name.trim() ||
            row.name.length > 160 ||
            typeof row.division_type !== "string"
          )
            throw new Error("Invalid administrative unit");
          if (
            key &&
            String(row.province_code).padStart(2, "0") !== key.slice(2, 4)
          )
            throw new Error("Ward belongs to another province");
          return { code, name: row.name, kind: row.division_type };
        });
        if (new Set(items.map((item) => item.code)).size !== items.length)
          throw new Error("Duplicate administrative codes");
        items.sort((a, b) => a.name.localeCompare(b.name, "vi"));
        const listing = {
          items,
          source,
          fetchedAt: new Date(now()).toISOString(),
          stale: false,
        };
        cache.set(key, { data: listing, expires: now() + 6 * 3600000 });
        return listing;
      } catch {
        if (saved && now() - Date.parse(saved.data.fetchedAt) < 7 * 86400000) {
          const fallback = { ...saved.data, stale: true };
          cache.set(key, { data: fallback, expires: now() + 60000 });
          return fallback;
        }
        throw new ApiError(503, "locations_unavailable");
      } finally {
        pending.delete(key);
      }
    })();
    pending.set(key, result);
    return result;
  }
  return {
    provinces: () => load(""),
    async wards(province: string) {
      if (!/^\d{2}$/.test(province))
        throw new ApiError(400, "invalid_province");
      if (!(await load("")).items.some((item) => item.code === province))
        throw new ApiError(404, "province_not_found");
      return load(`p/${province}?depth=2`);
    },
  };
}
export const locations = locationStore();

export async function resolveJobLocation(
  input: Record<string, unknown>,
  directory = locations,
) {
  const details = input.details;
  if (!details || typeof details !== "object" || Array.isArray(details))
    return input;
  const value = details as Record<string, unknown>;
  if (!value.provinceCode && !value.wardCode) return input;
  if (
    typeof value.provinceCode !== "string" ||
    !/^\d{2}$/.test(value.provinceCode)
  )
    throw new ApiError(400, "invalid_province");
  const province = (await directory.provinces()).items.find(
    (item) => item.code === value.provinceCode,
  );
  if (!province) throw new ApiError(400, "invalid_province");
  let ward: AdministrativeUnit | undefined;
  if (value.wardCode) {
    if (typeof value.wardCode !== "string" || !/^\d{5}$/.test(value.wardCode))
      throw new ApiError(400, "invalid_ward");
    ward = (await directory.wards(province.code)).items.find(
      (item) => item.code === value.wardCode,
    );
    if (!ward) throw new ApiError(400, "invalid_ward");
  }
  return {
    ...input,
    location: province.name,
    details: {
      ...value,
      provinceCode: province.code,
      provinceName: province.name,
      wardCode: ward?.code ?? "",
      wardName: ward?.name ?? "",
    },
  };
}
