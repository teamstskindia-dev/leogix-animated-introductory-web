"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { heroPinPhases, poseWaves, setHandoff, smooth } from "@/lib/heroPin";
import { getLenis } from "@/lib/smooth";
import { clamp, isTouchDevice, onScrollResize, prefersReducedMotion } from "@/lib/utils";

/** How long the hand-off plays (ms), eased in and out: the same for everyone, however they scroll. */
const HANDOFF_MS = 1700;
/** The page counts as at its top within this many px. */
const EDGE = 2;
/** A swipe this long (px) on the hero (or, back at the top, on About) plays the hand-off. */
const SWIPE_PX = 6;
/** A pause this long (ms) between wheel events starts a new gesture: until then the rest of the one that played
 *  the hand-off is swallowed (a trackpad keeps sending its momentum for a second or so), so the page stays put. */
const GAP_MS = 140;

/**
 * Hero → About hand-off. The hero is pinned from the start and never moves: the first bit of scrolling plays the
 * hand-off in place, on its own (handoff()): the waves surge up until they cover the hero, then dissolve, and About
 * materialises in the same spot (fade, blur → sharp except on touch screens, a touch of scale). Scrolling on, About's
 * words light up; About then stays pinned while the next section (Flow, pulled up by `.stack-next` in page.tsx)
 * slides over it like a card on a stack; only then does the page scroll on. Those two phases' lengths are the
 * `[data-phase]` spacers below.
 */
export default function HeroPin({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = ref.current;
    const hero = wrap?.firstElementChild as HTMLElement | null;
    const about = hero?.nextElementSibling as HTMLElement | null;
    const cv = hero?.querySelector<HTMLCanvasElement>("canvas");
    const copy = hero?.querySelector<HTMLElement>("[data-hero-copy]");
    const bar = hero?.querySelector<HTMLElement>("[data-hero-bar]");
    const veil = hero?.querySelector<HTMLElement>("[data-hero-veil]");
    if (!wrap || !hero || !about || !cv || !copy || !bar || !veil) return;

    // touch screens: About appears without the blur (a full-screen blur redone every frame is heavy on a phone's GPU)
    const blur = !isTouchDevice();
    let last = "";
    const update = () => {
      const { rise, fade, stack } = heroPinPhases(wrap);
      const key = `${rise.toFixed(4)}|${fade.toFixed(4)}|${stack.toFixed(4)}`;
      if (key === last) return;
      last = key;

      // 1 · waves surge up from the bottom until they cover the whole hero; the copy fades where it stands
      const r = smooth(rise);
      copy.style.opacity = r ? String(1 - Math.min(1, r * 1.25)) : "";

      // 2 · waves dissolve into a soft light wash…
      const out = smooth(clamp(fade / 0.6));
      poseWaves(cv, r, 1 - out);
      veil.style.opacity = String(smooth(clamp(fade / 0.7)));
      bar.style.opacity = out ? String(1 - out) : "";
      bar.style.pointerEvents = out > 0.5 ? "none" : "";

      // …and About appears in their place, like it was always there
      const a = smooth(clamp((fade - 0.35) / 0.65));
      // 3 · stack: the next section slides over the pinned About, which sinks back a little
      const st = smooth(stack);
      about.style.opacity = String(a * (1 - 0.45 * st));
      about.style.filter = blur && a < 1 ? `blur(${(1 - a) * 16}px)` : "";
      about.style.transform = a < 1 ? `scale(${0.94 + 0.06 * a})` : st ? `scale(${1 - 0.07 * st})` : "";
      about.style.pointerEvents = a > 0.5 ? "auto" : "none";
    };
    const off = onScrollResize(update);
    const offHandoff = handoff(wrap, update);
    return () => {
      off();
      offHandoff();
    };
  }, []);

  return (
    <div ref={ref} className="hero-pin">
      {children}
      <div aria-hidden>
        <div className="pin-base" />
        <div data-phase="read" />
        <div data-phase="stack" />
      </div>
    </div>
  );
}

