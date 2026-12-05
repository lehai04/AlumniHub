/**
 * VAI TRÒ: Ô nhập tìm kiếm và chọn địa điểm chuẩn.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import type { AdministrativeUnit } from "../../lib/danh-muc-dia-diem";

function searchKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/gi, "d")
    .toLocaleLowerCase("vi")
    .trim();
}

export function SearchableLocation({
  label,
  items,
  value,
  selectedLabel,
  placeholder,
  disabled = false,
  required = false,
  emptyText = "Không tìm thấy địa điểm phù hợp.",
  onChange,
}: {
  label: string;
  items: AdministrativeUnit[];
  value: string;
  selectedLabel: string;
  placeholder: string;
  disabled?: boolean;
  required?: boolean;
  emptyText?: string;
  onChange: (item: AdministrativeUnit | undefined) => void;
}) {
  const id = useId(),
    input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [active, setActive] = useState(0);
  const tokens = searchKey(query).split(/\s+/).filter(Boolean);
  const matches = items.filter((item) => {
    const words = searchKey(item.name).split(/\s+/);
    return tokens.every((token) =>
      words.some((word) => word.startsWith(token)),
    );
  });
  const expanded = open && !disabled;
  function choose(item: AdministrativeUnit | undefined) {
    onChange(item);
    input.current?.focus();
    setQuery("");
    setOpen(false);
    setActive(0);
  }
  function show() {
    if (!disabled) {
      setQuery("");
      setActive(0);
      setOpen(true);
    }
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!expanded) {
        show();
        return;
      }
      const next = Math.max(
        0,
        Math.min(
          matches.length - 1,
          active + (event.key === "ArrowDown" ? 1 : -1),
        ),
      );
      setActive(next);
      list.current
        ?.querySelectorAll('[role="option"]')
        [next]?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (event.key === "Enter" && expanded) {
      event.preventDefault();
      if (matches[active]) choose(matches[active]);
    }
  }
  return (
    <fieldset
      className="location-combobox"
      aria-label={label}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id}>
        {label}
        {required ? " *" : ""}
      </label>
      <div className="location-combobox-control">
        <input
          id={id}
          ref={input}
          role="combobox"
          aria-label={label}
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={
            expanded && matches[active]
              ? `${id}-option-${matches[active].code}`
              : undefined
          }
          autoComplete="off"
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          value={expanded ? query : selectedLabel}
          onFocus={show}
          onClick={() => {
            if (!expanded) show();
          }}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
            if (list.current) list.current.scrollTop = 0;
          }}
          onKeyDown={keyDown}
        />
        <div className="location-combobox-buttons">
          {value && (
            <button
              type="button"
              disabled={disabled}
              aria-label={`Xóa ${label.toLocaleLowerCase("vi")}`}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(undefined)}
            >
              ×
            </button>
          )}
          <button
            type="button"
            disabled={disabled}
            aria-label={`${expanded ? "Đóng" : "Mở"} danh sách ${label.toLocaleLowerCase("vi")}`}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              if (expanded) setOpen(false);
              else {
                input.current?.focus();
                show();
              }
            }}
          >
            ▾
          </button>
        </div>
      </div>
      {expanded && (
        <div className="location-combobox-popup">
          <div ref={list} id={`${id}-list`} role="listbox" aria-label={label}>
            {matches.map((item, index) => (
              <button
                key={item.code}
                id={`${id}-option-${item.code}`}
                type="button"
                role="option"
                tabIndex={-1}
                aria-selected={item.code === value}
                data-active={index === active}
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActive(index)}
                onClick={() => choose(item)}
              >
                {item.name}
              </button>
            ))}
          </div>
          {!matches.length && <p role="status">{emptyText}</p>}
          <p className="location-combobox-hint">
            {matches.length} kết quả · Gõ tên có dấu hoặc không dấu
          </p>
        </div>
      )}
    </fieldset>
  );
}
