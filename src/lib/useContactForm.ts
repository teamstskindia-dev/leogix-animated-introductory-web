"use client";

import { useRef, useState, type FormEvent } from "react";
import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { countryName } from "@/components/pickers/CountryPicker";
import { browserContactLanguage, contactLanguageName } from "@/lib/languages";
import { sendContact, type ContactProduct, type ContactSource } from "@/lib/api";

/**
 * Contact us's checks and sending, shared by the homepage popup (components/ContactForm.tsx) and the Sales page's
 * Book a demo popup (components/sales/SalesContact.tsx); each draws its own fields. The form's inputs are named
 * name, email, company, message and website (the honeypot); the phone and the language are kept here.
 * Only the lazily loaded popups import it (it brings libphonenumber-js).
 */

export type ContactField = "name" | "email" | "phone" | "language";
export type ContactErrors = Partial<Record<ContactField, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function useContactForm({
  product,
  source,
  onSent,
}: {
  product: ContactProduct;
  source: ContactSource;
  onSent(): void;
}) {
  const [country, setCountry] = useState<CountryCode>("IN");
  const [number, setNumber] = useState("");
  /** Leogix Sales only: the language they want support in (lib/languages.ts contactLanguages code). */
  const [language, setLanguage] = useState(browserContactLanguage);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [sending, setSending] = useState(false);
  /** Why the last send failed (the server's message, or that it couldn't be reached). */
  const [failed, setFailed] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const sales = product === "sales";

  const clear = (f: ContactField) => {
    if (errors[f]) setErrors((x) => ({ ...x, [f]: undefined }));
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").replace(/\s+/g, " ").trim();
    const name = text("name");
    const email = text("email").toLowerCase();
    const phone = parsePhoneNumberFromString(number, country);

    const next: ContactErrors = {};
    if (name.length < 2) next.name = "Enter your name.";
    if (!EMAIL.test(email)) next.email = "Enter a valid email.";
    if (!phone || !phone.isValid()) next.phone = `Enter a valid number for ${countryName(country)}.`;
    if (sales && !language) next.language = "Choose a language.";
    setErrors(next);
    if (next.name) return nameRef.current?.focus();
    if (next.email) return emailRef.current?.focus();
    if (next.phone || !phone) return numberRef.current?.focus();
    if (next.language) return;
    // a number typed with another +code counts for that country (one sharing the chosen code, like +44, keeps it)
    if (phone.countryCallingCode !== getCountryCallingCode(country) && phone.country) setCountry(phone.country);

    setSending(true);
    setFailed("");
    try {
      await sendContact({
        name,
        email,
        phone: phone.number,
        company: text("company") || undefined,
        // the message keeps its line breaks
        message: String(f.get("message") ?? "").trim() || undefined,
        product,
        preferredLanguage: sales ? contactLanguageName(language) : undefined,
        source,
        website: String(f.get("website") ?? ""),
      });
      onSent();
    } catch (err) {
      setFailed(
        err instanceof Error && err.message !== "Failed to fetch" && !err.message.startsWith("NetworkError")
          ? err.message
          : "We couldn’t reach the server. Please try again in a moment.",
      );
    } finally {
      setSending(false);
    }
  }

  return {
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
  };
}
