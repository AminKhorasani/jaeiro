import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Jaeiro line-icon set — one consistent 24px grid, 1.8 stroke, round caps.
 * Replaces emoji-as-icon in navigation/actions (docs/04 a11y: emoji carried meaning alone).
 * Directional icons (arrow/chevron) are drawn for RTL: "arrow-start" points left (= forward in RTL).
 */
const paths: Record<string, React.ReactNode> = {
  home: (
    <>
      <path d="M3.5 10.5 12 4l8.5 6.5" />
      <path d="M5.5 9v10a1 1 0 0 0 1 1H10v-5.5h4V20h3.5a1 1 0 0 0 1-1V9" />
    </>
  ),
  map: (
    <>
      <path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
  collection: (
    <>
      <rect x="4" y="7" width="13" height="13" rx="2.5" />
      <path d="M7.5 4H18a2 2 0 0 1 2 2v10.5" />
      <path d="m8.5 11 2 2 3.5-3.5" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v3.5M8.5 20h7M9.5 20l.5-3.5h4l.5 3.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z" />
      <path d="M14 6v12" strokeDasharray="2 2.2" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.6 8a3 3 0 0 0 1.9 1.9L20 11.5l-4.5 1.6a3 3 0 0 0-1.9 1.9L12 19.5 10.4 15a3 3 0 0 0-1.9-1.9L4 11.5l4.5-1.6A3 3 0 0 0 10.4 8L12 3.5Z" />
    </>
  ),
  chat: (
    <>
      <path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.6A7.5 7.5 0 1 1 20 12Z" />
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" strokeWidth={2.6} />
    </>
  ),
  bookmark: <path d="M6.5 4h11a1 1 0 0 1 1 1v15l-6.5-4-6.5 4V5a1 1 0 0 1 1-1Z" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  star: <path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4-3.9-3.8 5.4-.8L12 4Z" />,
  pen: (
    <>
      <path d="M15.5 5.5 18.5 8.5 9 18l-4 1 1-4 9.5-9.5Z" />
      <path d="m13.5 7.5 3 3" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
    </>
  ),
  flame: (
    <path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-3.5-9.5-2 1.5-3 3.5-3 5.5-1-.5-1.8-1.6-2-3C7.5 9.5 6 12 6 15a6 6 0 0 0 6 6Z" />
  ),
  users: (
    <>
      <circle cx="9" cy="9" r="3.3" />
      <path d="M3 19.5a6 6 0 0 1 12 0M15.5 6a3 3 0 0 1 0 6M17.5 14.5a5.5 5.5 0 0 1 3.5 5" />
    </>
  ),
  "arrow-start": <path d="M19 12H5m0 0 5.5-5.5M5 12l5.5 5.5" />,
  "chevron-start": <path d="m14.5 6-6 6 6 6" />,
  "chevron-end": <path d="m9.5 6 6 6-6 6" />,
  minus: <path d="M5 12h14" />,
  layers: (
    <>
      <path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z" />
      <path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5" />
    </>
  ),
  locate: (
    <>
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="2" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
    </>
  ),
  expand: <path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" />,
  shrink: <path d="M9 4.5V9H4.5M19.5 9H15V4.5M15 19.5V15h4.5M4.5 15H9v4.5" />,
  lasso: (
    <>
      <path d="M7 17.5c-2.4-1-4-2.9-4-5C3 8.9 7 6 12 6s9 2.9 9 6.5S17 19 12 19c-1 0-2-.1-2.9-.3" />
      <path d="M8.5 16.5a2 2 0 1 0 0 .1M8 18.5c-.4 1.4-1.4 2.5-2.5 3" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </>
  ),
  sunrise: (
    <>
      <path d="M7 17a5 5 0 0 1 10 0M3 17h18M6 21h12" />
      <path d="M12 4v5m0-5-2.5 2.5M12 4l2.5 2.5M4.9 10.9l1.4 1.4M19.1 10.9l-1.4 1.4" />
    </>
  ),
  sunset: (
    <>
      <path d="M7 17a5 5 0 0 1 10 0M3 17h18M6 21h12" />
      <path d="M12 9V4m0 5L9.5 6.5M12 9l2.5-2.5M4.9 10.9l1.4 1.4M19.1 10.9l-1.4 1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />,
  shuffle: (
    <>
      <path d="M3 7h3.5a4 4 0 0 1 3.3 1.8l4.4 6.4A4 4 0 0 0 17.5 17H21m0 0-2.5-2.5M21 17l-2.5 2.5" />
      <path d="M3 17h3.5a4 4 0 0 0 3.3-1.8l.7-1M21 7h-3.5a4 4 0 0 0-3.3 1.8l-.7 1M21 7l-2.5-2.5M21 7l-2.5 2.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  share: (
    <>
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="17.5" cy="6" r="2.5" />
      <circle cx="17.5" cy="18" r="2.5" />
      <path d="m8.2 10.8 7-3.6M8.2 13.2l7 3.6" />
    </>
  ),
  flag: <path d="M5.5 21V4.5m0 0h11l-2.5 4 2.5 4h-11" />,
  "check-circle": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.3 2.4 2.4 4.6-5" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6l7-2.5Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className,
  strokeWidth = 1.8,
  title,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5 shrink-0", className)}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
    >
      {paths[name]}
    </svg>
  );
}
