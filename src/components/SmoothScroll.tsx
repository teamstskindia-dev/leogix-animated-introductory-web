"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { scrollToTarget, setLenis } from "@/lib/smooth";
import { isTouchDevice, prefersReducedMotion } from "@/lib/utils";

/**
 * Inertial smooth scrolling (Lenis) for the whole page, plus smooth
 * in-page navigation for every `href="#..."` link. Not on touch screens: Lenis
 * leaves touch scrolling native anyway, and its non-passive touch listeners on
 * the window would make every swipe wait for the main thread before it starts.
 * There, links and Beliefs' steps glide with the browser's own smooth scrolling.
 */
export default function SmoothScroll() {
  useEffect(() => {
    let lenis: Lenis | null = null;
    let raf = 0;
    if (!prefersReducedMotion() && !isTouchDevice()) {
      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
      setLenis(lenis);
      const loop = (t: number) => {
        lenis!.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute("href")!;
      e.preventDefault();
      if (href === "#") return; // placeholder links stay put
      const target = document.getElementById(href.slice(1));
      if (target) scrollToTarget(target);
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
