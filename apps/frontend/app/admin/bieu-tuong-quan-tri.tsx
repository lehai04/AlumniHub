const paths = {
  profile: "M20 21v-2a7 7 0 0 0-14 0v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  check: "M20 6 9 17l-5-5",
  clock: "M12 8v4l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  blocked: "m5 5 14 14 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  hidden:
    "m3 3 18 18 M10.6 10.6a2 2 0 0 0 2.8 2.8 M9.9 5.2A11 11 0 0 1 22 12a15 15 0 0 1-4 4 M6.5 6.5A15 15 0 0 0 2 12s4 7 10 7a11 11 0 0 0 4-.8",
  info: "M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  news: "M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5",
  events: "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2",
  members:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  card: "M3 5h18v14H3z M3 10h18 M7 15h4",
  website: "M3 4h18v16H3z M3 9h18 M8 9v11",
  services: "m12 3 9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  career: "M3 7h18v14H3z M8 7V3h8v4 M3 12a20 20 0 0 0 18 0 M12 11v4",
  community: "M21 11.5a8.5 8.5 0 0 1-8.5 8.5H3l2-5a8.5 8.5 0 1 1 16-3.5z",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  external: "M14 3h7v7 M21 3l-9 9 M10 3H3v18h18v-7",
  download: "M12 3v12 M7 10l5 5 5-5 M4 15v6h16v-6",
  refresh:
    "M20 7v5h-5 M4 17v-5h5 M6 7a7 7 0 0 1 12-2l2 3 M4 16l2 3a7 7 0 0 0 12-2",
} as const;
export type CmsIconName = keyof typeof paths;
export function CmsIcon({ name }: { name: CmsIconName }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
