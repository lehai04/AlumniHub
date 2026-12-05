import { isValidElement, type ReactNode } from "react";

/** Chỉ xuất nội dung của ô, không xuất nút thao tác hay mã HTML. */
export function cmsCellText(value: ReactNode): string {
  if (value == null || typeof value === "boolean") return "";
  if (typeof value === "string" || typeof value === "number")
    return String(value);
  if (Array.isArray(value))
    return value.map(cmsCellText).filter(Boolean).join(" ");
  if (isValidElement<{ children?: ReactNode }>(value))
    return cmsCellText(value.props.children);
  return "";
}
