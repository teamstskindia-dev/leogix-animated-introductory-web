import type { SVGProps } from "react";

const base: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export const Icons = {
  brain: () => (
    <svg {...base}>
      <path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3 3 0 0 0 6.5 17 2.5 2.5 0 0 0 9 19.5h.5V4.5Z" />
      <path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2 3 3 0 0 1-2.5 4.3 2.5 2.5 0 0 1-2.5 2.5h-.5V4.5Z" />
      <path d="M9.5 9H8M14.5 9H16M9.5 14H8M14.5 14H16" />
    </svg>
  ),
  network: () => (
    <svg {...base}>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="5" cy="18" r="2.2" />
      <circle cx="19" cy="18" r="2.2" />
      <circle cx="12" cy="13" r="1.6" />
      <path d="M12 7.2v4.2M10.7 14l-4 2.6M13.3 14l4 2.6M7.2 18h9.6" />
    </svg>
  ),
  spark: () => (
    <svg {...base} strokeWidth={1.9}>
      <path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z" />
      <path d="M19 16v4M17 18h4" />
    </svg>
  ),
  key: () => (
    <svg {...base}>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M17 6l3 3M15 8l2 2" />
    </svg>
  ),
  shield: () => (
    <svg {...base}>
      <path d="M12 3 5 6v6c0 4.2 3 7.6 7 9 4-1.4 7-4.8 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  userCheck: () => (
    <svg {...base}>
      <circle cx="10" cy="8" r="3.5" />
      <path d="M3.5 20a6.5 6.5 0 0 1 11-4.7" />
      <path d="m15.5 18 2 2 4-4" />
    </svg>
  ),
  refresh: () => (
    <svg {...base}>
      <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  ),
};

export function ArrowRight() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" />
    </svg>
  );
}

export function ArrowUp() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M7 11V3M3.5 6.5 7 3l3.5 3.5" />
    </svg>
  );
}

export function Chevron() {
  return (
    <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 4.5 6 7.5l3-3" />
    </svg>
  );
}
