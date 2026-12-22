"use client";

import { useRef } from "react";
import { createRibbon, CREST_TOP, RIBBON_H, RIBBON_W } from "@/lib/ribbon";
import { createRibbonGL } from "@/lib/ribbonGL";
import { useCanvasLoop } from "@/lib/useCanvasLoop";
import { setWavePose } from "@/lib/heroPin";
import { clamp } from "@/lib/utils";

/** Space (artboard px) between the hero's buttons and the highest the waves reach at rest. */
const GAP = 24;
/** The waves' height at rest, as a share of the hero's: a low band along its bottom. */
const REST = { desktop: 0.25, mobile: 0.27 };
/** The copy block's height (artboard px): set, not measured, so the waves stay put when the web font comes in and
 *  the copy reflows (globals.css's .hero-copy places it by the same 373 on desktops). */
const COPY_H = { desktop: 373, mobile: 352 };

/**
 * The waves' height at rest (artboard px): it depends only on the hero's height (and where the copy starts), so it is
 * the same from the first frame on. They are drawn over the copy and logo (so that rising they cover them), so on
 * short screens they are flatter: their highest crest stays GAP below the buttons (at least 18% of the hero).
 */
const waveHeight = (cv: HTMLCanvasElement) => {
  const art = cv.offsetParent as HTMLElement | null; // the hero's artboard: 390px wide on phones, 1440 on desktops
  const copy = art?.querySelector<HTMLElement>("[data-hero-copy]");
  if (!art || !copy) return cv.offsetHeight;
  const at = art.offsetWidth < 1000 ? "mobile" : "desktop";
  const h = art.offsetHeight;
  const band = h - (copy.offsetTop + COPY_H[at] + GAP);
  return clamp(Math.min(h * REST[at], band / (1 - CREST_TOP / RIBBON_H)), h * 0.18, h);
};

/** On the GPU where there is WebGL (smooth and sharp on phones too), else the 2D canvas drawing; either way HeroPin
 *  rises and fades them through it (and once faded out they aren't redrawn). */
const createWaves = (cv: HTMLCanvasElement) => {
  const waves = createRibbonGL(cv, waveHeight) ?? createRibbon(cv, waveHeight);
  setWavePose(cv, waves.pose);
  return waves;
};

/** Five layered sine "silk" ribbons over the hero's copy and logo (drawing lives in lib/ribbonGL.ts and
 *  lib/ribbon.ts); clicks pass through them. Their CSS height only holds until they are sized (waveHeight). */
export default function HeroRibbon() {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(ref, createWaves);

  return <canvas ref={ref} width={RIBBON_W} height={RIBBON_H} aria-hidden className="pointer-events-none absolute bottom-0 left-0 z-[6] h-[30%] origin-bottom will-change-transform w-[1440px] max-md:left-[-265px] max-md:w-[920px]" />;
}
