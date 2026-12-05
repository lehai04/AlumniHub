/**
 * VAI TRÒ: Các ô chọn tỉnh thành và phường xã có liên kết.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useEffect, useState } from "react";
import {
  type LocationListing,
  type LocationValue,
  provinceKey,
} from "../../lib/danh-muc-dia-diem";
import "./o-chon-dia-diem.css";

const requests = new Map<string, Promise<LocationListing>>();
function load(path: string, retry = 0) {
  if (retry) requests.delete(path);
  let running = requests.get(path);
  if (!running) {
    running = fetch(path, { signal: AbortSignal.timeout(12000) })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            "Không tải được danh mục địa điểm. Vui lòng thử lại.",
          );
        return response.json() as Promise<LocationListing>;
      })
      .catch(() => {
        requests.delete(path);
        throw new Error("Không tải được danh mục địa điểm. Vui lòng thử lại.");
      });
    requests.set(path, running);
    // Keep browser cache bounded and refresh data without reloading the application.
    setTimeout(() => requests.delete(path), 5 * 60000);
  }
  return running;
}
export function LocationFields({
  value,
  onChange,
  required = false,
  initialValue,
  compact = false,
}: {
  value?: LocationValue;
  onChange?: (value: LocationValue) => void;
  initialValue?: LocationValue;
  required?: boolean;
  compact?: boolean;
}) {
  const [internal, setInternal] = useState<LocationValue>(
    initialValue ?? { province: "" },
  );
  const selected = value ?? internal;
  const [provinces, setProvinces] = useState<LocationListing | null>(null),
    [wards, setWards] = useState<LocationListing | null>(null);
  const [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  const [loadingWards, setLoadingWards] = useState(false);
  const province = provinces?.items.find(
    (item) =>
      item.code === selected.provinceCode ||
      provinceKey(item.name) === provinceKey(selected.province),
  );
  const code = province?.code ?? "";
  useEffect(() => {
    let active = true;
    setError("");
    load("/api/locations/provinces", attempt)
      .then((data) => {
        if (active) setProvinces(data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    let active = true;
    setWards(null);
    if (!code) return;
    setLoadingWards(true);
    setError("");
    load(`/api/locations/provinces/${code}/wards`, attempt)
      .then((data) => {
        if (active) setWards(data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      })
      .finally(() => {
        if (active) setLoadingWards(false);
      });
    return () => {
      active = false;
    };
  }, [code, attempt]);
  function change(next: LocationValue) {
    setInternal(next);
    onChange?.(next);
  }
  return (
    <div
      className={`location-fields${compact ? " location-fields-compact" : ""}`}
    >
      <label>
        Tỉnh/thành phố{required ? " *" : ""}
        <select
          aria-label="Tỉnh/thành phố"
          required={required}
          disabled={!provinces}
          value={code || (selected.province ? "legacy" : "")}
          onChange={(event) => {
            const item = provinces?.items.find(
              (item) => item.code === event.target.value,
            );
            change({
              province: item?.name ?? "",
              provinceCode: item?.code ?? "",
              wardCode: "",
              wardName: "",
            });
          }}
        >
          <option value="">
            {provinces
              ? required
                ? "Chọn tỉnh/thành phố"
                : "Tất cả tỉnh/thành phố"
              : "Đang tải tỉnh/thành phố…"}
          </option>
          {selected.province && !province && (
            <option value="legacy">
              {selected.province} (địa điểm đã lưu)
            </option>
          )}
          {provinces?.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Phường/xã/đặc khu
        <select
          aria-label="Phường/xã/đặc khu"
          name="wardCode"
          disabled={!code || loadingWards || !wards}
          value={selected.wardCode ?? ""}
          onChange={(event) => {
            const item = wards?.items.find(
              (item) => item.code === event.target.value,
            );
            change({
              ...selected,
              province: province?.name ?? selected.province,
              provinceCode: code,
              wardCode: item?.code ?? "",
              wardName: item?.name ?? "",
            });
          }}
        >
          <option value="">
            {!code
              ? "Chọn tỉnh/thành phố trước"
              : loadingWards
                ? "Đang tải phường/xã…"
                : "Tất cả phường/xã/đặc khu"}
          </option>
          {selected.wardCode &&
            !wards?.items.some((item) => item.code === selected.wardCode) && (
              <option value={selected.wardCode}>
                {selected.wardName || "Địa điểm đã lưu"}
              </option>
            )}
          {wards?.items.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <input
        type="hidden"
        name="location"
        value={province?.name ?? selected.province}
      />
      <input type="hidden" name="provinceCode" value={code} />
      {error && (
        <div className="location-error">
          <span role="alert">{error}</span>
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            Thử tải lại
          </button>
        </div>
      )}
      {(provinces?.stale || wards?.stale) && (
        <p className="location-error" role="status">
          Đang dùng danh mục đã tải trước đó; nguồn dữ liệu tạm thời chưa phản
          hồi.
        </p>
      )}
    </div>
  );
}
