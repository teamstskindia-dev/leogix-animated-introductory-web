"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { heroPinPhases, smooth } from "@/lib/heroPin";
import { clamp, isTouchDevice, onScrollResize } from "@/lib/utils";

/**
 * Hero → About hand-off. The hero pins; scrolling on, its waves rise to fill it,
 * then dissolve while About materialises in the same spot (fade, blur → sharp
 * except on touch screens, a touch of scale), then About's words light up. About then stays pinned
 * while the next section (Flow, pulled up by `.stack-next` in page.tsx) slides over it
 * like a card on a stack; only then does the page scroll on. Phase lengths are the `[data-phase]` spacers below.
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
    return onScrollResize(() => {
      const { rise, fade, stack } = heroPinPhases(wrap);
      const key = `${rise.toFixed(4)}|${fade.toFixed(4)}|${stack.toFixed(4)}`;
      if (key === last) return;
      last = key;

      // 1 · waves rise from the bottom until they fill the hero; the copy drifts up and fades
      const r = smooth(rise);
      const grow = (hero.offsetHeight / cv.offsetHeight) * 1.04 - 1; // artboard units on both sides
      cv.style.transform = r ? `scaleY(${1 + r * grow})` : "";
      copy.style.transform = r ? `translateY(${-r * 70}px)` : "";
      copy.style.opacity = r ? String(1 - Math.min(1, r * 1.25)) : "";

      // 2 · waves dissolve into a soft light wash…
      const out = smooth(clamp(fade / 0.6));
      cv.style.opacity = out ? String(1 - out) : "";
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
    });
  }, []);

  return (
    <div ref={ref} className="hero-pin">
      {children}
      <div aria-hidden>
        <div className="pin-base" />
        <div data-phase="rise" />
        <div data-phase="fade" />
        <div data-phase="read" />
        <div data-phase="stack" />
      </div>
    </div>
  );
}
