"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { getCountryCallingCode, parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import CountryPicker, { countries, countryName } from "@/components/pickers/CountryPicker";
import LanguagePicker from "@/components/pickers/LanguagePicker";
import { DEFAULT_TALK_LANGUAGE, TALK_LANGUAGES, isTalkLanguage } from "@/lib/languages";
import { fetchDemoStatus, type DemoStatus, type VisitorContact } from "@/lib/sales/liveCall";
import "./talk-start.css";

/**
 * The popup that Talk to Leo opens before a live call: the visitor's name, phone number (any country) and the language
 * Leo should speak (one Sarvam Bulbul v4 speaks), and the
 * rules: the free talk time, when it comes back, and how to be heard clearly. Nothing starts until Start is tapped.
 * Loaded on first use (next/dynamic in Talk.tsx); its fields are kept in this browser for the next time.
 */

const STORE = "leogix.talk.contact";
/** Used when the voice backend can't be reached for the real values. */
const DEFAULT_LIMIT_SECONDS = 300;
const DEFAULT_LOCK_HOURS = 24;

interface Saved {
  name: string;
  country: CountryCode;
  number: string;
  /** a TALK_LANGUAGES code; missing in what older visits saved */
  language: string;
}

function readSaved(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "null") as Partial<Saved> | null;
    if (!v || typeof v.name !== "string" || typeof v.number !== "string" || typeof v.country !== "string") return null;
    const country = countries().some((c) => c.code === v.country) ? (v.country as CountryCode) : "IN";
    const language = isTalkLanguage(v.language) ? v.language : DEFAULT_TALK_LANGUAGE;
    return { name: v.name, country, number: v.number, language };
  } catch {
    return null;
  }
}

function save(v: Saved) {
  try {
    localStorage.setItem(STORE, JSON.stringify(v));
  } catch {
    /* private mode: just not remembered */
  }
}

/** 245 → "4:05". */
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
/** 300 → "5 minutes", 60 → "1 minute", 90 → "90 seconds". */
const talkTime = (seconds: number) =>
  seconds % 60 === 0 ? `${seconds / 60} minute${seconds === 60 ? "" : "s"}` : `${seconds} seconds`;
const hours = (h: number) => `${h} hour${h === 1 ? "" : "s"}`;

export interface TalkStartProps {
  open: boolean;
  onClose(): void;
  /** Called inside the Start tap, so the call's audio may start. */
  onStart(contact: VisitorContact): void;
}