/**
 * Plays the hand-off (lib/heroPin.ts's rise and fade) on its own, over HANDOFF_MS, rather than with the scrolling:
 * scrolling down off the hero plays it forward, and scrolling up at the top of the page (or coming back up to it)
 * plays it back. The page itself doesn't move meanwhile (nothing is scrolled from script: iOS Safari doesn't keep a
 * pinned section in place when a page scrolls that way), and no wheel, key or swipe can stop or push it until it's
 * done. `update` poses everything for the current progress. Returns the cleanup.
 */
function handoff(wrap: HTMLElement, update: () => void) {
  const reduce = prefersReducedMotion();
  const scrolled = () => -wrap.getBoundingClientRect().top; // since the top of the page
  let p = scrolled() > EDGE ? 1 : 0; // opened further down the page: already handed off
  let goal = p;
  let playing = false;
  let raf = 0;
  let lastS = scrolled();
  let tail = false; // still swallowing the wheel gesture that played it
  let lastWheel = 0;
  let touching = false;
  let held = false; // the touch that played it: kept from scrolling until it lifts
  let ty = 0;

  const set = (v: number) => {
    p = v;
    setHandoff(wrap, v);
    update();
  };
  set(p);

  const play = (to: number) => {
    goal = to;
    tail = true;
    held = touching;
    getLenis()?.scrollTo(window.scrollY, { immediate: true, force: true }); // stop a smooth wheel scroll under way
    if (reduce) return set(to);
    playing = true;
    const from = p;
    const t0 = performance.now();
    const frame = (now: number) => {
      const t = clamp((now - t0) / HANDOFF_MS); // (a frame's time can be a little before t0)
      set(from + (to - from) * smooth(t));
      if (t < 1) {
        raf = requestAnimationFrame(frame);
        return;
      }
      playing = false;
      if (goal === 0 && scrolled() > EDGE) play(1); // the page moved on meanwhile (a link)
    };
    raf = requestAnimationFrame(frame);
  };

  // input aimed at the contact dialog, or while it holds the page still, isn't ours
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
    if (now - lastWheel > GAP_MS && !playing) tail = false; // a new gesture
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
    touching = true;
    held = playing;
    ty = e.touches[0].clientY;
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length) return;
    touching = false;
    held = false;
  };
  const onTouchMove = (e: TouchEvent) => {
    const hold = () => e.cancelable && e.preventDefault();
    if (playing || held) return hold();
    if (elsewhere(e.target) || scrolled() > EDGE) return; // below the top the page scrolls as ever
    const dy = ty - e.touches[0].clientY; // > 0: towards scrolling down
    // at the top: a swipe up on the hero, or down on About, is held still from its first move (so the page never
    // starts scrolling under it) and plays the hand-off once it is SWIPE_PX long
    const want = goal === 0 ? dy > 0 : dy < 0;
    if (!want) return; // pulling the hero down, or scrolling on into About
    hold();
    if (Math.abs(dy) >= SWIPE_PX) play(1 - goal);
  };

  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("wheel", onWheel, { passive: false, capture: true });
  addEventListener("keydown", onKey, { capture: true });
  addEventListener("touchstart", onTouchStart, { passive: true });
  addEventListener("touchend", onTouchEnd, { passive: true });
  addEventListener("touchcancel", onTouchEnd, { passive: true });

  // the non-passive touchmove only while the hand-off is on screen: elsewhere every swipe would wait for the main
  // thread before the page could scroll
  let near = false;
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting === near) return;
    near = e.isIntersecting;
    if (near) addEventListener("touchmove", onTouchMove, { passive: false });
    else removeEventListener("touchmove", onTouchMove);
  });
  io.observe(wrap);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    removeEventListener("scroll", onScroll);
    removeEventListener("wheel", onWheel, { capture: true });
    removeEventListener("keydown", onKey, { capture: true });
    removeEventListener("touchstart", onTouchStart);
    removeEventListener("touchend", onTouchEnd);
    removeEventListener("touchcancel", onTouchEnd);
    removeEventListener("touchmove", onTouchMove);
  };
}
