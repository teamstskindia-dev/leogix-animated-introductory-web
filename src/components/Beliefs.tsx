"use client";

import { useEffect, useRef } from "react";
import Stage from "./Stage";
import { BELIEFS } from "@/lib/content";
import { clamp, onScrollResize, prefersReducedMotion } from "@/lib/utils";

export default function Beliefs() {
  const rowsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = rowsRef.current;
    const st = wrap?.closest<HTMLElement>(".stage");
    if (!wrap || !st) return;
    const rows = Array.from(wrap.querySelectorAll<HTMLElement>(".brow"));
    const bar = wrap.querySelector<HTMLElement>(".glowbar")!;
    const reduce = prefersReducedMotion();
    return onScrollResize(() => {
      const r = st.getBoundingClientRect();
      const p = clamp((innerHeight * 0.6 - r.top - r.height * 0.3) / (r.height * 0.6), 0, 0.999);
      const i = reduce ? 0 : Math.floor(p * 4);
      rows.forEach((row, j) => row.classList.toggle("dim", !reduce && j !== i));
      bar.style.transform = `translateY(${i * 190}px)`;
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
        <div className="glowbar" />
        {BELIEFS.map((b, j) => (
          <div key={b.no} className={j === 0 ? "brow" : "brow dim"}>
            <span className="text-[84px] font-extralight tracking-[-0.04em] text-white/90">{b.no}</span>
            <h3 className="text-[36px] font-semibold tracking-[-0.02em]">{b.title}</h3>
            <p className="text-[17px] leading-[1.55] text-white/70">{b.text}</p>
          </div>
        ))}
      </div>
    </Stage>
  );
}
