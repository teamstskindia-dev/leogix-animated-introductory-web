"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CountryPicker from "@/components/pickers/CountryPicker";
import LanguagePicker from "@/components/pickers/LanguagePicker";
import { contactLanguages } from "@/lib/languages";
import { useContactForm } from "@/lib/useContactForm";
import "./talk-start.css";

/**
 * The Sales page's "Book a demo" popup: Contact us for Leogix Sales only, on the page itself (the homepage's popup is
 * styled by the homepage's own stylesheet, which this page doesn't load). Same fields, checks and backend as the
 * homepage's (lib/useContactForm.ts), plus the language they want support in, which Sales always asks.
 * Its look is Talk to Leo's popup (talk-start.css). Loaded on first use (next/dynamic in SalesContactHost.tsx).
 */

export interface SalesContactProps {
  open: boolean;
  onClose(): void;
}

export default function SalesContact({ open, onClose }: SalesContactProps) {
  const [sent, setSent] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // while open: the page doesn't scroll, Esc closes (unless a picker's list took it), the first field gets the focus
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => card.current?.querySelector<HTMLInputElement>("#sc-name")?.focus({ preventScroll: true }), 60);
    return () => {
      html.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  // after a sent request, the next opening is a fresh form (what was typed but not sent stays)
  useEffect(() => {
    if (!open && sent) {
      const t = window.setTimeout(() => setSent(false), 300);
      return () => window.clearTimeout(t);
    }
  }, [open, sent]);

  return createPortal(
    <div className={`ls-wrap${open ? " open" : ""}`} inert={!open}>
      <div className="ls-bg" onClick={onClose} />
      <div ref={card} className="ls-card" role="dialog" aria-modal="true" aria-labelledby="sc-title">
        <button type="button" className="ls-x" aria-label="Close" onClick={onClose}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>

        {sent ? (
          <div className="ls-done" role="status">
            <div className="ls-tick">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </div>
            <h3 id="sc-title">
              Thanks, we&rsquo;ll be <span>in touch.</span>
            </h3>
            <p className="ls-sub">Someone from the Leogix team will reply within one business day.</p>
            <button type="button" className="tb1" onClick={onClose}>
              Back to Leogix Sales
            </button>
          </div>
        ) : (
          <>
            <span className="ls-eb">Leogix Sales</span>
            <h3 id="sc-title">
              Book a <span>demo.</span>
            </h3>
            <p className="ls-sub">Tell us about your team, and we&rsquo;ll show you Leo working on your leads.</p>

            <BookForm onSent={() => setSent(true)} />
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The fields and Send: their own component, so a sent request's next opening starts empty. */
function BookForm({ onSent }: { onSent(): void }) {
  const form = useContactForm({ product: "sales", source: "sales_page", onSent });
  const { errors, clear, nameRef, emailRef, numberRef } = form;

  return (
    <form onSubmit={form.onSubmit} noValidate>
      <div className="ls-two">
        <div>
          <label className="ls-label" htmlFor="sc-name">
            Your name
          </label>
          <input
            ref={nameRef}
            id="sc-name"
            className="ls-field"
            name="name"
            placeholder="Full name"
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "sc-name-err" : undefined}
            onChange={() => clear("name")}
          />
          {errors.name && (
            <p className="ls-err" id="sc-name-err">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <label className="ls-label" htmlFor="sc-email">
            Work email
          </label>
          <input
            ref={emailRef}
            id="sc-email"
            className="ls-field"
            name="email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            maxLength={160}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "sc-email-err" : undefined}
            onChange={() => clear("email")}
          />
          {errors.email && (
            <p className="ls-err" id="sc-email-err">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="ls-two">
        <div>
          <label className="ls-label" htmlFor="sc-phone">
            Phone number
          </label>
          <div className={`ls-phone${errors.phone ? " bad" : ""}`}>
            <CountryPicker
              value={form.country}
              onChange={(c) => {
                form.setCountry(c);
                clear("phone");
                numberRef.current?.focus();
              }}
            />
            <input
              ref={numberRef}
              id="sc-phone"
              className="ls-num"
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="Mobile number"
              autoComplete="tel-national"
              maxLength={20}
              value={form.number}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "sc-phone-err" : undefined}
              onChange={(e) => {
                form.setNumber(e.target.value);
                clear("phone");
              }}
            />
          </div>
          {errors.phone && (
            <p className="ls-err" id="sc-phone-err">
              {errors.phone}
            </p>
          )}
        </div>
        <div>
          <label className="ls-label" htmlFor="sc-company">
            Company <span className="ls-opt">(optional)</span>
          </label>
          <input id="sc-company" className="ls-field" name="company" placeholder="Company name" autoComplete="organization" maxLength={120} />
        </div>
      </div>

      {/* full width: the language list is as wide as its field */}
      <label className="ls-label" htmlFor="sc-lang">
        Preferred language for support
      </label>
      <LanguagePicker
        id="sc-lang"
        className="ls-field"
        label="Preferred language for support"
        languages={contactLanguages()}
        value={form.language || null}
        invalid={Boolean(errors.language)}
        onChange={(code) => {
          form.setLanguage(code);
          clear("language");
        }}
      />
      {errors.language && <p className="ls-err">{errors.language}</p>}

      <label className="ls-label" htmlFor="sc-message">
        Message <span className="ls-opt">(optional)</span>
      </label>
      <textarea
        id="sc-message"
        className="ls-field ls-area"
        name="message"
        placeholder="Your team size, your industry, what you'd like Leo to do…"
        maxLength={2000}
      />
      {/* honeypot: hidden from people, bots fill it in */}
      <input name="website" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />

      {form.failed && (
        <p className="ls-note warn" role="alert">
          {form.failed}
        </p>
      )}

      <div className="ls-foot">
        <p className="ls-privacy">We never sell your data.</p>
        <button type="submit" className="tb1" disabled={form.sending}>
          {form.sending ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
}
