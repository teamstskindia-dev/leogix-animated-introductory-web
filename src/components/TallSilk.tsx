"use client";

import { useEffect, useRef } from "react";
import { GRADIENT } from "@/lib/palette";
import { prefersReducedMotion } from "@/lib/utils";

/** Seven bending silk bands sweeping up the dark "1 mind" card. */
export default function TallSilk() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const W = cv.width;
    const H = cv.height;
    const reduce = prefersReducedMotion();
    let raf = 0;
    let visible = true;

    const fr = (ts: number) => {
      const t = reduce ? 0 : ts / 1000;
      c.clearRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) {
        const g = c.createLinearGradient(0, H, W, 0);
        GRADIENT.forEach((col, j) => g.addColorStop(j / 4, col));
        c.save();
        c.globalAlpha = 0.16 + i * 0.09;
        c.filter = i < 3 ? `blur(${10 - i * 3}px)` : "none";
        c.beginPath();
        const off = i * 30 - 60;
        const bend = Math.sin(t * 0.35 + i * 0.6) * 40;
        c.moveTo(W * 0.15 + off, H + 20);
        c.bezierCurveTo(W * 0.25 + off + bend, H * 0.55, W * 0.95, H * 0.6 - off * 0.6, W + 40, H * 0.08 + off * 0.4);
        c.lineTo(W + 40, H * 0.08 + off * 0.4 + 260);
        c.bezierCurveTo(W * 0.9, H * 0.78 - off * 0.6, W * 0.5 + off + bend, H * 0.7, W * 0.55 + off, H + 20);
        c.closePath();
        c.fillStyle = g;
        c.fill();
        c.filter = "none";
        c.globalAlpha = 0.5;
        c.strokeStyle = "rgba(255,255,255,.6)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(W * 0.15 + off, H + 20);
        c.bezierCurveTo(W * 0.25 + off + bend, H * 0.55, W * 0.95, H * 0.6 - off * 0.6, W + 40, H * 0.08 + off * 0.4);
        c.stroke();
        c.restore();
      }
      const v = c.createLinearGradient(0, 0, 0, H);
      v.addColorStop(0, "rgba(20,17,28,.85)");
      v.addColorStop(0.35, "rgba(20,17,28,.1)");
      v.addColorStop(1, "rgba(20,17,28,.35)");
      c.fillStyle = v;
      c.fillRect(0, 0, W, H);
      if (!reduce && visible) raf = requestAnimationFrame(fr);
    };

    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !reduce) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(fr);
      }
    });
    io.observe(cv);
    raf = requestAnimationFrame(fr);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} width={840} height={1248} aria-hidden />;
}
