"use client";

import { useRef } from "react";
import { createRibbon, RIBBON_H, RIBBON_W } from "@/lib/ribbon";
import { useCanvasLoop } from "@/lib/useCanvasLoop";
import { heroPinPhases } from "@/lib/heroPin";

/** Nothing to draw once the waves have dissolved (HeroPin's fade phase is done). */
const dissolved = (cv: HTMLCanvasElement) => {
  const wrap = cv.closest(".hero-pin");
  return !!wrap && heroPinPhases(wrap).fade >= 1;
};

/** Five layered sine "silk" ribbons behind the hero (drawing lives in lib/ribbon.ts). */
export default function HeroRibbon() {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(ref, createRibbon, dissolved);

  return <canvas ref={ref} width={RIBBON_W} height={RIBBON_H} aria-hidden className="absolute bottom-0 left-0 h-[560px] origin-bottom will-change-transform w-[1440px] max-md:left-[-265px] max-md:h-[380px] max-md:w-[920px]" />;
}
