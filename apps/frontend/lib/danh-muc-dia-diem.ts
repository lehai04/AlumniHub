/**
 * VAI TRÒ: Đọc và kiểm tra danh mục địa điểm hành chính.
 * CÁCH ĐỌC: Đọc các hàm export bên dưới để tìm điểm gọi; giữ nguyên tên trường API khi chỉ chỉnh giao diện.
 */
export type AdministrativeUnit = { code: string; name: string; kind: string };
export type LocationListing = {
  items: AdministrativeUnit[];
  source: string;
  fetchedAt: string;
  stale: boolean;
};
export type LocationValue = {
  province: string;
  provinceCode?: string;
  wardCode?: string;
  wardName?: string;
};
export function provinceKey(value: string) {
  return value
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .replace(/^(tinh|thanh pho|tp\.?)\s*/u, "")
    .trim();
}
export function matchesProvince(actual: string, selected: string) {
  return !selected || provinceKey(actual) === provinceKey(selected);
}
