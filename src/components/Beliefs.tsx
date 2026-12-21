"use client";

import { useEffect, useRef } from "react";
import Stage from "./Stage";
import { BELIEFS } from "@/lib/content";
import { onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { getLenis } from "@/lib/smooth";

/* Step-by-step scrolling for this section only: one scroll gesture = one point. */
const ANCHOR = 0.6; // the active point rests at 60% of the screen height
const GATE = 0.3; // a gesture this close (× screen height) to the first/last point locks in
const STEP_MS = 800; // length of the glide to the next point
const GAP_MS = 140; // a pause this long between wheel events starts a new gesture
const HOLD_MS = 300; // still pushing hard this long after a glide → take the next step anyway
const PUSH_MS = 300; // a swipe speeding up counts once: no second "new push" within this window

export default function Beliefs() {
  const rowsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = rowsRef.current;
    if (!wrap) return;
    const rows = Array.from(wrap.querySelectorAll<HTMLElement>(".brow"));
    const bar = wrap.querySelector<HTMLElement>(".glowbar")!;
    const N = rows.length;
    const stage = wrap.closest<HTMLElement>(".stage")!;
    // page.tsx pins this section (sticky inside `.stack-pin`) while Trust slides over it
    const pinWrap = stage.parentElement?.classList.contains("stack-pin") ? stage.parentElement : null;

    /** Row i's centre, measured from the stage's top (the same whether or not the stage is pinned). */
    const rowCentre = (i: number) => {
      const r = rows[i].getBoundingClientRect();
      return r.top - stage.getBoundingClientRect().top + r.height / 2;
    };
    /** Where the stage's top would sit in the page if it never pinned. */
    const stageTop = () =>
      pinWrap
        ? pinWrap.getBoundingClientRect().top + window.scrollY + parseFloat(getComputedStyle(stage).marginTop)
        : stage.getBoundingClientRect().top + window.scrollY;

    // Pin no earlier than the moment the last point comes to rest at ANCHOR, so every step lands before the
    // pin and the step positions below stay true. Otherwise pin when the stage's bottom meets the screen's.
    const pinTop = () => {
      if (!pinWrap) return;
      stage.style.top = `${Math.min(innerHeight - stage.offsetHeight, innerHeight * ANCHOR - rowCentre(N - 1))}px`;
    };
    pinTop();
    addEventListener("resize", pinTop);
    document.fonts?.ready.then(pinTop);

    // reveal points 0..active; the newest is lit by the glow bar, earlier ones dim
    const show = (active: number) => {
      rows.forEach((row, j) => {
        row.classList.toggle("pre", j > active);
        row.classList.toggle("dim", j < active);
      });
      bar.classList.toggle("off", active < 0);
      if (active >= 0) {
        // follow the row's real box: rows are 190px on desktop but vary on phones
        const row = rows[active];
        bar.style.transform = `translateY(${row.offsetTop}px)`;
        bar.style.height = `${row.offsetHeight}px`;
      }
    };

    if (prefersReducedMotion()) {
      rows.forEach((row) => row.classList.remove("pre", "dim"));
      bar.classList.remove("off");
      return () => removeEventListener("resize", pinTop);
    }

    /** Page scroll position that rests point i at ANCHOR of the screen (pinning starts only after the last). */
    const pos = (i: number) => stageTop() + rowCentre(i) - innerHeight * ANCHOR;
    const target = () => getLenis()?.targetScroll ?? window.scrollY;

    let engaged = false; // scroll is locked to the steps
    let idx = -1;
    let gliding = false;
    let queued = 0; // a step asked for during a glide (+1 / -1), run when it lands
    let lastStepAt = 0;

    /** Move one point in direction `dir`; false when there is no point that way (lock released). */
    const step = (dir: number) => {
      if (dir > 0 && idx < N - 1) return go(idx + 1), true;
      if (dir < 0 && idx > 0) return go(idx - 1), true;
      engaged = false; // past 04 / before 01: hand scrolling back to the page
      return false;
    };

    const land = () => {
      gliding = false;
      const d = queued;
      queued = 0;
      if (d && engaged) step(d);
    };

    const go = (i: number) => {
      idx = i;
      engaged = true;
      gliding = true;
      lastStepAt = performance.now();
      show(i);
      const y = pos(i);
      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(y, {
          duration: STEP_MS / 1000,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          lock: true,
          force: true,
          onComplete: land,
        });
      } else {
        window.scrollTo({ top: y, behavior: "smooth" });
        setTimeout(land, STEP_MS);
      }
    };

    // --- telling a new scroll gesture apart from the tail of the previous one ---
    let lastT = 0;
    let lastSign = 0;
    let lastFreshAt = 0;
    let recent: number[] = [];
    const isFresh = (dy: number, now: number) => {
      const a = Math.abs(dy);
      const sign = Math.sign(dy);
      const peak = recent.length ? Math.max(...recent) : 0;
      const fresh =
        now - lastT > GAP_MS || // paused, then scrolled again
        sign !== lastSign || // changed direction
        // a new push on top of fading momentum (not the same swipe still speeding up)
        (now - lastFreshAt > PUSH_MS && a >= 12 && a > peak * 1.5) ||
        (now - lastStepAt > STEP_MS + HOLD_MS && a >= 25); // still pushing hard: keep moving
      lastT = now;
      lastSign = sign;
      if (fresh) lastFreshAt = now;
      recent = [...recent.slice(-2), a];
      return fresh;
    };

    /** Handle one scroll input (dy > 0 = down). Returns true if this section consumed it. */
    const gesture = (dy: number, fresh: boolean) => {
      if (engaged) {
        if (!fresh) return true; // rest of a gesture that already moved a point: swallow it
        if (gliding) {
          queued = Math.sign(dy); // don't drop it: take that step as soon as this glide lands
          return true;
        }
        return step(Math.sign(dy));
      }
      // not locked yet: lock in when a gesture would reach (or jump past) the first/last point
      const y = target();
      const gate = innerHeight * GATE;
      const first = pos(0);
      const last = pos(N - 1);
      if (dy > 0 && y < first + 2 && y + dy >= first - gate) return go(0), true;
      if (dy < 0 && y > last - 2 && y + dy <= last + gate) return go(N - 1), true;
      return false;
    };

    // ignore input meant for the contact dialog, or while it holds the page still
    const blocked = (t: EventTarget | null) =>
      document.documentElement.style.overflow === "hidden" || !!(t as Element | null)?.closest?.('[role="dialog"]');

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || blocked(e.target) || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (gesture(dy, isFresh(dy, performance.now()))) {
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
      const fresh = !e.repeat || performance.now() - lastStepAt > STEP_MS;
      if (gesture(dy, fresh)) e.preventDefault();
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
        swipe = gesture(dy, true) ? "step" : "pass"; // every swipe is a new gesture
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

    // The touch listeners and the scroll work only while the section is within a screen of the viewport: a
    // non-passive touchmove makes every swipe wait for the main thread before the page can scroll, so it must not
    // sit on the window for the rest of the page. (A swipe can lock in only this close: see gesture().)
    let near = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting === near) return;
        near = e.isIntersecting;
        if (near) {
          window.addEventListener("touchstart", onTouchStart, { passive: true });
          window.addEventListener("touchmove", onTouchMove, { passive: false });
          onScroll();
        } else {
          window.removeEventListener("touchstart", onTouchStart);
          window.removeEventListener("touchmove", onTouchMove);
          engaged = false; // left by other means (a nav link): nothing to lock any more
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(stage);
    const off = onScrollResize(() => {
      if (near) onScroll();
    });
    return () => {
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      removeEventListener("resize", pinTop);
      io.disconnect();
      off();
    };
  }, []);

  return (
    <Stage
      h={1120}
      mh={902}
      id="beliefStage"
      className="my-10 rounded-[32px] max-md:my-[calc(24px*var(--km))] max-md:rounded-[calc(28px*var(--km))]"
      artClassName="believe-art"
    >
      <div className="flex items-end justify-between gap-10 max-md:flex-col max-md:items-start max-md:gap-[17px]">
        <div>
          <div className="eb">WHAT WE BELIEVE</div>
          <h2 className="mt-[18px] text-[60px] leading-[1.05] font-medium tracking-[-0.03em] max-md:mt-[18px] max-md:text-[40px] max-md:leading-[42px]">
            What makes
            <br />
            intelligence <em className="grad-text font-light italic max-md:bg-[linear-gradient(90deg,#b54fc7,#9457e9)]">real<span className="max-md:[-webkit-text-fill-color:#fff]">.</span></em>
          </h2>
        </div>
        <p className="max-w-[380px] text-[17px] leading-[1.55] text-white/60 max-md:max-w-none max-md:text-[15px] max-md:leading-[23px]">
          Artificial intelligence answers. Real intelligence understands. These four ideas shape every Leogix product.
        </p>
      </div>

      <div ref={rowsRef} className="relative mt-20 max-md:mt-[35px]">
        <div className="glowbar off" />
        {BELIEFS.map((b) => (
          <div key={b.no} className="brow pre">
            <span className="text-[84px] font-extralight tracking-[-0.04em] text-white/90 max-md:text-[40px] max-md:leading-none">{b.no}</span>
            <h3 className="text-[36px] font-semibold tracking-[-0.02em] max-md:text-[22px] max-md:leading-[26px]">{b.title}</h3>
            <p className="text-[17px] leading-[1.55] text-white/70 max-md:mt-[9px] max-md:text-[15px] max-md:leading-[23px]">{b.text}</p>
          </div>
        ))}
      </div>
    </Stage>
  );
}
