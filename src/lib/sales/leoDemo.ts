/** "Hear Leo" buttons elsewhere on the page start a sample call in the Talk to Leo section. */
const EVENT = "leo:demo";

export function playLeoDemo(index: number) {
  window.dispatchEvent(new CustomEvent<number>(EVENT, { detail: index }));
}

export function onLeoDemo(play: (index: number) => void) {
  const handler = (e: Event) => play((e as CustomEvent<number>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

/** Matches the original page: honours the user's reduced-motion setting. */
export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
