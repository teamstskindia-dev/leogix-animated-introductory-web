"use client";

import { useEffect, type CSSProperties } from "react";
import { asset } from "@/lib/sales/site";
import { prefersReducedMotion } from "@/lib/sales/leoDemo";
import { pinToViewportBottom } from "@/lib/sales/stickyPin";
import { META_PATH } from "@/lib/sales/brandIcons";

/** The run (.kin-run, 240vh in CSS) in steps: a short lead-in, then one step for each row. The step is the run's
 *  height over LEAD + ROWS (75vh), so only the CSS height needs changing to give each row more or less scroll. */
const LEAD = 0.2, ROWS = 3;

/** Kinetic statement, scrolled the same way as the WhatsApp section after it: the section stops when it fills the
 *  screen and stays pinned while the page scrolls through the empty run below it. How far into the run the page is
 *  decides how many rows are in, one for each step, then WhatsApp slides over it. It reads only the scroll
 *  position, so a mouse wheel, a trackpad and a touch screen all play it alike, and back up it plays in reverse. */
export default function Kinetic() {
  useEffect(() => {
    const k = document.getElementById("kin")!;
    const run = document.getElementById("kinRun")!;
    const rows = Array.from(k.querySelectorAll<HTMLElement>(".krow"));
    const unpin = pinToViewportBottom(k);

    // reduced motion: no pinned run (CSS), every row already in
    if (prefersReducedMotion()) {
      rows.forEach((r) => r.classList.add("on"));
      return unpin;
    }

    let cur = -1;
    const upd = () => {
      // how far (px) the page has scrolled since the section pinned: the run starts right below it
      const pinTop = parseFloat(k.style.getPropertyValue("--pin-top")) || 0;
      const into = pinTop + k.offsetHeight - run.getBoundingClientRect().top;
      const step = run.offsetHeight / (LEAD + ROWS);
      const st = Math.min(ROWS, Math.max(0, Math.floor(into / step + 1 - LEAD)));
      if (st === cur) return;
      cur = st;
      rows.forEach((r, i) => r.classList.toggle("on", i < st));
    };
    window.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    upd();
    return () => {
      window.removeEventListener("scroll", upd);
      window.removeEventListener("resize", upd);
      unpin();
    };
  }, []);

  return (
    <>
      <section className="kin" id="kin" aria-label="Every lead, every follow-up, every sale">
        <div className="krows" aria-hidden="true">
          {/* every lead, from Meta ads, the website and calls */}
          <div className="krow"><span className="kp t g1">Every lead</span><span className="kc ki k-meta"><svg viewBox="-1.5 -1.5 27 27" fill="currentColor"><path d={META_PATH} /></svg></span><span className="kc ki k-web"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3z" /></svg></span><span className="kc ki k-call"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg></span></div>
          {/* on time, every follow-up, on WhatsApp */}
          <div className="krow"><span className="kp g3" style={{ width: "180px", justifyContent: "center" }}><span className="kchip"><svg viewBox="0 0 24 24" fill="none" stroke="#F75831" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></span></span><span className="kp t w">every follow-up</span><span className="kc ki k-wa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" /><path transform="translate(7.46 6.75) scale(.42)" fill="currentColor" stroke="none" d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg></span></div>
          <div className="krow"><span className="kc ph" style={{ "--ring": "#D6E6FB" } as CSSProperties}><img src={asset("/media/face-2.jpg")} alt="" /></span><span className="kp t plain">every sale.</span><span className="kp g4" style={{ width: "300px" }}><span className="kc ph" style={{ "--ring": "#F6D9CF" } as CSSProperties}><img src={asset("/media/face-arnav.jpg")} alt="" /></span></span></div>
        </div>
        <p style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>Every lead, every follow-up, every sale.</p>
      </section>
      {/* the pinned run: empty space the page scrolls through while the section stays pinned and plays its rows */}
      <div className="kin-run" id="kinRun" aria-hidden="true" />
    </>
  );
}
