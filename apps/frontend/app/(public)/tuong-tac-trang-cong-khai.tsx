/**
 * VAI TRÒ: Hiệu ứng xuất hiện và tương tác của website công khai.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useEffect } from "react";

const revealTargets = [
  ".home-section-heading",
  ".home-story",
  ".home-career-card",
  ".featured-news-card",
  ".news-editorial-card",
  ".news-editorial-lead",
  ".event-card",
  ".career-job-card",
  ".network-member-card",
  ".member-profile-section",
  ".community-feed-post",
  ".services-sections .info-card",
  ".community-side-note",
].join(",");

export function PublicExperience() {
  useEffect(() => {
    const main = document.getElementById("main");
    if (
      !main ||
      !("IntersectionObserver" in window) ||
      typeof Element.prototype.animate !== "function"
    )
      return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let seen = new WeakSet<HTMLElement>();
    let frame = 0;
    const animations = new Map<HTMLElement, Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const element = entry.target as HTMLElement;
          const animation = animations.get(element);
          observer.unobserve(element);
          if (!animation) continue;
          animation.play();
          void animation.finished
            .then(() => {
              animation.cancel();
              if (animations.get(element) === animation)
                animations.delete(element);
            })
            .catch(() => {});
        }
      },
      { threshold: 0, rootMargin: "0px 0px -24px 0px" },
    );
    const scan = () => {
      if (preference.matches) return;
      for (const element of main.querySelectorAll<HTMLElement>(revealTargets)) {
        if (seen.has(element)) continue;
        seen.add(element);
        if (element.getBoundingClientRect().top < window.innerHeight + 24)
          continue;
        // Web Animations keeps React-owned HTML untouched during streaming hydration.
        const animation = element.animate(
          [
            { opacity: 0, translate: "0 16px" },
            { opacity: 1, translate: "0 0" },
          ],
          {
            duration: 500,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            fill: "both",
          },
        );
        animation.pause();
        animation.currentTime = 0;
        animations.set(element, animation);
        observer.observe(element);
      }
      for (const [element, animation] of animations) {
        if (element.isConnected) continue;
        observer.unobserve(element);
        animation.cancel();
        animations.delete(element);
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    };
    const stopMotion = () => {
      if (preference.matches) {
        observer.disconnect();
        seen = new WeakSet<HTMLElement>();
        for (const animation of animations.values()) animation.cancel();
        animations.clear();
      } else schedule();
    };
    const revealFocused = (event: FocusEvent) => {
      if (!(event.target instanceof Node)) return;
      for (const [element, animation] of animations) {
        if (!element.contains(event.target)) continue;
        observer.unobserve(element);
        animation.cancel();
        animations.delete(element);
      }
    };
    const mutations = new MutationObserver(schedule);
    mutations.observe(main, { childList: true, subtree: true });
    preference.addEventListener("change", stopMotion);
    main.addEventListener("focusin", revealFocused);
    scan();
    return () => {
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
      preference.removeEventListener("change", stopMotion);
      main.removeEventListener("focusin", revealFocused);
      for (const animation of animations.values()) animation.cancel();
    };
  }, []);
  return null;
}
