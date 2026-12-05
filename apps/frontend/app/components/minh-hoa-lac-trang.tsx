/**
 * VAI TRÒ: Minh họa chuyển động khi không tìm thấy trang.
 * CÁCH ĐỌC: Tìm phần return (...) để sửa bố cục; các import ở đầu file chỉ ra thành phần và dữ liệu liên quan.
 */
"use client";

import { useEffect, useRef, useState } from "react";

export function BackButton() {
  function goBack() {
    // Navigation entries also cover client-side routing, unlike document.referrer.
    const navigation = (
      window as Window & {
        navigation?: {
          currentEntry?: { index: number };
          entries(): { url: string | null; index: number }[];
        };
      }
    ).navigation;
    const previous = navigation
      ?.entries()
      .find(
        (entry) => entry.index === (navigation.currentEntry?.index ?? 0) - 1,
      );
    const previousUrl = previous?.url ?? document.referrer;
    const isLocal =
      previousUrl && new URL(previousUrl).origin === location.origin;
    if (window.history.length > 1 && isLocal) window.history.back();
    else window.location.assign("/");
  }
  return (
    <button className="lost-back" type="button" onClick={goBack}>
      Quay lại trang trước
    </button>
  );
}

export function LostAnimation() {
  const scene = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setReduced(preference.matches);
    const syncVisibility = () => setHidden(document.hidden);
    syncPreference();
    syncVisibility();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  function replay() {
    if (reduced) return;
    const animations = scene.current?.getAnimations({ subtree: true }) ?? [];
    const character = animations.find(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName === "lost-character",
    );
    const time = Number(character?.currentTime ?? 0) % 7000;
    if (!paused && time >= 1000 && time < 3500) return;
    // Seek the existing timeline; repeated clicks never create extra animations.
    for (const animation of animations) animation.currentTime = 1000;
    setPaused(false);
  }

  return (
    <div
      className="lost-illustration"
      data-paused={paused || hidden || reduced}
    >
      <button
        ref={scene}
        className="lost-scene"
        type="button"
        onClick={replay}
        disabled={reduced}
        aria-label="Phát lại hoạt hình người tiền sử cầm dây điện"
      >
        <svg viewBox="0 0 600 340" fill="none" aria-hidden="true">
          <g className="lost-ground">
            <ellipse cx="300" cy="302" rx="234" ry="8" fill="#efeee9" />
            <path
              d="M66 300H540"
              stroke="#dedfd6"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
          <g className="lost-rocks">
            <path d="m88 300 7-56 14-23 25 3 14 31 6 45Z" fill="#e3e5df" />
            <path d="m109 221 25 3 14 31 6 45h-23Z" fill="#d8dcd4" />
            <path
              d="m434 300 9-162 15-35 25-14 25 13 13 36 13 162Z"
              fill="#e8eae4"
            />
            <path d="m483 89 25 13 13 36 13 162h-35Z" fill="#dfe3da" />
            <path d="m83 210 4-17 17-5h47l11 12-8 14H93Z" fill="#dde1d8" />
            <path d="m113 179-5-25 9-10 16 3 1 20-10 17Z" fill="#e5e8e0" />
            <path
              d="m451 171 8-20m45 104 9-22"
              stroke="#d0d6c9"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          <g className="lost-plants" fill="#7b9456">
            <path d="M72 300c-18-19-7-30 2-18-1-24 15-25 16-6 15-16 20-2 7 24Z" />
            <path d="M159 300c-14-12-7-19 1-10 2-19 12-19 13-1 10-10 16-4 10 11Z" />
            <path d="M412 300c-13-19-6-26 3-16 6-23 17-20 14-2 15-9 17 2 7 18Z" />
            <path d="M540 300c1-17 8-18 9-5 10-12 17-8 16 5Z" />
          </g>
          <ellipse
            className="lost-shadow"
            cx="300"
            cy="300"
            rx="46"
            ry="5"
            fill="#d9d8cf"
          />
          <g stroke="#37352f" strokeWidth="4" strokeLinecap="round">
            <path
              className="lost-cable-left"
              d="M152 300C215 305 238 295 254 225"
            />
            <path
              className="lost-cable-right"
              d="M448 300C385 305 362 295 346 225"
            />
          </g>
          <g className="lost-character">
            <g
              className="lost-electric-glow"
              stroke="#f6cc50"
              strokeWidth="24"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0"
            >
              <path d="M300 122v122m-25-44-35-12m85 12 35-12m-70 56-24 35m44-35 24 35" />
              <ellipse
                cx="300"
                cy="145"
                rx="30"
                ry="37"
                fill="#f6cc50"
                stroke="none"
              />
            </g>
            <g className="lost-leg lost-leg-left">
              <path
                className="lost-skin"
                d="m286 244-4 47-8 5q-5 5 3 5h15l7-55"
                fill="#e9b58c"
              />
              <g
                className="lost-skeleton"
                stroke="#fff8df"
                strokeWidth="7"
                strokeLinecap="round"
              >
                <path d="m290 249-3 22-2 23-8 3" />
                <circle cx="287" cy="273" r="4" />
              </g>
            </g>
            <g className="lost-leg lost-leg-right">
              <path
                className="lost-skin"
                d="m302 246 5 54h17q7-2 0-6l-7-3-1-46"
                fill="#f0c6a1"
              />
              <g
                className="lost-skeleton"
                stroke="#fff8df"
                strokeWidth="7"
                strokeLinecap="round"
              >
                <path d="m309 249 3 22 2 23 8 3" />
                <circle cx="312" cy="273" r="4" />
              </g>
            </g>
            <g className="lost-body">
              <g className="lost-skin">
                <path
                  d="m278 181 18-7 25 12 14 65-14-3-11 6-12-6-12 7-20-6Z"
                  fill="#e5a033"
                />
                <path d="m278 181 18-7 6 22-27 20Z" fill="#f0c6a1" />
                <path
                  d="m296 199 3 8-7 1Zm19 17 7 2-3 7Zm-33 13 8-2-2 8Zm24 9 5 5-7 3Zm16-43 5 9-7-1Zm-44 14 6 5-8 2Z"
                  fill="#a96c2c"
                />
              </g>
              <g
                className="lost-skeleton"
                stroke="#fff8df"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M300 181v58m-21-44 21-7 21 7m-40 7q19 13 38 0m-36 10q17 13 34 0m-31 11q14 10 28 0m-25 13 11 11 12-11" />
              </g>
            </g>
            <g className="lost-arm lost-arm-left">
              <g
                className="lost-skin"
                stroke="#e9b58c"
                strokeWidth="14"
                strokeLinecap="round"
              >
                <path d="M277 198 263 210 254 225" />
                <path d="m254 225-5-4m5 4 1-7" strokeWidth="5" />
              </g>
              <g
                className="lost-skeleton"
                stroke="#fff8df"
                strokeWidth="6"
                strokeLinecap="round"
              >
                <path d="M277 198 263 210 254 225m0 0-5-4m5 4 1-7" />
                <circle cx="263" cy="210" r="4" />
              </g>
            </g>
            <g className="lost-arm lost-arm-right">
              <g
                className="lost-skin"
                stroke="#f0c6a1"
                strokeWidth="14"
                strokeLinecap="round"
              >
                <path d="M323 198 337 210 346 225" />
                <path d="m346 225 5-4m-5 4-1-7" strokeWidth="5" />
              </g>
              <g
                className="lost-skeleton"
                stroke="#fff8df"
                strokeWidth="6"
                strokeLinecap="round"
              >
                <path d="M323 198 337 210 346 225m0 0 5-4m-5 4-1-7" />
                <circle cx="337" cy="210" r="4" />
              </g>
            </g>
            <g className="lost-head">
              <g className="lost-skin">
                <path
                  className="lost-hair"
                  d="M270 164q-9-19 0-35-1-17 17-20l6-5 9 3 10-3 10 8q17 5 10 28l2 26-13 16h-39Z"
                  fill="#493025"
                />
                <ellipse cx="300" cy="145" rx="27" ry="30" fill="#f0c6a1" />
                <ellipse cx="272" cy="150" rx="6" ry="9" fill="#e9b58c" />
                <ellipse cx="328" cy="150" rx="6" ry="9" fill="#e9b58c" />
                <path
                  className="lost-hair"
                  d="m273 134 3-16 23-8 24 8 5 16-14-5-5-9-11 9-11-2Z"
                  fill="#493025"
                />
                <path
                  className="lost-beard"
                  d="M275 153q7 6 13 1 12-8 24 0 7 4 13-1l3 17-11 14-10-2-7 7-8-6-10 1-12-15Z"
                  fill="#493025"
                />
                <path d="m297 145-3 9q6 5 12 0" fill="#dba27e" />
                <g
                  className="lost-eyes"
                  stroke="#493025"
                  strokeWidth="3"
                  strokeLinecap="round"
                >
                  <path d="m281 137 9-2m20 0 9 2" />
                  <ellipse
                    cx="287"
                    cy="144"
                    rx="2"
                    ry="3"
                    fill="#493025"
                    stroke="none"
                  />
                  <ellipse
                    cx="313"
                    cy="144"
                    rx="2"
                    ry="3"
                    fill="#493025"
                    stroke="none"
                  />
                </g>
                <g className="lost-surprise">
                  <ellipse cx="286" cy="143" rx="6" ry="8" fill="white" />
                  <ellipse cx="314" cy="143" rx="6" ry="8" fill="white" />
                  <circle cx="287" cy="144" r="2.5" fill="#493025" />
                  <circle cx="313" cy="144" r="2.5" fill="#493025" />
                </g>
                <path
                  className="lost-mouth"
                  d="M293 164q7 5 14-1"
                  stroke="#f0c6a1"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <ellipse
                  className="lost-surprise"
                  cx="300"
                  cy="166"
                  rx="5"
                  ry="7"
                  fill="#f0c6a1"
                />
              </g>
              <g className="lost-skeleton">
                <path
                  d="M277 143q0-26 23-26t23 26l-5 15-7 2v13h-22v-13l-7-2Z"
                  fill="#fff8df"
                />
                <ellipse cx="289" cy="142" rx="7" ry="9" fill="#493025" />
                <ellipse cx="311" cy="142" rx="7" ry="9" fill="#493025" />
                <path d="m300 151-4 7h8Z" fill="#493025" />
                <path
                  d="M294 164v6m6-6v6m6-6v6"
                  stroke="#493025"
                  strokeWidth="2"
                />
              </g>
            </g>
            <g
              className="lost-sparks"
              stroke="#e7ae20"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m229 174-12-8 3 14-10-2m155-5 11-10-1 15 12-3M269 110l-9-12 12 1-2-12m60 173 12 8-1-12 11 4" />
            </g>
          </g>
        </svg>
      </button>
      <button
        className="lost-playback"
        type="button"
        onClick={() => setPaused(!paused)}
        disabled={reduced}
        aria-pressed={paused}
      >
        <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          {paused || reduced ? (
            <path d="m7 4 9 6-9 6Z" />
          ) : (
            <path d="M6 4h3v12H6Zm5 0h3v12h-3Z" />
          )}
        </svg>
        {reduced
          ? "Đã giảm chuyển động"
          : paused
            ? "Tiếp tục hoạt hình"
            : "Tạm dừng hoạt hình"}
      </button>
    </div>
  );
}
