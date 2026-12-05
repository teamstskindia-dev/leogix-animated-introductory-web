"use client";

import { useEffect, useRef } from "react";
import Stage from "./Stage";
import { BELIEFS } from "@/lib/content";
import { onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { getLenis } from "@/lib/smooth";

/* Step-by-step scrolling for this section only: one scroll gesture = one point. */
const ANCHOR = 0.6; // the active point rests at 60% of the screen height
const GATE = 0.3; // a gesture this close (× screen height) to the first/last point locks in
const STEP_MS = 850; // length of the glide to the next point
const QUIET_MS = 220; // a gesture ends after this long without wheel events

export default function Beliefs() {
  const rowsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = rowsRef.current;
    if (!wrap) return;
    const rows = Array.from(wrap.querySelectorAll<HTMLElement>(".brow"));
    const bar = wrap.querySelector<HTMLElement>(".glowbar")!;
    const N = rows.length;

    // reveal points 0..active; the newest is lit by the glow bar, earlier ones dim
    const show = (active: number) => {
      rows.forEach((row, j) => {
        row.classList.toggle("pre", j > active);
        row.classList.toggle("dim", j < active);
      });
      bar.classList.toggle("off", active < 0);
      if (active >= 0) bar.style.transform = `translateY(${active * 190}px)`;
    };

    if (prefersReducedMotion()) {
      rows.forEach((row) => row.classList.remove("pre", "dim"));
      bar.classList.remove("off");
      return;
    }

    /** Page scroll position that rests point i at ANCHOR of the screen. */
    const pos = (i: number) => {
      const r = rows[i].getBoundingClientRect();
      return r.top + window.scrollY + r.height / 2 - innerHeight * ANCHOR;
    };
    const target = () => getLenis()?.targetScroll ?? window.scrollY;

    let engaged = false; // scroll is locked to the steps
    let idx = -1;
    let gliding = false;
    let busyUntil = 0;
    let quietUntil = 0;

    const go = (i: number) => {
      idx = i;
      engaged = true;
      gliding = true;
      busyUntil = performance.now() + STEP_MS;
      show(i);
      const y = pos(i);
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(y, {
          duration: STEP_MS / 1000,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          lock: true,
          force: true,
          onComplete: () => (gliding = false),
        });
      } else {
        window.scrollTo({ top: y, behavior: "smooth" });
        setTimeout(() => (gliding = false), STEP_MS);
      }
    };

    /** Handle one scroll input (dy > 0 = down). Returns true if this section consumed it. */
    const gesture = (dy: number) => {
      const now = performance.now();
      if (engaged) {
        // swallow the rest of the gesture that caused the last step, however big it was
        if (now < busyUntil || now < quietUntil) {
          quietUntil = now + QUIET_MS;
          return true;
        }
        quietUntil = now + QUIET_MS;
        if (dy > 0 && idx < N - 1) return go(idx + 1), true;
        if (dy < 0 && idx > 0) return go(idx - 1), true;
        engaged = false; // past the last / before the first point: let the page scroll on
        return false;
      }
      // not locked yet: lock in when a gesture would reach (or jump past) the first/last point
      const y = target();
      const gate = innerHeight * GATE;
      const first = pos(0);
      const last = pos(N - 1);
      if (dy > 0 && y < first + 2 && y + dy >= first - gate) {
        quietUntil = now + QUIET_MS;
        return go(0), true;
      }
      if (dy < 0 && y > last - 2 && y + dy <= last + gate) {
        quietUntil = now + QUIET_MS;
        return go(N - 1), true;
      }
      return false;
    };

    // ignore input meant for the contact dialog, or while it holds the page still
    const blocked = (t: EventTarget | null) =>
      document.documentElement.style.overflow === "hidden" || !!(t as Element | null)?.closest?.('[role="dialog"]');

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || blocked(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (gesture(dy)) {
        e.preventDefault();
        e.stopPropagation(); // keep Lenis from also scrolling
      }
    };

    const KEYS: Record<string, number> = { ArrowDown: 100, ArrowUp: -100, PageDown: 1, PageUp: -1, " ": 1 };
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (!(e.key in KEYS) || blocked(el) || el?.closest?.("input, textarea, select, [contenteditable]")) return;
      let dy = KEYS[e.key];
      if (Math.abs(dy) === 1) dy *= innerHeight * 0.9 * (e.key === " " && e.shiftKey ? -1 : 1);
      if (gesture(dy)) e.preventDefault();
    };

    // touch: one swipe = one step
    let ty = 0;
    let swipe: "none" | "step" | "pass" = "none";
    const onTouchStart = (e: TouchEvent) => {
      ty = e.touches[0].clientY;
      swipe = "none";
    };
    const onTouchMove = (e: TouchEvent) => {
      if (blocked(e.target)) return;
      if (swipe === "none") {
        const dy = ty - e.touches[0].clientY;
        if (Math.abs(dy) < 24) return engaged && e.cancelable && e.preventDefault();
        quietUntil = 0; // a new swipe is always a new gesture
        swipe = gesture(dy) ? "step" : "pass";
      }
      if (swipe === "step" && e.cancelable) e.preventDefault();
    };

    // free scrolling (scrollbar, nav links, outside the steps): derive the state from position
    const onScroll = () => {
      if (engaged) {
        if (gliding || Math.abs(window.scrollY - pos(idx)) < innerHeight * 0.6) return;
        engaged = false; // moved away (e.g. a nav link) — release the lock
      }
      const y = window.scrollY;
      const gate = innerHeight * GATE;
      let active = -1;
      for (let i = 0; i < N; i++) if (y >= pos(i) - gate) active = i;
      show(active);
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    const off = onScrollResize(onScroll);
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      off();
    };
  }, []);

  return (
    <Stage h={1120} id="beliefStage" className="my-10 rounded-[32px]" artClassName="believe-art">
      <div className="flex items-end justify-between gap-10">
        <div>
          <div className="eb">WHAT WE BELIEVE</div>
          <h2 className="mt-[18px] text-[60px] leading-[1.05] font-medium tracking-[-0.03em]">
            What makes
            <br />
            intelligence <em className="grad-text font-light italic">real.</em>
          </h2>
        </div>
        <p className="max-w-[380px] text-[17px] leading-[1.55] text-white/60">
          Artificial intelligence answers. Real intelligence understands. These four ideas shape every Leogix product.
        </p>
      </div>

      <div ref={rowsRef} className="relative mt-20">
        <div className="glowbar off" />
        {BELIEFS.map((b) => (
          <div key={b.no} className="brow pre">
            <span className="text-[84px] font-extralight tracking-[-0.04em] text-white/90">{b.no}</span>
            <h3 className="text-[36px] font-semibold tracking-[-0.02em]">{b.title}</h3>
            <p className="text-[17px] leading-[1.55] text-white/70">{b.text}</p>
          </div>
        ))}
      </div>
    </Stage>
  );
}
