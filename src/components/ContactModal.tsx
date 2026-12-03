"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "./icons";
import { PRODUCTS } from "@/lib/content";
import { CONTACT_EVENT, getLenis } from "@/lib/smooth";
import { sendContact } from "@/lib/api";
import { cn } from "@/lib/utils";

type Status = "idle" | "sending" | "done" | "error";
const CHOICES = [...PRODUCTS.map((p) => ({ slug: p.slug, label: p.name.replace("Leogix ", ""), logo: p.logo })), { slug: "ecosystem", label: "Everything", logo: "/assets/leogix-mark.png" }];

/** "Talk to us" dialog — posts to the NestJS backend (`POST /api/contact`). */
export default function ContactModal() {
  const [open, setOpen] = useState(false);
  const [product, setProduct] = useState("ecosystem");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const p = (e as CustomEvent<{ product?: string }>).detail?.product;
      setProduct(p ?? "ecosystem");
      setStatus("idle");
      setError("");
      setOpen(true);
    };
    window.addEventListener(CONTACT_EVENT, onOpen);
    return () => window.removeEventListener(CONTACT_EVENT, onOpen);
  }, []);

  // pause page scrolling while open; Esc closes
  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => firstField.current?.focus(), 80);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setStatus("sending");
    setError("");
    try {
      await sendContact({
        name: String(f.get("name") ?? "").trim(),
        email: String(f.get("email") ?? "").trim(),
        company: String(f.get("company") ?? "").trim() || undefined,
        message: String(f.get("message") ?? "").trim() || undefined,
        website: String(f.get("website") ?? ""),
        product,
      });
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "We couldn’t reach the server. Please try again in a moment.");
    }
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-[80] grid place-items-center p-4 transition-[opacity,visibility] duration-300",
        open ? "visible opacity-100" : "invisible opacity-0",
      )}
      inert={!open}
    >
      <div className="absolute inset-0 bg-[rgba(20,17,28,.45)] backdrop-blur-[6px]" onClick={() => setOpen(false)} />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-title"
        data-lenis-prevent
        className={cn(
          "relative max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-[28px] border border-white/90 bg-white p-7 shadow-[0_40px_80px_-30px_rgba(40,20,60,.55)] transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] sm:p-9",
          open ? "translate-y-0 scale-100" : "translate-y-4 scale-[.98]",
        )}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={() => setOpen(false)}
          className="absolute top-5 right-5 grid h-9 w-9 place-items-center rounded-full border border-[rgba(26,29,35,.1)] text-grey transition-colors hover:bg-soft hover:text-ink"
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>

        {status === "done" ? (
          <div className="py-8 text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-live-bg text-live">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </div>
            <h3 className="mt-6 text-[32px] leading-[1.1] font-medium tracking-[-0.03em]">
              Thanks, we&rsquo;ll be <em className="grad-text font-light italic">in touch.</em>
            </h3>
            <p className="mx-auto mt-3 max-w-[360px] text-[16px] leading-[1.55] text-grey">
              Someone from the Leogix team will reply within one business day.
            </p>
            <button type="button" className="btn btn-dark mt-7" onClick={() => setOpen(false)}>
              Back to Leogix
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit}>
            <div className="eb">TALK TO US</div>
            <h3 id="contact-title" className="mt-3 pr-10 text-[34px] leading-[1.08] font-medium tracking-[-0.03em]">
              Let&rsquo;s bring <em className="grad-text font-light italic">real</em> intelligence to your team.
            </h3>

            <p className="mt-6 mb-2.5 text-[13px] font-semibold text-grey">I&rsquo;m interested in</p>
            <div className="flex flex-wrap gap-2">
              {CHOICES.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  aria-pressed={product === c.slug}
                  onClick={() => setProduct(c.slug)}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border pr-3.5 pl-1 text-[14px] font-semibold transition-colors",
                    product === c.slug ? "border-ink bg-ink text-white" : "border-[rgba(26,29,35,.1)] bg-white text-ink hover:bg-soft",
                  )}
                >
                  <img src={c.logo} alt="" className="h-8 w-8 rounded-full bg-white p-1" />
                  {c.label}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <input ref={firstField} className="field" name="name" placeholder="Your name" required minLength={2} maxLength={80} autoComplete="name" />
              <input className="field" name="email" type="email" placeholder="Work email" required maxLength={160} autoComplete="email" />
              <input className="field sm:col-span-2" name="company" placeholder="Company (optional)" maxLength={120} autoComplete="organization" />
              <textarea className="field sm:col-span-2" name="message" placeholder="What would you like Leogix to do for you?" maxLength={2000} />
              {/* honeypot: hidden from people, bots fill it in */}
              <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            </div>

            {status === "error" && <p className="mt-3 text-[14px] font-medium text-[#C2364A]">{error}</p>}

            <div className="mt-6 flex items-center justify-between gap-4">
              <p className="text-[12.5px] leading-[1.45] text-mute">We never sell your data.</p>
              <button type="submit" className="btn btn-dark disabled:opacity-60" disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send message"}
                <i className="bi">
                  <ArrowRight />
                </i>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