export default function TalkStart({ open, onClose, onStart }: TalkStartProps) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState<CountryCode>("IN");
  const [number, setNumber] = useState("");
  const [language, setLanguage] = useState(DEFAULT_TALK_LANGUAGE);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  /** undefined: still asking; null: the backend couldn't be reached. */
  const [status, setStatus] = useState<DemoStatus | null | undefined>(undefined);
  const nameRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  // what was typed last time, once
  useEffect(() => {
    const saved = readSaved();
    if (!saved) return;
    setName(saved.name);
    setCountry(saved.country);
    setNumber(saved.number);
    setLanguage(saved.language);
  }, []);

  // every opening: the rules and the time left now (a call in between used some)
  useEffect(() => {
    if (!open) return;
    const ac = new AbortController();
    setStatus(undefined);
    void fetchDemoStatus(ac.signal).then((s) => {
      if (!ac.signal.aborted) setStatus(s);
    });
    return () => ac.abort();
  }, [open]);

  // while open: the page doesn't scroll, Esc closes, and the first empty field gets the focus
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      // the country and language lists handle their own Esc (and mark it)
      if (e.key === "Escape" && !e.defaultPrevented) closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => {
      const first = [nameRef.current, numberRef.current].find((el) => el && !el.value) ?? startRef.current;
      first?.focus({ preventScroll: true });
    }, 60);
    return () => {
      html.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  const limit = status?.limitSeconds ?? DEFAULT_LIMIT_SECONDS;
  const lockHours = status?.lockHours ?? DEFAULT_LOCK_HOURS;
  const off = status?.enabled === false;
  const locked = !off && status?.locked === true;
  const blocked = off || locked;
  const left = status?.remainingSeconds ?? null;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (blocked) return;
    const cleanName = name.replace(/\s+/g, " ").trim();
    const phone = parsePhoneNumberFromString(number, country);
    const next: { name?: string; phone?: string } = {};
    if (cleanName.length < 2) next.name = "Enter your name.";
    if (!phone || !phone.isValid()) next.phone = `Enter a valid number for ${countryName(country)}.`;
    setErrors(next);
    if (next.name) return nameRef.current?.focus();
    if (next.phone || !phone) return numberRef.current?.focus();
    // a number typed with another +code counts for that country (one sharing the chosen code, like +44, keeps it)
    const used =
      phone.countryCallingCode === getCountryCallingCode(country) ? country : (phone.country ?? country);
    setCountry(used);
    save({ name: cleanName, country: used, number, language });
    onStart({ name: cleanName, phone: phone.number, language });
  };

  return createPortal(
    <div className={`ls-wrap${open ? " open" : ""}`} inert={!open}>
      <div className="ls-bg" onClick={onClose} />
      <div className="ls-card" role="dialog" aria-modal="true" aria-labelledby="ls-title" aria-describedby="ls-rules">
        <button type="button" className="ls-x" aria-label="Close" onClick={onClose}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>

        <span className="ls-eb">Live demo</span>
        <h3 id="ls-title">
          Talk to Leo, <span>live.</span>
        </h3>
        <p className="ls-sub">Tell us who you are, and Leo will greet you by name, in your language.</p>

        <form onSubmit={onSubmit} noValidate>
          <label className="ls-label" htmlFor="ls-name">
            Your name
          </label>
          <input
            ref={nameRef}
            id="ls-name"
            className="ls-field"
            name="name"
            placeholder="Full name"
            autoComplete="name"
            maxLength={60}
            value={name}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "ls-name-err" : undefined}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((x) => ({ ...x, name: undefined }));
            }}
          />
          {errors.name && (
            <p className="ls-err" id="ls-name-err">
              {errors.name}
            </p>
          )}

          <label className="ls-label" htmlFor="ls-phone">
            Phone number
          </label>
          <div className={`ls-phone${errors.phone ? " bad" : ""}`}>
            <CountryPicker
              value={country}
              onChange={(c) => {
                setCountry(c);
                if (errors.phone) setErrors((x) => ({ ...x, phone: undefined }));
                numberRef.current?.focus();
              }}
            />
            <input
              ref={numberRef}
              id="ls-phone"
              className="ls-num"
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="Mobile number"
              autoComplete="tel-national"
              maxLength={20}
              value={number}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "ls-phone-err" : undefined}
              onChange={(e) => {
                setNumber(e.target.value);
                if (errors.phone) setErrors((x) => ({ ...x, phone: undefined }));
              }}
            />
          </div>
          {errors.phone && (
            <p className="ls-err" id="ls-phone-err">
              {errors.phone}
            </p>
          )}

          <label className="ls-label" htmlFor="ls-lang">
            Language
          </label>
          <LanguagePicker
            id="ls-lang"
            className="ls-field"
            label="Language Leo speaks"
            languages={TALK_LANGUAGES}
            value={language}
            onChange={setLanguage}
          />

          <ol className="ls-rules" id="ls-rules">
            <li>
              You get <b>{talkTime(limit)}</b> of free talk time with Leo, in one call or across several.
            </li>
            <li>
              Once it&rsquo;s used up, it comes back <b>{hours(lockHours)}</b> later.
            </li>
            <li>
              Your time starts only when you tap <b>Start the call</b> and Leo answers.
            </li>
            <li>
              <b>On a laptop, speak a little louder, or use headphones</b>, so Leo hears you clearly.
            </li>
            <li>
              Your browser will ask for the microphone: tap <b>Allow</b>.
            </li>
          </ol>

          {off ? (
            <p className="ls-note warn">The live demo isn&rsquo;t available right now. Please try again later.</p>
          ) : locked ? (
            <p className="ls-note warn">{status?.message ?? "Your free demo time is used up. Please come back later."}</p>
          ) : left !== null && left > 0 && left < limit ? (
            <p className="ls-note">You have {clock(left)} of your free time left.</p>
          ) : null}

          <div className="ls-foot">
            <p className="ls-privacy">We never sell your data.</p>
            <button ref={startRef} type="submit" className="tb1" disabled={blocked}>
              <span className="dot"></span>
              Start the call
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
