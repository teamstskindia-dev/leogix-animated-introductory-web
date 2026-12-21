/** Join class names, skipping falsy values. */
export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/** Width of the design artboard every section is drawn on. */
export const ARTBOARD = 1440;

export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Phones and tablets (a touch screen is the main input): lighter effects, and nothing in the way of touch scrolling. */
export const isTouchDevice = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;

/**
 * Run `update` on every scroll and resize (and once right away), like the
 * original page's scroll handlers. Returns a cleanup function.
 */
export function onScrollResize(update: () => void) {
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
  return () => {
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
  };
}
