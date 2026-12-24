"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { handoff } from "@/lib/handoff";
import { heroPinPhases, poseWaves, setHandoff, smooth } from "@/lib/heroPin";
import { clamp, isTouchDevice, onScrollResize } from "@/lib/utils";

/** How long the hand-off plays (ms), the same for everyone, however they scroll: steady in time, each part of it
 *  (every wave, the fade, About) eased in and out on its own. */
const HANDOFF_MS = 2600;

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

      // 1 · waves (above the copy and logo) surge up from the bottom one by one, back to front, until they cover the
      // whole hero (lib/ribbon.ts's layerRise); the copy and logo stay put under them, and go only as the last, front
      // one comes over them, so nothing shows through as the waves dissolve
      const under = 1 - smooth(clamp((rise - 0.6) / 0.35));
      copy.style.opacity = under < 1 ? String(under) : "";
      bar.style.opacity = under < 1 ? String(under) : "";
      bar.style.pointerEvents = under < 0.5 ? "none" : "";

      // 2 · the hero fades out: a soft light wash comes over the waves…
      const out = smooth(clamp(fade / 0.6));
      poseWaves(cv, rise, 1 - out);
      veil.style.opacity = String(smooth(clamp(fade / 0.7)));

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
    // the hand-off plays on its own when the page is scrolled off the hero (lib/handoff.ts)
    const offHandoff = handoff(
      wrap,
      (p) => {
        setHandoff(wrap, p);
        update();
      },
      HANDOFF_MS,
    );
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
