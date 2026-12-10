"use client";

import { useEffect } from "react";
import { asset, LEOGIX_HOME, LOGIN_URL } from "@/lib/site";
import { playLeoDemo, prefersReducedMotion } from "@/lib/leoDemo";

/** Hero: nav, headline, the phone with the live call and the floating cards (entrance, float, parallax). */
export default function Hero() {
  useEffect(() => {
    const reduce = prefersReducedMotion();
    // entrance: everything marked .rise slides in once the page has painted
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => document.body.classList.add("ready"));
    });

    const stage = document.getElementById("stage")!;
    const phone = document.getElementById("phone")!;
    const cards = Array.from(stage.querySelectorAll<HTMLElement>(".card"));

    // gentle float on the cards after they land
    const floatTimer = window.setTimeout(() => {
      if (reduce) return;
      cards.forEach((c, i) => {
        c.style.transitionDelay = "0s";
        c.classList.add("float", `f${i + 1}`);
      });
    }, 2400);

    // live call timer
    const timer = document.getElementById("timer")!;
    let s = 0;
    const tick = window.setInterval(() => {
      s = (s + 1) % 600;
      timer.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    }, 1000);

    // subtle parallax
    const parallax = !reduce && matchMedia("(pointer:fine)").matches;
    const onMove = (e: MouseEvent) => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      phone.style.translate = `${x * -10}px ${y * -6}px`;
      cards.forEach((c, i) => {
        const d = (i % 2 ? 1 : -1) * (14 + i * 4);
        c.style.translate = `${x * d}px ${y * d * 0.6}px`;
      });
    };
    if (parallax) window.addEventListener("mousemove", onMove);

    // hear Leo: jump to the Talk to Leo section and play the first sample call
    const hear = document.getElementById("hear")!;
    let hearTimer = 0;
    const onHear = () => {
      document.getElementById("talk")?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.clearTimeout(hearTimer);
      hearTimer = window.setTimeout(() => playLeoDemo(0), 700);
    };
    hear.addEventListener("click", onHear);

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.clearTimeout(floatTimer);
      window.clearInterval(tick);
      window.clearTimeout(hearTimer);
      if (parallax) window.removeEventListener("mousemove", onMove);
      hear.removeEventListener("click", onHear);
    };
  }, []);

  return (
    <header className="hero" id="top">
      <div className="grain"></div>
      <nav className="nav rise" aria-label="Main">
        <a className="brand" href="#top"><img src={asset("/assets/leogix-sales-logo-sm.png")} alt="" />Leogix <span>Sales</span></a>
        <div className="links">
          <a className="on" href="#top">Home</a><a href="#how">How it works</a><a href="#features">Features</a><a href="#modes">RI Mode</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a>
        </div>
        <div className="right"><a className="login" href={LOGIN_URL}>Log in</a><a className="demo" href="#demo">Book a demo</a></div>
      </nav>

      <div className="copy">
        <a className="eco rise" href={LEOGIX_HOME} style={{ transitionDelay: ".05s" }}><img src={asset("/assets/leogix-mark.png")} alt="" />Part of the Leogix ecosystem<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 3 7.5 6l-3 3" /></svg></a>
        <h1 className="rise" style={{ transitionDelay: ".12s" }}>From first lead to final sale.<span className="l2">Leo <span className="g">runs it all.</span></span></h1>
        <p className="sub rise" style={{ transitionDelay: ".2s" }}>Leo manages every lead, call, WhatsApp chat, follow-up and meeting, for any industry. Run it in RI&nbsp;Mode, or switch to Manual and stay in control.</p>
        <div className="acts rise" style={{ transitionDelay: ".28s" }}>
          <a className="go" href="#demo">Get started <i><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" /></svg></i></a>
          <button className="hear" id="hear" type="button" aria-pressed="false"><span className="pl"><svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><path d="M4 2.5v9l7-4.5z" /></svg></span><span id="hearTxt">Hear Leo on a call</span><span className="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span></button>
        </div>
      </div>

      <div className="stage" id="stage">
        <div className="arc rise" style={{ transitionDelay: ".3s" }}><div className="glow"></div></div>

        <div className="phone rise" id="phone" style={{ transitionDelay: ".35s" }}>
          <span className="side s1"></span><span className="side s2"></span><span className="side s3"></span>
          <div className="screen">
            <div className="island"></div>
            <div className="status"><span>9:41</span><span className="icons"><svg width="17" height="11" viewBox="0 0 17 11" fill="#1A1D23"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg><svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="#1A1D23" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 4a9 9 0 0 1 12 0M3.8 6.4a5.6 5.6 0 0 1 7.4 0" /><circle cx="7.5" cy="9" r="1" fill="#1A1D23" stroke="none" /></svg><svg width="25" height="12" viewBox="0 0 25 12" fill="none"><rect x=".5" y=".5" width="21" height="11" rx="3.5" stroke="#1A1D23" opacity=".4" /><rect x="2" y="2" width="16" height="8" rx="2" fill="#1A1D23" /><path d="M23 4v4" stroke="#1A1D23" strokeWidth="1.5" strokeLinecap="round" opacity=".5" /></svg></span></div>
            <img src={asset("/media/phone-call.jpg")} alt="Leogix Sales app showing Leo's call with Rahul Sharma: site visit booked, AI summary and what Leo learned" />
          </div>
        </div>

        <div className="card c-call rise" style={{ transitionDelay: ".7s" }}><span className="av">RS</span><div><span className="k" style={{ color: "var(--orange)" }}>Following up</span><b>Rahul Sharma</b><small>Leo · Day 3 call</small></div><div className="live"><span className="bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span className="t" id="timer">00:00</span></div></div>

        <div className="card c-visit rise" style={{ transitionDelay: ".9s" }}><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 15 2 2 4-4" /></svg></span><div><span className="k" style={{ color: "#15803D" }}>Meeting booked</span><b>Sat 11 Oct · 11:00 am</b><small>Rahul Sharma · Demo call</small></div></div>

        <div className="card c-wa rise" style={{ transitionDelay: "1.1s" }}><span className="av"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" /></svg></span><div><b>Brochure sent</b><small>on WhatsApp by Leo</small></div><span className="tick">✓✓</span></div>

        <div className="card c-score rise" style={{ transitionDelay: "1.3s" }}><div className="row"><span className="k" style={{ color: "var(--grey)" }}>Lead score</span><span className="hot">Hot</span></div><div className="row"><b style={{ fontSize: "28px", fontWeight: "600", letterSpacing: "-.02em" }}>88<span style={{ fontSize: "15px", color: "var(--mute)", fontWeight: "500" }}> / 100</span></b></div><div className="meter"><i></i></div></div>
      </div>
      <div className="hero-fade"></div>
    </header>
  );
}
