"use client";

import { useEffect } from "react";
import { SALES_CONTACT_URL } from "@/lib/sales/site";

/** Pricing: three plans with a Monthly / Yearly switch. */
export default function Pricing() {
  useEffect(() => {
    const m = document.getElementById("bM")!;
    const y = document.getElementById("bY")!;
    const knob = document.getElementById("kn2")!;
    const set = (yearly: boolean) => {
      m.setAttribute("aria-pressed", String(!yearly));
      y.setAttribute("aria-pressed", String(yearly));
      const b = yearly ? y : m;
      knob.style.left = `${b.offsetLeft}px`;
      knob.style.width = `${b.offsetWidth}px`;
      document.querySelectorAll<HTMLElement>("#pricing [data-m]").forEach((e) => {
        e.textContent = (yearly ? e.dataset.y : e.dataset.m) ?? "";
      });
    };
    const isYearly = () => y.getAttribute("aria-pressed") === "true";
    const onM = () => set(false);
    const onY = () => set(true);
    const onResize = () => set(isYearly());
    m.addEventListener("click", onM);
    y.addEventListener("click", onY);
    window.addEventListener("resize", onResize);
    set(false);
    let alive = true;
    document.fonts?.ready.then(() => alive && set(isYearly()));
    return () => {
      alive = false;
      m.removeEventListener("click", onM);
      y.removeEventListener("click", onY);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section className="price" id="pricing" aria-label="Pricing">
      <div className="hd"><span className="eb">Pricing</span><h2>Simple plans.<br /><span>Grow when you’re ready.</span></h2><p className="pp">Every plan includes Leo, RI Mode and Manual. Pay for the team size and credits you need.</p>
        <div className="bill" role="group" aria-label="Billing"><span className="kn2" id="kn2"></span><button type="button" id="bM" aria-pressed="true">Monthly</button><button type="button" id="bY" aria-pressed="false">Yearly <span className="sv">Save 20%</span></button></div></div>
      <div className="plans">
        <article className="plan"><div className="nm">Starter</div><p className="ds">For small teams getting their first leads handled by Leo.</p>
          <div className="pr2"><b data-m="₹4,999" data-y="₹3,999">₹4,999</b><small>/ month</small></div><p className="yr" data-m="Billed monthly" data-y="₹47,988 billed yearly">Billed monthly</p>
          <a className="cta2" href={SALES_CONTACT_URL}>Start with Starter</a>
          <ul><li>Up to 3 team members</li><li>1,000 RI credits a month</li><li>RI calling and WhatsApp</li><li>RI Mode and Manual</li><li>Lead management and forms</li><li>Call recordings and transcripts</li></ul></article>
        <article className="plan pop"><div className="nm">Growth <span className="bd">Most popular</span></div><p className="ds">For growing teams that want Leo running their whole pipeline.</p>
          <div className="pr2"><b data-m="₹12,999" data-y="₹10,399">₹12,999</b><small>/ month</small></div><p className="yr" data-m="Billed monthly" data-y="₹1,24,788 billed yearly">Billed monthly</p>
          <a className="cta2" href={SALES_CONTACT_URL}>Start with Growth</a>
          <ul><li className="hd2">Everything in Starter, plus</li><li>Up to 10 team members</li><li>5,000 RI credits a month</li><li>Campaigns for whole lists</li><li>Call QA and coaching</li><li>Reports by team and source</li><li>Priority support</li></ul></article>
        <article className="plan"><div className="nm">Enterprise</div><p className="ds">For large sales teams with custom needs and volume.</p>
          <div className="pr2"><b data-m="Custom" data-y="Custom">Custom</b></div><p className="yr" data-m="Tailored to your team" data-y="Tailored to your team">Tailored to your team</p>
          <a className="cta2" href={SALES_CONTACT_URL}>Talk to sales</a>
          <ul><li className="hd2">Everything in Growth, plus</li><li>Unlimited team members</li><li>Custom credit volume</li><li>Custom integrations</li><li>Dedicated success manager</li><li>Onboarding and training</li></ul></article>
      </div>
      <div className="credits"><span className="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></svg></span><span><b>How credits work:</b> Leo uses credits for calls and WhatsApp messages. Your balance is always shown in the top bar, and you can top up anytime.</span></div>
      <p className="smp">Sample pricing shown.</p>
    </section>
  );
}
