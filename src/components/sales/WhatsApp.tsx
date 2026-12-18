"use client";

import { useEffect, type CSSProperties } from "react";
import { asset } from "@/lib/sales/site";

/** Leo on WhatsApp: a pinned phone whose chat plays step by step as you scroll. */
export default function WhatsApp() {
  useEffect(() => {
    const o = document.getElementById("whatsapp")!;
    const imgs = Array.from(o.querySelectorAll(".screen img"));
    const steps = Array.from(o.querySelectorAll(".wsteps li"));
    const floats = Array.from(o.querySelectorAll<HTMLElement>(".wfc"));
    let cur = -1;
    const upd = () => {
      const r = o.getBoundingClientRect();
      const run = o.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / run));
      const st = Math.min(5, Math.floor(p * 6.4));
      if (st === cur) return;
      cur = st;
      imgs.forEach((im, i) => im.classList.toggle("on", i === st));
      steps.forEach((li, i) => {
        li.classList.toggle("on", i === st);
        li.classList.toggle("done", i < st);
      });
      floats.forEach((c) => c.classList.toggle("on", st + 1 >= Number(c.dataset.at)));
    };
    window.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    upd();
    return () => {
      window.removeEventListener("scroll", upd);
      window.removeEventListener("resize", upd);
    };
  }, []);

  return (
    <section className="wa" id="whatsapp" aria-label="Leo on WhatsApp">
     <div className="wpin"><div className="wwrap">
      <div className="wcopy">
       <span className="eb">Leo on WhatsApp · Real estate example</span>
       <h2>Leo answers on <span>WhatsApp</span>, too.</h2>
       <p className="sub">Leo answers questions, shares the brochure and books the visit, right inside the chat. Your team can take over anytime.</p>
       <ol className="wsteps" aria-live="polite">
        <li>Rahul messages after visiting your website.</li>
        <li>Leo replies and asks what he needs.</li>
        <li>Rahul shares the unit and his budget.</li>
        <li>Leo sends the brochure and offers two visit slots.</li>
        <li>Rahul picks Saturday.</li>
        <li>Visit booked. Your team can take over anytime.</li>
       </ol>
      </div>
      <div className="wstage">
       <div className="wphone"><div className="screen"><div className="island"></div><div className="status"><span>9:41</span><span className="icons"><svg width="17" height="11" viewBox="0 0 17 11" fill="#1A1D23"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg><svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="#1A1D23" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 4a9 9 0 0 1 12 0M3.8 6.4a5.6 5.6 0 0 1 7.4 0" /><circle cx="7.5" cy="9" r="1" fill="#1A1D23" stroke="none" /></svg><svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x=".5" y=".5" width="21" height="11" rx="3.5" stroke="#1A1D23" opacity=".4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="#1A1D23" /><path d="M23 4v4" stroke="#1A1D23" strokeWidth="1.5" strokeLinecap="round" opacity=".5" /></svg></span></div><img src={asset("/media/wa-1.jpg")} alt="Leogix Sales WhatsApp inbox: Leo chatting with Rahul" loading="lazy" className="on" /><img src={asset("/media/wa-2.jpg")} alt="" loading="lazy" /><img src={asset("/media/wa-3.jpg")} alt="" loading="lazy" /><img src={asset("/media/wa-4.jpg")} alt="" loading="lazy" /><img src={asset("/media/wa-5.jpg")} alt="" loading="lazy" /><img src={asset("/media/wa-6.jpg")} alt="Chat ending with a site visit booked" loading="lazy" /></div></div>
       <div className="wfc l" data-at="2" style={{ left: "-4%", "--t": "110px" } as CSSProperties}><span className="ic" style={{ background: "#FFF1EC", color: "var(--orange)" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 3a9 9 0 1 0 9 9" /><path d="M12 7v5l3 2" /></svg></span><span><small>Leo's on it</small><b>Day or night</b></span></div>
       <div className="wfc r" data-at="4" style={{ right: "-4%", "--t": "250px" } as CSSProperties}><span className="ic" style={{ background: "#E7F7EE", color: "#16A34A" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg></span><span><small>Brochure sent</small><b>Read ✓✓</b></span></div>
       <div className="wfc dark l" data-at="6" style={{ left: "-2%", "--t": "400px" } as CSSProperties}><span className="ic" style={{ background: "#16A34A", color: "#fff" }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 15 2 2 4-4" /></svg></span><span><small>Site visit booked</small><b>Sat 11 Oct · 11:00 am</b></span></div>
      </div>
     </div></div>
    </section>
  );
}
