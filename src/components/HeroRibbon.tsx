"use client";

import { useEffect, useRef } from "react";
import { GRADIENT } from "@/lib/palette";
import { prefersReducedMotion } from "@/lib/utils";

/* Five layered sine "silk" ribbons, drawn at 2x on a 2880×1120 canvas. */
const W = 2880;
const H = 1120;
const PERIOD = 12;
const OMEGA = (2 * Math.PI) / PERIOD;

type Layer = { base: number; amp: number; f: number; k1: number; k2: number; ph: number; a: number; blur: number };
const LAYERS: Layer[] = [
  { base: 0.4, amp: 150, f: 1.2, k1: 1, k2: 1, ph: 0, a: 0.3, blur: 28 },
  { base: 0.47, amp: 120, f: 1.7, k1: -1, k2: -1, ph: 2, a: 0.4, blur: 14 },
  { base: 0.55, amp: 100, f: 1.1, k1: 2, k2: 1, ph: 4, a: 0.55, blur: 6 },
  { base: 0.62, amp: 80, f: 2.1, k1: -1, k2: -2, ph: 1, a: 0.75, blur: 2 },
  { base: 0.7, amp: 55, f: 1.5, k1: 1, k2: 1, ph: 3, a: 0.95, blur: 0 },
];

const yAt = (L: Layer, x: number, t: number) => {
  const u = (x / W) * Math.PI * 2;
  return (
    H * L.base +
    Math.sin(u * L.f + t * OMEGA * L.k1 + L.ph) * L.amp +
    Math.sin(u * L.f * 2.3 - t * OMEGA * L.k2 + L.ph * 1.7) * L.amp * 0.35
  );
};

export default function HeroRibbon() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const reduce = prefersReducedMotion();
    let raf = 0;
    let visible = true;

    const grad = () => {
      const g = c.createLinearGradient(0, 0, W, 0);
      GRADIENT.forEach((col, i) => g.addColorStop(i / 4, col));
      return g;
    };

    const frame = (ts: number) => {
      const t = reduce ? 0 : ts / 1000;
      c.clearRect(0, 0, W, H);
      LAYERS.forEach((L, i) => {
        c.save();
        c.filter = L.blur ? `blur(${L.blur}px)` : "none";
        c.beginPath();
        c.moveTo(0, H + 40);
        for (let x = -24; x <= W + 24; x += 16) c.lineTo(x, yAt(L, x, t));
        c.lineTo(W + 24, H + 40);
        c.closePath();
        c.globalAlpha = L.a;
        c.fillStyle = grad();
        c.fill();
        // soft white sheen on top of each ribbon
        const sg = c.createLinearGradient(0, H * L.base - L.amp, 0, H);
        sg.addColorStop(0, "rgba(255,255,255,.55)");
        sg.addColorStop(0.18, "rgba(255,255,255,0)");
        sg.addColorStop(1, "rgba(255,255,255,.18)");
        c.globalAlpha = L.a * 0.9;
        c.fillStyle = sg;
        c.fill();
        // bright edge line
        c.filter = "none";
        c.globalAlpha = 0.7 - i * 0.06;
        c.strokeStyle = "rgba(255,255,255,.85)";
        c.lineWidth = 2.4;
        c.beginPath();
        for (let x = -24; x <= W + 24; x += 16) {
          const yy = yAt(L, x, t);
          if (x > -24) c.lineTo(x, yy);
          else c.moveTo(x, yy);
        }
        c.stroke();
        c.restore();
      });
      c.globalAlpha = 1;
      const fg = c.createLinearGradient(0, H * 0.78, 0, H);
      fg.addColorStop(0, "rgba(255,255,255,0)");
      fg.addColorStop(1, "rgba(255,255,255,.45)");
      c.fillStyle = fg;
      c.fillRect(0, H * 0.78, W, H * 0.22 + 40);
      if (!reduce && visible) raf = requestAnimationFrame(frame);
    };

    // pause the (heavy) blur animation while the hero is off-screen
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !reduce) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(cv);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, []);

  return <canvas ref={ref} width={W} height={H} aria-hidden className="absolute bottom-0 left-0 h-[560px] w-[1440px]" />;
}
