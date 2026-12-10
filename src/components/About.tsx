"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import Stage from "./Stage";
import { Icons } from "./icons";
import { LOGO, STATEMENT } from "@/lib/content";
import { clamp, onScrollResize, prefersReducedMotion } from "@/lib/utils";
import { heroPinPhases } from "@/lib/heroPin";

/** Inline words inside <b>/.hl keep normal spaces (they're not flex items). */
const inlineWords = (words: string[]) =>
  words.map((w, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="wd">{w}</span>
    </Fragment>
  ));

export default function About() {
  const stmtRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stmt = stmtRef.current;
    const stage = stmt?.closest(".stage");
    if (!stmt || !stage) return;
    // words and icon tiles, in reading order
    const toks = Array.from(stmt.querySelectorAll<HTMLElement>(".wd, .ic"));
    const reduce = prefersReducedMotion();
    const pin = stage.closest(".hero-pin"); // pinned under the hero: driven by its read phase
    return onScrollResize(() => {
      const r = stage.getBoundingClientRect();
      const p = reduce ? 1 : pin ? heroPinPhases(pin).read : clamp((innerHeight * 0.8 - r.top) / (r.height * 0.75));
      const k = Math.round(p * toks.length);
      toks.forEach((t, i) => {
        if (t.classList.contains("ic")) t.classList.toggle("pre", i >= k);
        else t.classList.toggle("on", i < k);
      });
    });
  }, []);

  return (
    <Stage h={640} mh={598} artClassName="about-art">
        <div className="eb">ABOUT LEOGIX</div>
        <div ref={stmtRef} className="flex flex-col items-center gap-1.5 max-md:gap-[1.5px]">
          {STATEMENT.map((line, li) => (
            <div key={li} className="ln">
              {line.map((group, gi) => (
                <div key={gi} className="lg">
                  {group.map((tok, ti) => {
                    switch (tok.t) {
                      case "w":
                        return (
                          <span key={ti} className="wd">
                            {tok.s}
                          </span>
                        );
                      case "ic": {
                        const Icon = Icons[tok.icon];
                        return (
                          <span key={ti} className="ic pre" style={{ "--c": tok.c } as CSSProperties}>
                            <Icon />
                          </span>
                        );
                      }
                      case "b":
                        return <b key={ti}>{inlineWords(tok.words)}</b>;
                      case "hl":
                        return (
                          <span key={ti} className="hl">
                            {inlineWords(tok.words)}
                          </span>
                        );
                    }
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="dv">
          <i />
          <span>
            <img src={LOGO.mark} alt="" />
          </span>
          <i />
        </div>
    </Stage>
  );
}
