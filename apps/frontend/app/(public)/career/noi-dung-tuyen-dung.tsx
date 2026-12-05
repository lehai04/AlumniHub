"use client";

import { useEffect, useState } from "react";

export function JobText({
  value,
  presentation,
}: {
  value: string;
  presentation?: "bullets" | "checks";
}) {
  const rich = /<\/?(?:p|ul|ol|li|strong|em|h[2-6]|br|div|blockquote)\b/i.test(
    value,
  );
  const [cleaned, setCleaned] = useState<{
    source: string;
    html: string;
  } | null>(null);
  useEffect(() => {
    if (!rich) return;
    let current = true;
    import("../../../lib/noi-dung-html-trinh-duyet").then(
      ({ cleanNewsHtmlClient }) => {
        if (current)
          setCleaned({ source: value, html: cleanNewsHtmlClient(value) });
      },
    );
    return () => {
      current = false;
    };
  }, [value, rich]);
  if (rich && cleaned?.source === value) {
    return (
      <div
        className="job-detail-prose"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Sanitized by DOMPurify and the existing HTML allowlist.
        dangerouslySetInnerHTML={{ __html: cleaned.html }}
      />
    );
  }
  if (rich)
    return <p className="job-detail-prose">{value.replace(/<[^>]*>/g, " ")}</p>;
  if (presentation)
    return (
      <ul className={`job-detail-prose job-text-${presentation}`}>
        {value
          .split(/\n\s*\n|\r?\n/)
          .filter(Boolean)
          .map((text) => (
            <li key={text}>{text.replace(/^\s*[-•*]\s+/, "")}</li>
          ))}
      </ul>
    );
  return (
    <div className="job-detail-prose">
      {value
        .split(/\n\s*\n/)
        .filter(Boolean)
        .map((paragraph) => {
          const lines = paragraph.split("\n");
          const list = lines.every((line) => /^\s*[-•*]\s+/.test(line));
          return list ? (
            <ul key={paragraph}>
              {lines.map((line) => (
                <li key={line}>{line.replace(/^\s*[-•*]\s+/, "")}</li>
              ))}
            </ul>
          ) : (
            <p key={paragraph}>{paragraph}</p>
          );
        })}
    </div>
  );
}
