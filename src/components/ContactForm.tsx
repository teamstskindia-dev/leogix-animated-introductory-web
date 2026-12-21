"use client";

import type { CSSProperties } from "react";
import { ArrowRight } from "./icons";
import CountryPicker from "@/components/pickers/CountryPicker";
import LanguagePicker from "@/components/pickers/LanguagePicker";
import { contactLanguages } from "@/lib/languages";
import type { ContactProduct, ContactSource } from "@/lib/api";
import { useContactForm } from "@/lib/useContactForm";
import { cn } from "@/lib/utils";

/**
 * Contact us's fields and Send button on the homepage (the popup around them is ContactModal.tsx; the checks and
 * sending are lib/useContactForm.ts). Loaded the first time the popup opens (next/dynamic), with the phone checks
 * (libphonenumber-js) and the flag and language pickers.
 * Leogix Sales also asks which language they want support in: India's languages first, then every other one.
 */

const RED = "border-[#C2364A]";
const errText = "mt-1.5 text-[13px] font-medium text-[#C2364A]";

export default function ContactForm({
  product,
  source,
  onSent,
}: {
  product: ContactProduct;
  source: ContactSource;
  onSent(): void;
}) {
  const {
    sales,
    country,
    setCountry,
    number,
    setNumber,
    language,
    setLanguage,
    errors,
    clear,
    sending,
    failed,
    nameRef,
    emailRef,
    numberRef,
    onSubmit,
  } = useContactForm({ product, source, onSent });

  return (
    // --sp-accent: the pickers' highlight, in the homepage's pink
    <form onSubmit={onSubmit} noValidate style={{ "--sp-accent": "var(--g3)" } as CSSProperties}>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div>
          <input
            ref={nameRef}
            // mounted as the popup opens (first time, or after a sent message): the name field gets the focus
            autoFocus
            className={cn("field", errors.name && RED)}
            name="name"
            placeholder="Your name"
            maxLength={80}
            autoComplete="name"
            aria-label="Your name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-err" : undefined}
            onChange={() => clear("name")}
          />
          {errors.name && (
            <p className={errText} id="contact-name-err">
              {errors.name}
            </p>
          )}
        </div>
        <div>
          <input
            ref={emailRef}
            className={cn("field", errors.email && RED)}
            name="email"
            type="email"
            placeholder="Work email"
            maxLength={160}
            autoComplete="email"
            aria-label="Work email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-err" : undefined}
            onChange={() => clear("email")}
          />
          {errors.email && (
            <p className={errText} id="contact-email-err">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          {/* the country picker and the number in one box; the country list hangs under the whole box */}
          <div
            className={cn(
              "field relative flex items-stretch p-0 focus-within:border-[color-mix(in_srgb,var(--g3)_45%,transparent)] focus-within:bg-white focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--g3)_12%,transparent)]",
              errors.phone && RED,
            )}
          >
            <CountryPicker
              value={country}
              onChange={(c) => {
                setCountry(c);
                clear("phone");
                numberRef.current?.focus();
              }}
            />
            <input
              ref={numberRef}
              className="min-w-0 flex-1 rounded-r-[14px] bg-transparent pr-4 pl-3 text-[15px] font-medium text-ink outline-none placeholder:text-mute"
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="Phone number"
              maxLength={20}
              autoComplete="tel-national"
              aria-label="Phone number"
              value={number}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "contact-phone-err" : undefined}
              onChange={(e) => {
                setNumber(e.target.value);
                clear("phone");
              }}
            />
          </div>
          {errors.phone && (
            <p className={errText} id="contact-phone-err">
              {errors.phone}
            </p>
          )}
        </div>
        <input className="field" name="company" placeholder="Company (optional)" maxLength={120} autoComplete="organization" aria-label="Company (optional)" />

        {sales && (
          <div className="sm:col-span-2">
            <label htmlFor="contact-language" className="mb-1.5 block text-[13px] font-semibold text-grey">
              Preferred language for support
            </label>
            <LanguagePicker
              id="contact-language"
              className={cn("field", errors.language && RED)}
              label="Preferred language"
              languages={contactLanguages()}
              value={language || null}
              invalid={Boolean(errors.language)}
              onChange={(code) => {
                setLanguage(code);
                clear("language");
              }}
            />
            {errors.language && <p className={errText}>{errors.language}</p>}
          </div>
        )}

        <textarea
          className="field sm:col-span-2"
          name="message"
          placeholder="What would you like Leogix to do for you? (optional)"
          maxLength={2000}
          aria-label="Message (optional)"
        />
        {/* honeypot: hidden from people, bots fill it in */}
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      </div>

      {failed && (
        <p className="mt-3 text-[14px] font-medium text-[#C2364A]" role="alert">
          {failed}
        </p>
      )}

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-[12.5px] leading-[1.45] text-mute">We never sell your data.</p>
        <button type="submit" className="btn btn-dark disabled:opacity-60" disabled={sending}>
          {sending ? "Sending…" : "Send message"}
          <i className="bi">
            <ArrowRight />
          </i>
        </button>
      </div>
    </form>
  );
}
