import Link from "next/link";
import type { ReactNode } from "react";

export function DetailSection({
  title,
  description,
  children,
  action = false,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: boolean;
}) {
  return (
    <section className="cms-detail-section" data-action={action || undefined}>
      <header>
        <h3>{title}</h3>
        {description && <p>{description}</p>}
      </header>
      <div className="cms-detail-section-body">{children}</div>
    </section>
  );
}
export function DetailFields({
  fields,
}: {
  fields: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="cms-detail-fields">
      {fields.map((field) => (
        <div key={field.label}>
          <dt>{field.label}</dt>
          <dd>
            {field.value == null || field.value === ""
              ? "Chưa cập nhật"
              : field.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function DetailPageHeader({
  title,
  description,
  backHref,
  backLabel,
}: {
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
}) {
  return (
    <header className="cms-editor-heading">
      <div>
        <Link href={backHref}>← {backLabel}</Link>
        <p>Biên tập nội dung</p>
        <h1>{title}</h1>
        <span>{description}</span>
      </div>
    </header>
  );
}
