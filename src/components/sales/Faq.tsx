"use client";

import { useEffect } from "react";
import { SALES_CONTACT_URL } from "@/lib/sales/site";

/** FAQ: one answer open at a time. */
export default function Faq() {
  useEffect(() => {
    const qs = Array.from(document.querySelectorAll<HTMLDetailsElement>(".faq .q"));
    const onToggle = (e: Event) => {
      const d = e.currentTarget as HTMLDetailsElement;
      if (d.open) qs.forEach((o) => o !== d && (o.open = false));
    };
    qs.forEach((d) => d.addEventListener("toggle", onToggle));
    return () => qs.forEach((d) => d.removeEventListener("toggle", onToggle));
  }, []);

  return (
    <section className="faq" id="faq" aria-label="Frequently asked questions">
      <div className="fqw">
        <div className="fqside"><span className="eb">FAQ</span><h2>Questions,<br /><span>answered.</span></h2><p className="fl2">Can’t find what you’re looking for? <a href={SALES_CONTACT_URL}>Book a demo</a> and we’ll walk you through it.</p></div>
        <div className="qs"><details className="q" open><summary>What is Leo?<i aria-hidden="true"></i></summary><p className="ans">Leo is the Real Intelligence (RI) inside Leogix Sales. It handles your sales from first lead to final sale: calling buyers, chatting on WhatsApp, following up, booking meetings and keeping every lead up to date.</p></details><details className="q"><summary>What’s the difference between RI Mode and Manual?<i aria-hidden="true"></i></summary><p className="ans">In RI Mode, Leo does the work: calls, follow-ups, meetings and updates. In Manual, your team works the leads and Leo assists with call summaries, QA scores and coaching. Nothing happens automatically until you switch back. You can switch anytime from the top bar.</p></details><details className="q"><summary>Can my team take over from Leo?<i aria-hidden="true"></i></summary><p className="ans">Yes. Your team can take over any lead, call or WhatsApp chat with one tap, and hand it back whenever they like.</p></details><details className="q"><summary>Where do my leads come from?<i aria-hidden="true"></i></summary><p className="ans">From your website, ads, forms and walk-ins. Every form response is added to your leads automatically, so nothing slips through.</p></details><details className="q"><summary>Does Leo work for my industry?<i aria-hidden="true"></i></summary><p className="ans">Yes. Leo works for any team that sells over calls and WhatsApp: real estate, education, insurance, automotive, healthcare, finance, travel, software and more. Add your products and details, and Leo uses them to answer buyers and book meetings.</p></details><details className="q"><summary>Can I see what Leo said on a call?<i aria-hidden="true"></i></summary><p className="ans">Every call has a recording, a transcript, an RI summary and a QA score, all saved on the lead.</p></details><details className="q"><summary>How do I get started?<i aria-hidden="true"></i></summary><p className="ans">Book a demo and the Leogix team will set up your account, connect your lead sources and walk your team through it.</p></details></div>
      </div>
    </section>
  );
}
