"use client";

import { useEffect } from "react";
import { MODES, type ModeKey, type ModeRow } from "@/lib/sales/content";

/** RI Mode or Manual: a switch (auto-flips every 5s until clicked) that changes the lead card. */
export default function Modes() {
  useEffect(() => {
    const $ = (id: string) => document.getElementById(id)!;
    const sec = $("modes");
    const list = $("mL");
    const foot = $("mF");
    const badge = $("mB");
    const knobEl = $("kn");
    const bAI = $("mAI");
    const bMan = $("mMan");
    let cur: ModeKey | "" = "";
    let auto = true;
    let loop = 0;
    let swap = 0;
    let raf1 = 0;
    let raf2 = 0;

    const knob = () => {
      const b = cur === "ai" ? bAI : bMan;
      knobEl.style.left = `${b.offsetLeft}px`;
      knobEl.style.width = `${b.offsetWidth}px`;
    };
    const el = (tag: string, cls: string, text?: string) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const rowEl = (r: ModeRow) => {
      const li = document.createElement("li");
      const tx = el("span", "tx");
      tx.append(el("b", "", r.title), el("small", "", r.detail));
      li.append(el("span", `who ${r.who}`, r.who === "ai" ? "RI" : "P"), tx, el("span", `st ${r.tone}`, r.status));
      return li;
    };
    const set = (m: ModeKey) => {
      if (m === cur) return;
      cur = m;
      sec.classList.toggle("man", m === "man");
      bAI.setAttribute("aria-pressed", String(m === "ai"));
      bMan.setAttribute("aria-pressed", String(m === "man"));
      knob();
      list.classList.remove("on");
      window.clearTimeout(swap);
      swap = window.setTimeout(
        () => {
          list.replaceChildren(...MODES[m].rows.map(rowEl));
          foot.textContent = MODES[m].foot;
          badge.textContent = MODES[m].badge;
          raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => list.classList.add("on"));
          });
        },
        list.children.length ? 220 : 0,
      );
    };
    const onAI = () => {
      auto = false;
      set("ai");
    };
    const onMan = () => {
      auto = false;
      set("man");
    };
    bAI.addEventListener("click", onAI);
    bMan.addEventListener("click", onMan);
    window.addEventListener("resize", knob);
    set("ai");

    const io = new IntersectionObserver(
      (entries) => {
        window.clearInterval(loop);
        if (entries[0].isIntersecting)
          loop = window.setInterval(() => {
            if (auto) set(cur === "ai" ? "man" : "ai");
          }, 5000);
      },
      { threshold: 0.4 },
    );
    io.observe(sec);
    let alive = true;
    document.fonts?.ready.then(() => alive && knob());

    return () => {
      alive = false;
      io.disconnect();
      window.clearInterval(loop);
      window.clearTimeout(swap);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      bAI.removeEventListener("click", onAI);
      bMan.removeEventListener("click", onMan);
      window.removeEventListener("resize", knob);
    };
  }, []);

  return (
    <section className="mode" id="modes" aria-label="AI Mode or Manual">
      <div className="hd">
        <span className="eb">RI Mode &amp; Manual</span>
        <h2>RI Mode or Manual.<br /><span>You choose.</span></h2>
        <p className="ms">One switch in the top bar. Let Leo run your sales, or have your team lead while Leo assists.</p>
        <div className="tog" role="group" aria-label="Mode"><span className="kn" id="kn"></span><button type="button" id="mAI" aria-pressed="true">RI Mode</button><button type="button" id="mMan" aria-pressed="false">Manual</button></div>
      </div>
      <div className="mcard">
        <div className="mhd"><span className="a">RS</span><span><b>Rahul Sharma</b><small>Website lead · Demo request</small></span><span className="mbadge"><i></i><span id="mB">RI Mode</span></span></div>
        <ul className="mlist on" id="mL" aria-live="polite"></ul>
        <div className="mft"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></svg><span id="mF"></span></div>
      </div>
    </section>
  );
}
