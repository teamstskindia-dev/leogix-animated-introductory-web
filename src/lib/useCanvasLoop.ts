"use client";

import { useEffect, type RefObject } from "react";
import { isTouchDevice, prefersReducedMotion } from "./utils";

type Renderer = {
  resize: () => void;
  draw: (t: number) => void;
  /** cheap to draw (on the GPU, lib/ribbonGL.ts): touch screens don't cap its frame rate or pause it while scrolling */
  light?: boolean;
};

/** Touch screens (phones, tablets) redraw at most this often: the waves move slowly, and the main thread keeps room
 *  for scrolling. */
const TOUCH_FPS = 30;
/** Touch screens don't redraw at all while the page scrolls, until it has been still this long (ms): the canvas
 *  holds its last frame, and the phone's main thread and GPU are all the scroll's. */
const SCROLL_REST_MS = 150;

/** What the canvases' on-screen size depends on: the page's width (every artboard scales with it), the pixel ratio,
 *  and on desktops the window's height (the hero is a screen tall). Not on phones: their address bar showing or
 *  hiding changes it all the time, and the hero's canvas just scales a touch then (its waves are a share of it). */
const sizeKey = () =>
  `${document.documentElement.clientWidth}x${window.devicePixelRatio}x${isTouchDevice() ? "" : innerHeight}`;

/**
 * Drive an animated canvas: sized to the screen, redrawn every frame while
 * on screen (about 30 times a second on touch screens), paused while off
 * screen, and drawn once when motion is reduced.
 */
export function useCanvasLoop(
  ref: RefObject<HTMLCanvasElement | null>,
  create: (cv: HTMLCanvasElement) => Renderer,
) {
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const r = create(cv);
    const reduce = prefersReducedMotion();
    let raf = 0;
    let visible = true;
    // the shortest time between two draws (a few ms early is fine: frames don't land exactly on time)
    const throttle = isTouchDevice() && !r.light;
    const gap = throttle ? 1000 / TOUCH_FPS - 4 : 0;
    let drawn = -Infinity;
    // touch screens: when the page last scrolled (no redraws until it has rested, SCROLL_REST_MS)
    let scrolledAt = -Infinity;
    const onScroll = () => (scrolledAt = performance.now());
    if (throttle) window.addEventListener("scroll", onScroll, { passive: true });

    const frame = (ts: number) => {
      // a blank canvas (first frame, or just resized) is always drawn
      if (reduce || drawn === -Infinity || (ts - drawn >= gap && ts - scrolledAt >= SCROLL_REST_MS)) {
        drawn = ts;
        r.draw(reduce ? 0 : ts / 1000);
      }
      raf = !reduce && visible ? requestAnimationFrame(frame) : 0;
    };
    const restart = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    };

    r.resize();
    restart();

    // re-fit the backing store when the on-screen size changes (sizeKey)
    let size = sizeKey();
    let pending = 0;
    const refit = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        r.resize(); // clears the canvas: draw again on the next frame
        drawn = -Infinity;
        if (!raf) restart();
      });
    };
    const onResize = () => {
      if (sizeKey() === size) return;
      size = sizeKey();
      refit();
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
      window.removeEventListener("scroll", onScroll);
    };
  }, [ref, create]);
}
