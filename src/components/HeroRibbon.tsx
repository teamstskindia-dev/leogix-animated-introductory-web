"use client";

import { useRef } from "react";
import { createRibbon, RIBBON_H, RIBBON_W } from "@/lib/ribbon";
import { createRibbonGL } from "@/lib/ribbonGL";
import { useCanvasLoop } from "@/lib/useCanvasLoop";
import { setWavePose } from "@/lib/heroPin";

/** On the GPU where there is WebGL (smooth and sharp on phones too), else the 2D canvas drawing; either way HeroPin
 *  rises and fades them through it (and once faded out they aren't redrawn). */
const createWaves = (cv: HTMLCanvasElement) => {
  const waves = createRibbonGL(cv) ?? createRibbon(cv);
  setWavePose(cv, waves.pose);
  return waves;
};

/** Five layered sine "silk" ribbons behind the hero (drawing lives in lib/ribbonGL.ts and lib/ribbon.ts). The hero
 *  is a screen tall, so they keep the share of it they had on the 900px (phones 780px) artboard: 560px (380px). */
export default function HeroRibbon() {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(ref, createWaves);

  return <canvas ref={ref} width={RIBBON_W} height={RIBBON_H} aria-hidden className="absolute bottom-0 left-0 h-[62.2%] origin-bottom will-change-transform w-[1440px] max-md:left-[-265px] max-md:h-[48.7%] max-md:w-[920px]" />;
}
