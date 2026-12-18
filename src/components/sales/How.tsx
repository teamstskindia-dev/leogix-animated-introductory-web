"use client";

import { useEffect, type CSSProperties } from "react";
import { prefersReducedMotion } from "@/lib/sales/leoDemo";

/** How it works (dark bento): the cards rise, then each illustration comes alive. */
export default function How() {
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>("#bento .bc"));
    const reduce = prefersReducedMotion();
    const scheduled = new Set<HTMLElement>();
    const timers: number[] = [];
    const upd = () => {
      cards.forEach((c) => {
        if (scheduled.has(c) || c.classList.contains("on")) return;
        if (reduce || c.getBoundingClientRect().top < innerHeight * 0.85) {
          scheduled.add(c);
          c.classList.remove("pre");
          timers.push(window.setTimeout(() => c.classList.add("on"), reduce ? 0 : 350));
        }
      });
    };
    window.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    upd();

    // the Engage card's call timer
    const t = document.getElementById("howT")!;
    let n = 8;
    const tick = window.setInterval(() => {
      if (!cards[1].classList.contains("on")) return;
      n = n >= 59 ? 8 : n + 1;
      t.textContent = `00:${String(n).padStart(2, "0")}`;
    }, 1000);

    return () => {
      window.removeEventListener("scroll", upd);
      window.removeEventListener("resize", upd);
      timers.forEach((id) => window.clearTimeout(id));
      window.clearInterval(tick);
    };
  }, []);

  return (
    <section className="how" id="how">
      <div className="hd">
        <span className="eb">How it works</span>
        <h2>One RI. <span className="d">The whole</span><br /><span className="o">sales journey.</span></h2>
      </div>
      <div className="bento" id="bento">
        <article className="bc pre">
          <div className="top"><span className="no">01</span><span className="tm">Capture</span></div>
          <h3>Capture<br />every lead</h3>
          <p>Leads from your website, ads, forms and calls land in one place, organised and scored.</p>
          <div className="art"><div className="conv">
            <svg viewBox="0 0 320 200" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cg" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="22" y2="160"><stop offset="0" stopColor="#FFB547" /><stop offset="1" stopColor="#F75831" /></linearGradient></defs>
              <path d="M58 22 C58 100 160 90 160 160" /><path className="hot" d="M160 22 C161 70 159 110 160 160" /><path d="M262 22 C262 100 160 90 160 160" /></svg>
            <span className="srcd" style={{ left: "18%", top: "11%" }}><i style={{ background: "#3B82F6" }}>W</i>Website</span>
            <span className="srcd" style={{ left: "50%", top: "11%" }}><i style={{ background: "#1877F2" }}>f</i>Ads</span>
            <span className="srcd" style={{ left: "82%", top: "11%" }}><i style={{ background: "#F5A524" }}>↘</i>Walk-in</span>
            <div className="leadp"><span className="a">RS</span><span><b>Rahul Sharma</b><small>Website enquiry</small></span><span className="nw">New</span></div>
          </div></div>
        </article>
        <article className="bc loud pre">
          <div className="top"><span className="no">02</span><span className="tm">Engage</span></div>
          <h3>Engage<br />every buyer</h3>
          <p>Leo calls, chats on WhatsApp and follows up until the buyer is ready to talk business.</p>
          <div className="art"><div className="voice">
            <div className="vbars" aria-hidden="true"><i style={{ "--h": "38%", animationDelay: "-0.00s" } as CSSProperties}></i><i style={{ "--h": "62%", animationDelay: "-0.11s" } as CSSProperties}></i><i style={{ "--h": "84%", animationDelay: "-0.22s" } as CSSProperties}></i><i style={{ "--h": "55%", animationDelay: "-0.33s" } as CSSProperties}></i><i style={{ "--h": "96%", animationDelay: "-0.44s" } as CSSProperties}></i><i style={{ "--h": "70%", animationDelay: "-0.55s" } as CSSProperties}></i><i style={{ "--h": "44%", animationDelay: "-0.66s" } as CSSProperties}></i><i style={{ "--h": "88%", animationDelay: "-0.77s" } as CSSProperties}></i><i style={{ "--h": "100%", animationDelay: "-0.88s" } as CSSProperties}></i><i style={{ "--h": "66%", animationDelay: "-0.99s" } as CSSProperties}></i><i style={{ "--h": "48%", animationDelay: "-0.00s" } as CSSProperties}></i><i style={{ "--h": "80%", animationDelay: "-0.11s" } as CSSProperties}></i><i style={{ "--h": "92%", animationDelay: "-0.22s" } as CSSProperties}></i><i style={{ "--h": "58%", animationDelay: "-0.33s" } as CSSProperties}></i><i style={{ "--h": "40%", animationDelay: "-0.44s" } as CSSProperties}></i><i style={{ "--h": "74%", animationDelay: "-0.55s" } as CSSProperties}></i><i style={{ "--h": "86%", animationDelay: "-0.66s" } as CSSProperties}></i><i style={{ "--h": "52%", animationDelay: "-0.77s" } as CSSProperties}></i><i style={{ "--h": "68%", animationDelay: "-0.88s" } as CSSProperties}></i><i style={{ "--h": "90%", animationDelay: "-0.99s" } as CSSProperties}></i><i style={{ "--h": "46%", animationDelay: "-0.00s" } as CSSProperties}></i><i style={{ "--h": "60%", animationDelay: "-0.11s" } as CSSProperties}></i></div>
            <div className="vrow"><span className="who"><span className="a">RS</span><span><b>Following up</b><small>Rahul Sharma</small></span></span><span className="t" id="howT">00:08</span></div>
          </div></div>
        </article>
        <article className="bc pre">
          <div className="top"><span className="no">03</span><span className="tm">Close</span></div>
          <h3>Close<br />the deal</h3>
          <p>Leo books the meeting, briefs your team and tracks the deal all the way to the close.</p>
          <div className="art"><div className="ringw">
            <svg viewBox="0 0 150 150" aria-hidden="true"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stopColor="#FFB547" /><stop offset=".6" stopColor="#F75831" /><stop offset="1" stopColor="#E8406C" /></linearGradient></defs><circle className="bg" cx="75" cy="75" r="65" /><circle className="fg" cx="75" cy="75" r="65" /></svg>
            <span className="ck"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
            <div className="meta"><span className="chip">Meeting <b>Sat, 11 am</b></span><span className="chip">Team <b>briefed</b></span><span className="chip">Deal <b>tracked</b></span></div>
          </div></div>
        </article>
      </div>
    </section>
  );
}
