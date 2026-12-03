"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Stage from "./Stage";
import { Icons } from "./icons";
import { TRUST } from "@/lib/content";
import { clamp, onScrollResize, prefersReducedMotion } from "@/lib/utils";

export default function Trust() {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    const st = grid?.closest<HTMLElement>(".stage");
    if (!grid || !st) return;
    const tiles = Array.from(grid.querySelectorAll<HTMLElement>(".tt"));
    const reduce = prefersReducedMotion();
    return onScrollResize(() => {
      const r = st.getBoundingClientRect();
      const p = reduce ? 1 : clamp((innerHeight * 0.85 - r.top) / (r.height * 0.7));
      tiles.forEach((t, i) => t.classList.toggle("pre", p < 0.3 + i * 0.1));
    });
  }, []);

  return (
    <Stage h={860} id="trustStage" artClassName="trust-art">
      <div className="tcard">
        <div>
          <div className="eb">TRUST</div>
          <h2 className="mt-[18px] text-[68px] leading-[1.05] font-medium tracking-[-0.03em]">
            Intelligence
            <br />
            you can <em className="grad-text font-light italic">trust.</em>
          </h2>
          <p className="sub mx-0 mt-5 max-w-[420px] text-left text-[17px]">
            Real intelligence is only useful if it&rsquo;s safe. Here&rsquo;s how Leogix protects every business in the
            ecosystem.
          </p>
          <a className="tlink" href="#trustStage">
            Read how we protect your data <span>→</span>
          </a>
        </div>

        <div ref={gridRef} className="grid grid-cols-2 gap-3.5">
          {TRUST.map((t) => {
            const Icon = Icons[t.icon];
            return (
              <div key={t.title} className="tt pre" style={{ "--c": t.c } as CSSProperties}>
                <span className="ic">
                  <Icon />
                </span>
                <b>{t.title}</b>
                <small>{t.text}</small>
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
}
