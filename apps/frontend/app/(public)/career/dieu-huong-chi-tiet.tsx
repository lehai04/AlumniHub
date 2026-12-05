"use client";

import { useEffect, useRef, useState } from "react";
import { CareerIcon } from "./bieu-tuong-viec-lam";

export function JobSectionNav({
  sections,
}: {
  sections: { id: string; title: string }[];
}) {
  const nav = useRef<HTMLElement>(null);
  const clicked = useRef<string | null>(null);
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const root = nav.current?.closest("dialog");
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (clicked.current) return;
        const threshold =
          (nav.current?.getBoundingClientRect().bottom ?? 140) + 24;
        let selected = sections[0]?.id;
        let distance = Number.POSITIVE_INFINITY;
        for (const section of sections) {
          const element = document.getElementById(section.id);
          if (!element) continue;
          const nextDistance = Math.abs(
            element.getBoundingClientRect().top - Math.max(160, threshold),
          );
          if (nextDistance < distance) {
            distance = nextDistance;
            selected = section.id;
          }
        }
        setActive(selected);
      });
    };
    const target = root ?? window;
    const resume = () => {
      clicked.current = null;
      update();
    };
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    for (const input of inputs)
      target.addEventListener(input, resume, { passive: true });
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      for (const input of inputs) target.removeEventListener(input, resume);
      target.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);
  return (
    <nav ref={nav} className="job-detail-tabs" aria-label="Nội dung tuyển dụng">
      {sections.map(({ id, title }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          onClick={() => {
            clicked.current = id;
            setActive(id);
          }}
        >
          <CareerIcon
            name={
              id.endsWith("requirements")
                ? "user"
                : id.endsWith("benefits")
                  ? "heart"
                  : id.endsWith("process")
                    ? "briefcase"
                    : "file"
            }
          />
          {title}
        </a>
      ))}
    </nav>
  );
}
