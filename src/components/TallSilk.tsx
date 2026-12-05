"use client";

import { useRef } from "react";
import { createSilk, SILK_H, SILK_W } from "@/lib/silk";
import { useCanvasLoop } from "@/lib/useCanvasLoop";

/** Seven bending silk bands sweeping up the dark "1 mind" card (drawing lives in lib/silk.ts). */
export default function TallSilk() {
  const ref = useRef<HTMLCanvasElement>(null);
  useCanvasLoop(ref, createSilk);
  return <canvas ref={ref} width={SILK_W} height={SILK_H} aria-hidden />;
}
