"use client";

import { useEffect, type RefObject } from "react";
import { isTouchDevice, prefersReducedMotion } from "./utils";

type Renderer = { resize: () => void; draw: (t: number) => void };

/** Touch screens (phones, tablets) redraw at most this often: the waves move slowly, and the main thread keeps room
 *  for scrolling. */
const TOUCH_FPS = 30;

/** What the canvases' on-screen size depends on: the page's width (every artboard scales with it) and the pixel ratio. */
const sizeKey = () => `${document.documentElement.clientWidth}x${window.devicePixelRatio}`;

/**
 * Drive an animated canvas: sized to the screen, redrawn every frame while
 * on screen (about 30 times a second on touch screens), paused while off
 * screen, and drawn once when motion is reduced.
 */
export function useCanvasLoop(
  ref: RefObject<HTMLCanvasElement | null>,
  create: (cv: HTMLCanvasElement) => Renderer,
  /** checked on scroll: while it returns true the loop pauses (e.g. the canvas is faded out) */
  pausedWhen?: (cv: HTMLCanvasElement) => boolean,
) {
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const r = create(cv);
    const reduce = prefersReducedMotion();
    let raf = 0;
    let visible = true;
    let covered = false;
    // the shortest time between two draws (a few ms early is fine: frames don't land exactly on time)
    const gap = isTouchDevice() ? 1000 / TOUCH_FPS - 4 : 0;
    let drawn = -Infinity;

    const frame = (ts: number) => {
      if (reduce || ts - drawn >= gap) {
        drawn = ts;
        r.draw(reduce ? 0 : ts / 1000);
      }
      raf = !reduce && visible && !covered ? requestAnimationFrame(frame) : 0;
    };
    const restart = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };

    r.resize();
    restart();

    // re-fit the backing store when the on-screen size changes. Phones fire resize whenever the address bar shows
    // or hides, which changes only the height: re-fitting then would reallocate the canvases for nothing.
    let size = sizeKey();
    let pending = 0;
    const onResize = () => {
      if (sizeKey() === size) return;
      size = sizeKey();
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        r.resize(); // clears the canvas: draw again on the next frame
        drawn = -Infinity;
        if (!raf) restart();
      });
    };
    window.addEventListener("resize", onResize);

    // only animate while on screen
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !covered && !reduce) restart();
    });
    io.observe(cv);

    // pause while the caller says there's nothing to show
    const onCover = () => {
      if (!pausedWhen) return;
      const was = covered;
      covered = pausedWhen(cv);
      if (was && !covered && visible && !reduce && !raf) restart();
    };
    if (pausedWhen) {
      window.addEventListener("scroll", onCover, { passive: true });
      onCover();
    }

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      window.removeEventListener("resize", onResize);
      io.disconnect();
      window.removeEventListener("scroll", onCover);
    };
  }, [ref, create, pausedWhen]);
}
