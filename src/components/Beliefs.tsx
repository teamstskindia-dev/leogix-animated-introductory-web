"use client";

import { useEffect, useRef } from "react";
import Stage from "./Stage";
import { BELIEFS } from "@/lib/content";
import { onScrollResize, prefersReducedMotion } from "@/lib/utils";

/** Fraction of the screen height a point's top line must pass before it appears. */
const REVEAL = 0.72;

export default function Beliefs() {
  const rowsRef = useRef<HTMLDivElement>(null);

  // points come in one by one as you scroll: a row appears once its top line passes
  // REVEAL of the screen height; the newest one is lit by the glow bar, earlier ones dim
  useEffect(() => {
    const wrap = rowsRef.current;
    if (!wrap) return;
    const rows = Array.from(wrap.querySelectorAll<HTMLElement>(".brow"));
    const bar = wrap.querySelector<HTMLElement>(".glowbar")!;
    if (prefersReducedMotion()) {
      rows.forEach((row) => row.classList.remove("pre", "dim"));
      bar.style.transform = "translateY(0)";
      bar.classList.remove("off");
      return;
    }
    return onScrollResize(() => {
      const line = innerHeight * REVEAL;
      let active = -1;
      rows.forEach((row, j) => {
        const shown = row.getBoundingClientRect().top < line;
        row.classList.toggle("pre", !shown);
        if (shown) active = j;
      });
      rows.forEach((row, j) => row.classList.toggle("dim", j < active));
      bar.classList.toggle("off", active < 0);
      if (active >= 0) bar.style.transform = `translateY(${active * 190}px)`;
    });
  }, []);

  return (
    <Stage h={1120} id="beliefStage" className="my-10 rounded-[32px]" artClassName="believe-art">
      <div className="flex items-end justify-between gap-10">
        <div>
          <div className="eb">WHAT WE BELIEVE</div>
          <h2 className="mt-[18px] text-[60px] leading-[1.05] font-medium tracking-[-0.03em]">
            What makes
            <br />
            intelligence <em className="grad-text font-light italic">real.</em>
          </h2>
        </div>
        <p className="max-w-[380px] text-[17px] leading-[1.55] text-white/60">
          Artificial intelligence answers. Real intelligence understands. These four ideas shape every Leogix product.
        </p>
      </div>

      <div ref={rowsRef} className="relative mt-20">
        <div className="glowbar off" />
        {BELIEFS.map((b) => (
          <div key={b.no} className="brow pre">
            <span className="text-[84px] font-extralight tracking-[-0.04em] text-white/90">{b.no}</span>
            <h3 className="text-[36px] font-semibold tracking-[-0.02em]">{b.title}</h3>
            <p className="text-[17px] leading-[1.55] text-white/70">{b.text}</p>
          </div>
        ))}
      </div>
    </Stage>
  );
}
