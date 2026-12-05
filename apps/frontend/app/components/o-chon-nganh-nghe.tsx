/**
 * VAI TRÒ: Ô tìm kiếm và lựa chọn ngành nghề.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { useState } from "react";
import { industries } from "../../lib/du-lieu-xem-thu-viec-lam";
import { SearchableLocation } from "./tim-va-chon-dia-diem";
import "./o-chon-dia-diem.css";

const defaultOptions = industries.map(([name]) => name);
export function IndustryField({
  value,
  initialValue = "",
  options = defaultOptions,
  onChange,
  required = false,
}: {
  value?: string;
  initialValue?: string;
  options?: readonly string[];
  onChange?: (value: string) => void;
  required?: boolean;
}) {
  const [internal, setInternal] = useState(initialValue);
  const selected = value ?? internal;
  const names = [...new Set([...options, ...(selected ? [selected] : [])])];
  return (
    <div className="location-fields industry-field">
      <SearchableLocation
        label="Ngành nghề"
        items={names.map((name) => ({
          code: encodeURIComponent(name),
          name,
          kind: "industry",
        }))}
        required={required}
        value={encodeURIComponent(selected)}
        selectedLabel={selected}
        placeholder={
          required ? "Gõ để tìm ngành nghề" : "Tất cả ngành nghề — gõ để tìm"
        }
        emptyText="Không tìm thấy ngành nghề phù hợp."
        onChange={(item) => {
          const next = item?.name ?? "";
          setInternal(next);
          onChange?.(next);
        }}
      />
      <input type="hidden" name="category" value={selected} />
    </div>
  );
}
