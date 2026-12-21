import { LOGIN_URL, SALES_CONTACT_URL } from "@/lib/sales/site";

/** Final call to action: Let Leo run your sales. */
export default function Cta() {
  return (
    <section className="cta" id="demo" aria-label="Book a demo">
      <span className="ring" aria-hidden="true"></span><span className="ring r2" aria-hidden="true"></span>
      <div className="fl f1" aria-hidden="true"><span className="ic" style={{ background: "#E7F7EE", color: "#16A34A" }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 15 2 2 4-4" /></svg></span><span><b>Meeting booked</b><small>Sat 11 Oct · 11:00 am</small></span></div>
      <div className="fl f2" aria-hidden="true"><span className="ic" style={{ background: "#FFF1EC", color: "#F75831" }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5" /></svg></span><span><b>Brochure sent ✓✓</b><small>on WhatsApp by Leo</small></span></div>
      <div className="fl f3" aria-hidden="true"><span className="ic" style={{ background: "#F1ECFB", color: "#7C5BD6" }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg></span><span><b>Follow-up done</b><small>Rahul replied</small></span></div>
      <div className="fl f4" aria-hidden="true"><span className="ic" style={{ background: "#E7F7EE", color: "#16A34A" }}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M5 21V7l7-4 7 4v14" /><path d="m9 13 2 2 4-4" /></svg></span><span><b>Deal won</b><small>Rahul Sharma · Website lead</small></span></div>
      <span className="mt" aria-hidden="true"><span>RI Mode</span><span>Manual</span></span>
      <h2>Let Leo run your sales.</h2>
      <p>From first lead to final sale, in any industry. Book a demo and see Leo work with your own leads.</p>
      <div className="btns"><a className="b1" href={SALES_CONTACT_URL}>Book a demo <svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" /></svg></a><a className="b2" href={LOGIN_URL} target="_blank" rel="noopener noreferrer">Log in</a></div>
    </section>
  );
}
