"use client";

import { useEffect, type CSSProperties } from "react";
import { useClip } from "@/lib/sales/useClip";

/** Features bento: the cards rise as they come into view, then animate (counters, rings, bars, chat). The RI calling
 *  card plays Leo's test drive booking call when its button is pressed, and its wave moves only while the call plays. */
export default function Features() {
  const call = useClip();

  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>("#fgrid .fc2"));
    const timers: number[] = [];
    const rafs = new Set<number>();
    const count = (el: HTMLElement, to: number, d = 1400) => {
      const t0 = performance.now();
      const f = (t: number) => {
        const p = Math.min(1, (t - t0) / d);
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) rafs.add(requestAnimationFrame(f));
      };
      rafs.add(requestAnimationFrame(f));
    };
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const c = e.target as HTMLElement;
          c.classList.remove("pre");
          timers.push(
            window.setTimeout(() => {
              c.classList.add("on");
              if (c.classList.contains("f-camp")) count(document.getElementById("cpN")!, 248);
              if (c.classList.contains("f-rep")) count(document.getElementById("rpN")!, 32);
            }, 300),
          );
          io.unobserve(c);
        }),
      { threshold: 0.25 },
    );
    cards.forEach((c) => io.observe(c));

    return () => {
      io.disconnect();
      timers.forEach((id) => window.clearTimeout(id));
      rafs.forEach((id) => cancelAnimationFrame(id));
    };
  }, []);

  return (
    <section className="feat" id="features" aria-label="Features">
      <div className="hd"><span className="eb">Features</span><h2>Everything your sales team needs.<br /><span>In one place.</span></h2></div>
      <div className="fgrid" id="fgrid">
        <article className="fc2 f-call pre">
          <span className="ftag">RI calling</span>
          <h3>Calls that sound human</h3>
          <p>Leo calls in a natural voice, asks the right questions and logs every answer to the lead.</p>
          <div className="art">
            <div className={`callart${call.playing ? " playing" : ""}`}><button className="playb" type="button" aria-pressed={call.playing} aria-label="Hear Leo on a call" onClick={call.toggle}>{call.playing ? <svg width="22" height="22" viewBox="0 0 14 14" fill="#fff"><rect x="3.5" y="3" width="2.4" height="8" rx="1" /><rect x="8.1" y="3" width="2.4" height="8" rx="1" /></svg> : <svg width="22" height="22" viewBox="0 0 14 14" fill="#fff"><path d="M4 2.5v9l7-4.5z" /></svg>}</button><div className="cwave" aria-hidden="true"><i style={{ "--h": "40%", animationDelay: "-0.00s" } as CSSProperties}></i><i style={{ "--h": "70%", animationDelay: "-0.17s" } as CSSProperties}></i><i style={{ "--h": "95%", animationDelay: "-0.34s" } as CSSProperties}></i><i style={{ "--h": "60%", animationDelay: "-0.51s" } as CSSProperties}></i><i style={{ "--h": "85%", animationDelay: "-0.68s" } as CSSProperties}></i><i style={{ "--h": "50%", animationDelay: "-0.85s" } as CSSProperties}></i><i style={{ "--h": "100%", animationDelay: "-1.02s" } as CSSProperties}></i><i style={{ "--h": "65%", animationDelay: "-1.19s" } as CSSProperties}></i><i style={{ "--h": "80%", animationDelay: "-0.06s" } as CSSProperties}></i><i style={{ "--h": "35%", animationDelay: "-0.23s" } as CSSProperties}></i><i style={{ "--h": "55%", animationDelay: "-0.40s" } as CSSProperties}></i><i style={{ "--h": "75%", animationDelay: "-0.57s" } as CSSProperties}></i><i style={{ "--h": "45%", animationDelay: "-0.74s" } as CSSProperties}></i><i style={{ "--h": "90%", animationDelay: "-0.91s" } as CSSProperties}></i><i style={{ "--h": "30%", animationDelay: "-1.08s" } as CSSProperties}></i><i style={{ "--h": "60%", animationDelay: "-1.25s" } as CSSProperties}></i><i style={{ "--h": "40%", animationDelay: "-0.12s" } as CSSProperties}></i><i style={{ "--h": "70%", animationDelay: "-0.29s" } as CSSProperties}></i><i style={{ "--h": "50%", animationDelay: "-0.46s" } as CSSProperties}></i><i style={{ "--h": "35%", animationDelay: "-0.63s" } as CSSProperties}></i><i style={{ "--h": "60%", animationDelay: "-0.80s" } as CSSProperties}></i><i style={{ "--h": "45%", animationDelay: "-0.97s" } as CSSProperties}></i><i style={{ "--h": "30%", animationDelay: "-1.14s" } as CSSProperties}></i><i style={{ "--h": "50%", animationDelay: "-0.01s" } as CSSProperties}></i></div></div>
            <audio ref={call.ref} src="/voicesamples/clips/automotive.mp3" preload="none" />
            <div className="ctr"><span>Needs <b>EV test drive</b></span><span>Segment <b>Hatchback</b></span><span>Slots <b>11:30 am, 4:30 pm</b></span></div>
          </div>
        </article>
        <article className="fc2 f-wa pre">
          <span className="ftag">WhatsApp inbox</span>
          <h3>Every chat, handled</h3>
          <p>Leo replies, shares brochures and books meetings on WhatsApp. Take over with one tap.</p>
          <div className="art"><div className="wabox">
            <div className="wtop"><span className="lr">Leo is replying</span><span className="to">Take over</span></div>
            <div className="bub"><small>ANIKA</small>Hi, is the new SUV available for a test drive?</div>
            <div className="bub me"><small>LEO</small>Hi Anika! Yes. Petrol or diesel, and manual or automatic?</div>
            <div className="bub"><small>ANIKA</small>Petrol automatic. What’s the on-road price?</div>
            <div className="bub me"><small>LEO</small>Here’s the price sheet. Would Saturday 11 am work for a test drive?<span className="doc"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F75831" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg>SUV price sheet.pdf</span></div>
            <span className="booked">✓ Test drive booked · Sat, 11 am</span>
          </div></div>
        </article>
        <article className="fc2 f-camp pre">
          <span className="ftag">Campaigns</span>
          <h3>Call a whole list</h3>
          <p>Pick a list, and Leo works through it.</p>
          <div className="art"><div className="ring2" style={{ position: "relative" }}>
            <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="fg2" x1="0" x2="1"><stop offset="0" stopColor="#FFB547" /><stop offset=".6" stopColor="#F75831" /><stop offset="1" stopColor="#E8406C" /></linearGradient></defs><circle className="bg" cx="60" cy="60" r="52" /><circle className="fg" cx="60" cy="60" r="52" /></svg>
            <div className="ct"><span><b id="cpN">0</b><small>called</small></span></div>
            <div className="leg"><span><i style={{ background: "#16A34A" }}></i>Interested<b>61</b></span><span><i style={{ background: "var(--orange)" }}></i>Meetings<b>18</b></span><span><i style={{ background: "#D4CEC8" }}></i>Remaining<b>82</b></span></div>
          </div></div>
        </article>
        <article className="fc2 f-qa pre">
          <span className="ftag">Call QA</span>
          <h3>Every call, scored</h3>
          <p>Leo reviews each call out of 100.</p>
          <div className="art"><div className="qa">
            <div className="sc"><b>84</b><small>/ 100</small><span className="ex">Excellent call</span></div>
            <div className="qrow"><span>Politeness</span><span className="tr"><i style={{ "--w": "90%" } as CSSProperties}></i></span><b>9</b></div>
            <div className="qrow"><span>Listening</span><span className="tr"><i style={{ "--w": "90%" } as CSSProperties}></i></span><b>9</b></div>
            <div className="qrow"><span>Objections</span><span className="tr"><i style={{ "--w": "70%" } as CSSProperties}></i></span><b>7</b></div>
          </div></div>
        </article>
        <article className="fc2 f-coach pre">
          <span className="ftag">Coaching</span>
          <h3>Tips that make your team better</h3>
          <p>Leo learns from every call and coaches each person on what to improve.</p>
          <div className="art"><div className="tip"><span className="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2" /></svg></span><span><small>Tip for this week</small><b>Confirm the budget before you share options.</b><span className="by"><span>P</span>For Pooja · from 12 calls</span></span></div></div>
        </article>
        <article className="fc2 f-rep pre">
          <span className="ftag">Reports</span>
          <h3>See what's working</h3>
          <p>Calls, meetings and deals by team, source and campaign.</p>
          <div className="art"><div className="rep">
            <div className="big"><b id="rpN">0</b><small>meetings booked this month</small><br /><span className="up">↑ 18% vs last month</span></div>
            <div className="bars2" aria-hidden="true"><i style={{ "--h": "40%" } as CSSProperties}></i><i style={{ "--h": "55%" } as CSSProperties}></i><i style={{ "--h": "48%" } as CSSProperties}></i><i style={{ "--h": "66%" } as CSSProperties}></i><i style={{ "--h": "58%" } as CSSProperties}></i><i style={{ "--h": "78%" } as CSSProperties}></i><i style={{ "--h": "100%" } as CSSProperties}></i></div>
          </div></div>
        </article>
      </div>
      <p style={{ textAlign: "center", marginTop: "18px", fontSize: "12.5px", color: "var(--mute)" }}>Sample data shown.</p>
    </section>
  );
}
