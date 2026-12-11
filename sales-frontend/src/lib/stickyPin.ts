/**
 * Sticky stack helper: keeps `--pin-top` on `el` at the offset where its bottom meets the viewport bottom
 * (0 when it is shorter than the screen), so a `position: sticky; top: var(--pin-top)` section pins only once
 * it has been read to the end and the next section can slide over it. Returns a cleanup.
 */
export function pinToViewportBottom(el: HTMLElement) {
  const set = () => el.style.setProperty("--pin-top", `${Math.min(0, innerHeight - el.offsetHeight)}px`);
  set();
  const ro = new ResizeObserver(set);
  ro.observe(el);
  window.addEventListener("resize", set);
  return () => {
    ro.disconnect();
    window.removeEventListener("resize", set);
  };
}
