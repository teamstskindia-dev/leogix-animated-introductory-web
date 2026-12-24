import { getLenis } from "./smooth";
import { clamp, prefersReducedMotion } from "./utils";

/** The page counts as at its top within this many px. */
const EDGE = 2;
/** A swipe this long (px) on the hero (or, back at the top, on what took its place) plays the hand-off. */
const SWIPE_PX = 6;
/** A pause this long (ms) between wheel events starts a new gesture: until then the rest of the one that played
 *  the hand-off is swallowed (a trackpad keeps sending its momentum for a second or so), so the page stays put. */
const GAP_MS = 140;

/**
 * A pinned hero's hand-off (the homepage's HeroPin, the Sales hero), played on its own over `ms` rather than with
 * the scrolling: scrolling down off the hero plays it forward, and scrolling up at the top of the page (or coming
 * back up to it) plays it back. The page itself doesn't move meanwhile (nothing is scrolled from script: iOS Safari
 * doesn't keep a pinned section in place when a page scrolls that way), and no wheel, key or swipe can stop or push
 * it until it's done. Touch scrolling is held off by CSS (`wrap.hold`: touch-action none, set while on the hero or
 * playing), which the browser applies when a touch starts: blocking it from script misses on iOS when the first move
 * isn't cancelled, and the page then flings on, hero and all. `wrap` is the pinned block at the top of the page;
 * `onProgress` poses everything for progress p, 0 (the hero) → 1 (handed off). The wheel gesture that played it is
 * swallowed till it ends (GAP_MS), or, with `tailMs`, no longer than that after the hand-off has played, so wheeling
 * on without a pause scrolls the page again. Returns the cleanup.
 */
export function handoff(wrap: HTMLElement, onProgress: (p: number) => void, ms: number, tailMs = Infinity) {
  const reduce = prefersReducedMotion();
  const scrolled = () => -wrap.getBoundingClientRect().top; // since the top of the page
  let p = scrolled() > EDGE ? 1 : 0; // opened further down the page: already handed off
  let goal = p;
  let playing = false;
  let raf = 0;
  let lastS = scrolled();
  let tail = false; // still swallowing the wheel gesture that played it
  let lastWheel = 0;
  let doneAt = 0; // when it last finished playing
  let ty = 0;
  let fresh = false; // a touch that hasn't played it yet

  // touches on the hero don't scroll the page while it is there or playing (wrap.hold in CSS)
  const hold = () => wrap.classList.toggle("hold", goal === 0 || playing);
  const set = (v: number) => {
    p = v;
    onProgress(v);
  };
  set(p);
  hold();

  const play = (to: number) => {
    goal = to;
    tail = true;
    fresh = false;
    getLenis()?.scrollTo(window.scrollY, { immediate: true, force: true }); // stop a smooth wheel scroll under way
    if (reduce) {
      set(to);
      doneAt = performance.now();
      return hold();
    }
    playing = true;
    hold();
    const from = p;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = clamp((now - t0) / ms); // (a frame's time can be a little before t0)
      set(from + (to - from) * t);
      if (t < 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      playing = false;
      doneAt = performance.now();
      hold();
      if (goal === 0 && scrolled() > EDGE) play(1); // the page moved on meanwhile (a link)
    };
    raf = requestAnimationFrame(frame);
  };

  // input aimed at a dialog, or while one holds the page still, isn't ours
  const elsewhere = (t: EventTarget | null) =>
    document.documentElement.style.overflow === "hidden" || !!(t as Element | null)?.closest?.('[role="dialog"]');

  // scrolling by other means (a link, the scrollbar, a fling up to the top) still plays it
  const onScroll = () => {
    const s = scrolled();
    const ds = s - lastS;
    lastS = s;
    if (playing) return;
    if (goal === 0 && s > EDGE) play(1);
    else if (goal === 1 && s <= EDGE && ds < 0) play(0);
  };

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || elsewhere(e.target)) return;
    const now = performance.now();
    if (!playing && (now - lastWheel > GAP_MS || now - doneAt > tailMs)) tail = false; // a new gesture, or long enough after
    lastWheel = now;
    const down = e.deltaY > 0;
    if (!playing && !tail) {
      if (goal === 0 && down) play(1);
      else if (goal === 1 && !down && scrolled() <= EDGE) play(0);
      else return; // the page scrolls as ever
    }
    e.preventDefault();
    e.stopPropagation(); // keep Lenis from scrolling too
  };

  const onKey = (e: KeyboardEvent) => {
    const el = e.target as Element | null;
    if (elsewhere(el) || el?.closest?.("input, textarea, select, [contenteditable]")) return;
    if (e.key === " " && el?.closest?.("a, button")) return; // that presses it
    const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey);
    const up = e.key === "ArrowUp" || e.key === "PageUp" || e.key === "Home" || (e.key === " " && e.shiftKey);
    if (!down && !up) return;
    if (!playing) {
      if (goal === 0 && down) play(1);
      else if (goal === 1 && up && scrolled() <= EDGE) play(0);
      else return;
    }
    e.preventDefault();
  };

  const onTouchStart = (e: TouchEvent) => {
    ty = e.touches[0].clientY;
    fresh = true;
  };
  // at the top, a swipe up on the hero (or down on what took its place) SWIPE_PX long plays it, once per touch
  const onTouchMove = (e: TouchEvent) => {
    if (!fresh || playing || elsewhere(e.target) || scrolled() > EDGE) return;
    const dy = ty - e.touches[0].clientY; // > 0: towards scrolling down
    if (goal === 0 ? dy >= SWIPE_PX : -dy >= SWIPE_PX) play(1 - goal);
  };

  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("wheel", onWheel, { passive: false, capture: true });
  addEventListener("keydown", onKey, { capture: true });
  addEventListener("touchstart", onTouchStart, { passive: true });
  addEventListener("touchmove", onTouchMove, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    wrap.classList.remove("hold");
    removeEventListener("scroll", onScroll);
    removeEventListener("wheel", onWheel, { capture: true });
    removeEventListener("keydown", onKey, { capture: true });
    removeEventListener("touchstart", onTouchStart);
    removeEventListener("touchmove", onTouchMove);
  };
}
