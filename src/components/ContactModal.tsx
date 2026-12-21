"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { PRODUCTS } from "@/lib/content";
import { CONTACT_EVENT, getLenis } from "@/lib/smooth";
import type { ContactProduct } from "@/lib/api";
import { cn } from "@/lib/utils";

const CHOICES: { slug: ContactProduct; label: string; logo: string }[] = [
  ...PRODUCTS.map((p) => ({ slug: p.slug, label: p.name.replace("Leogix ", ""), logo: p.logo })),
  { slug: "ecosystem", label: "Everything", logo: "/assets/leogix-mark.png" },
];
const isProduct = (v: unknown): v is ContactProduct => CHOICES.some((c) => c.slug === v);

/** The fields: loaded the first time the popup opens (phone checks, flag and language pickers). */
const ContactForm = dynamic(() => import("./ContactForm"), {
  ssr: false,
  loading: () => <div className="mt-5 h-[300px] animate-pulse rounded-[14px] bg-soft" aria-busy="true" />,
});

/**
 * "Contact us" dialog: posts to the TSK backend (POST /api/v1/public/contact; lib/api.ts), which saves it for the SaaS
 * admin's Contact Requests page and emails the team. Opened by openContact() (lib/smooth.ts). The Sales page has its
 * own popup for the same request (components/sales/SalesContact.tsx), as it doesn't load this page's stylesheet.
 */
export default function ContactModal() {
  const [open, setOpen] = useState(false);
  const [product, setProduct] = useState<ContactProduct>("ecosystem");
  const [sent, setSent] = useState(false);
  /** the fields are loaded on the first opening and then kept (what was typed stays until it is sent) */
  const [used, setUsed] = useState(false);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const p = (e as CustomEvent<{ product?: string }>).detail?.product;
      setProduct(isProduct(p) ? p : "ecosystem");
      setSent(false);
      setUsed(true);
      setOpen(true);
    };
    window.addEventListener(CONTACT_EVENT, onOpen);
    return () => window.removeEventListener(CONTACT_EVENT, onOpen);
  }, []);

  // pause page scrolling while open; Esc closes (unless a picker's list took it); the name field gets the focus
  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => card.current?.querySelector<HTMLInputElement>("input[name=name]")?.focus(), 80);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open]);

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
        ref={card}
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

        {sent ? (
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
          <>
            <div className="eb">CONTACT US</div>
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

            {used && <ContactForm product={product} source="homepage" onSent={() => setSent(true)} />}
          </>
        )}
      </div>
    </div>
  );
}
