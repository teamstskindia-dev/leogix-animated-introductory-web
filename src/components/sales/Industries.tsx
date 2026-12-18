"use client";

import { useEffect } from "react";
import { INDUSTRIES } from "@/lib/sales/content";

/** One Leo, every industry: chips that switch the sample chat (auto-cycles every 5s until clicked). */
export default function Industries() {
  useEffect(() => {
    const $ = (id: string) => document.getElementById(id)!;
    const sec = $("industries");
    const chat = $("ichat");
    const btns = Array.from(sec.querySelectorAll<HTMLButtonElement>(".ich"));
    let cur = -1;
    let auto = true;
    let loopTimer = 0;
    let vis = false;
    let swap = 0;
    let raf1 = 0;
    let raf2 = 0;

    const set = (i: number) => {
      cur = i;
      btns.forEach((b, j) => {
        b.setAttribute("aria-pressed", String(j === i));
        const pg = b.querySelector<HTMLElement>(".pg")!;
        pg.style.animation = "none";
        void pg.offsetWidth; // restart the progress bar
        pg.style.animation = "";
      });
      chat.classList.remove("on");
      window.clearTimeout(swap);
      swap = window.setTimeout(() => {
        const [industry, initials, name, source, question, reply, outcome, when] = INDUSTRIES[i];
        $("iT").textContent = industry;
        $("iA").textContent = initials;
        $("iN").textContent = name;
        $("iS").textContent = source;
        $("iW").textContent = name.split(" ")[0].toUpperCase();
        $("iQ").textContent = question;
        $("iR").textContent = reply;
        $("iO").textContent = outcome;
        $("iD").textContent = when;
        raf1 = requestAnimationFrame(() => {
          raf2 = requestAnimationFrame(() => chat.classList.add("on"));
        });
      }, 180);
    };
    const loop = () => {
      window.clearInterval(loopTimer);
      if (auto && vis) loopTimer = window.setInterval(() => set((cur + 1) % INDUSTRIES.length), 5000);
    };
    const onClicks = btns.map((b, i) => {
      const h = () => {
        auto = false;
        sec.classList.add("stop");
        window.clearInterval(loopTimer);
        set(i);
      };
      b.addEventListener("click", h);
      return h;
    });
    set(0);
    const io = new IntersectionObserver(
      (entries) => {
        vis = entries[0].isIntersecting;
        loop();
      },
      { threshold: 0.3 },
    );
    io.observe(sec);

    return () => {
      io.disconnect();
      window.clearInterval(loopTimer);
      window.clearTimeout(swap);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      btns.forEach((b, i) => b.removeEventListener("click", onClicks[i]));
    };
  }, []);

  return (
    <section className="ind" id="industries" aria-label="For every industry">
      <div className="hd"><span className="eb">For every industry</span><h2>One Leo.<br /><span>Every industry.</span></h2><p className="ip">If your team sells over calls and WhatsApp, Leo can run it. Pick an industry to see Leo at work.</p></div>
      <div className="iw">
        <div className="ichips" role="group" aria-label="Industries"><button type="button" className="ich" data-i="0" aria-pressed="true"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M5 21V8l7-5 7 5v13M10 21v-5h4v5" /></svg></span>Real estate<span className="pg"></span></button><button type="button" className="ich" data-i="1" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c3 2 9 2 12 0v-5" /></svg></span>Education<span className="pg"></span></button><button type="button" className="ich" data-i="2" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /><path d="m9 12 2 2 4-4" /></svg></span>Insurance<span className="pg"></span></button><button type="button" className="ich" data-i="3" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 16l1.5-5A2 2 0 0 1 8.4 9.5h7.2a2 2 0 0 1 1.9 1.5L19 16" /><path d="M3 16h18v3H3z" /><circle cx="7.5" cy="19" r="1.5" /><circle cx="16.5" cy="19" r="1.5" /></svg></span>Automotive<span className="pg"></span></button><button type="button" className="ich" data-i="4" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-4.5-9-9.5C1.6 7.4 4.3 4 7.6 4c1.9 0 3.4 1 4.4 2.4C13 5 14.5 4 16.4 4c3.3 0 6 3.4 4.6 7.5-2 5-9 9.5-9 9.5z" /></svg></span>Healthcare<span className="pg"></span></button><button type="button" className="ich" data-i="5" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h18M5 10V20M19 10V20M9 10v10M15 10v10M3 20h18M12 3l9 5H3z" /></svg></span>Finance<span className="pg"></span></button><button type="button" className="ich" data-i="6" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 16l20-8-6 12-3-5z" /><path d="M13 15l-3 5" /></svg></span>Travel<span className="pg"></span></button><button type="button" className="ich" data-i="7" aria-pressed="false"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></svg></span>Software<span className="pg"></span></button></div>
        <div className="ichat" id="ichat" aria-live="polite">
          <div className="ichd"><span className="a" id="iA">RS</span><span><b id="iN">Rahul Sharma</b><small id="iS">Website enquiry</small></span><span className="tg" id="iT">Real estate</span></div>
          <div className="imsgs"><div className="ib them"><small id="iW">RAHUL</small><span id="iQ"></span></div><div className="ib leo"><small>LEO</small><span id="iR"></span></div></div>
          <div className="iout"><span className="ic"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span><span><b id="iO"></b><small id="iD"></small></span></div>
        </div>
      </div>
    </section>
  );
}
