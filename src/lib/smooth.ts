import type Lenis from "lenis";

/** Shared Lenis instance so any component can scroll or pause the page. */
let instance: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instance = l;
};
export const getLenis = () => instance;

/** Smoothly scroll to an element (or the top) — falls back to native scrolling. */
export function scrollToTarget(target: HTMLElement | number) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (instance && !reduce) {
    instance.scrollTo(target, {
      duration: 1.4,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
    return;
  }
  const top = typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
}

/** Open the "Contact us" dialog (components/ContactModal.tsx) from anywhere on the homepage. */
export const CONTACT_EVENT = "leogix:contact";
export const openContact = (product?: string) =>
  window.dispatchEvent(new CustomEvent(CONTACT_EVENT, { detail: { product } }));
