"use client";

import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "./utils";

type Renderer = { resize: () => void; draw: (t: number) => void };

/**
 * Drive an animated canvas: sized to the screen, redrawn every frame while
 * on screen, paused while off screen, and drawn once when motion is reduced.
 */
export function useCanvasLoop(ref: RefObject<HTMLCanvasElement | null>, create: (cv: HTMLCanvasElement) => Renderer) {
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const r = create(cv);
    const reduce = prefersReducedMotion();
    let raf = 0;
    let visible = true;

    const frame = (ts: number) => {
      r.draw(reduce ? 0 : ts / 1000);
      raf = !reduce && visible ? requestAnimationFrame(frame) : 0;
    };
    const restart = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };

    r.resize();
    restart();

    // re-fit the backing store when the on-screen size changes
    let pending = 0;
    const onResize = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        r.resize();
        if (!raf) restart();
      });
    };
    window.addEventListener("resize", onResize);

    // only animate while on screen
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !reduce) restart();
    });
    io.observe(cv);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      window.removeEventListener("resize", onResize);
      io.disconnect();
    };
  }, [ref, create]);
}
