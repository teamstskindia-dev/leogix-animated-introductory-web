"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type JSX } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";

/**
 * The phone field's country picker for the Talk to Leo popup: the flag and code of the chosen country, and a
 * searchable list of every country. Flags are SVGs (country-flag-icons), not emoji: Windows shows emoji flags as two
 * letters. Countries and their codes come from libphonenumber-js, their names from the browser (Intl.DisplayNames).
 * Loaded with the popup only, the first time Talk to Leo is tapped.
 */

export interface Country {
  code: CountryCode;
  name: string;
  /** "+91" */
  dial: string;
}

type FlagComponent = (props: { className?: string; "aria-hidden"?: boolean }) => JSX.Element;
const FLAGS = Flags as unknown as Record<string, FlagComponent | undefined>;

let all: Country[] | null = null;

/** Every country, India first, then A–Z by name. */
export function countries(): Country[] {
  if (all) return all;
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    /* an old browser: codes instead of names */
  }
  all = getCountries()
    .map((code) => ({ code, name: names?.of(code) ?? code, dial: `+${getCountryCallingCode(code)}` }))
    .sort((a, b) => (a.code === "IN" ? -1 : b.code === "IN" ? 1 : a.name.localeCompare(b.name)));
  return all;
}

export const countryName = (code: CountryCode) => countries().find((c) => c.code === code)?.name ?? code;

/** A country's flag, or a blank one when there is no picture for it. */
export function Flag({ code }: { code: string }) {
  const F = FLAGS[code];
  return F ? <F className="cflag" aria-hidden /> : <span className="cflag cflag-none" aria-hidden="true" />;
}

/** Countries matching what was typed: a code ("+44", "44") by its start, a name by any part (name starts first). */
function search(list: Country[], query: string): Country[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const digits = q.replace(/[^\d]/g, "");
  if (/^\+?\d+$/.test(q)) return list.filter((c) => c.dial.slice(1).startsWith(digits));
  const starts: Country[] = [];
  const has: Country[] = [];
  for (const c of list) {
    const name = c.name.toLowerCase();
    if (name.startsWith(q) || c.code.toLowerCase() === q) starts.push(c);
    else if (name.includes(q)) has.push(c);
  }
  return [...starts, ...has];
}

export default function CountryPicker({
  value,
  onChange,
}: {
  value: CountryCode;
  onChange: (code: CountryCode) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  const current = countries().find((c) => c.code === value) ?? countries()[0];
  const shown = useMemo(() => search(countries(), query), [query]);

  const close = (focusButton: boolean) => {
    setOpen(false);
    setQuery("");
    if (focusButton) button.current?.focus();
  };
  const pick = (c: Country) => {
    onChange(c.code);
    close(true);
  };

  // opening: the search box gets the focus, with the chosen country lit up
  useEffect(() => {
    if (!open) return;
    setHi(Math.max(0, countries().findIndex((c) => c.code === value)));
    input.current?.focus();
    // a click outside closes the list
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // the lit-up row stays in view
  useEffect(() => {
    if (open) list.current?.children[hi]?.scrollIntoView({ block: "nearest" });
  }, [hi, open]);

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (!open) return;
    if (e.key === "Escape") {
      // closes only the list (the popup checks defaultPrevented)
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault(); // not the form's submit
      if (shown[hi]) pick(shown[hi]);
    }
  };

  return (
    <div className="ls-cc" ref={root} onKeyDown={onKey}>
      <button
        ref={button}
        type="button"
        className="ls-ccb"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country code: ${current.name} ${current.dial}`}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        <Flag code={current.code} />
        <span>{current.dial}</span>
        <svg className="ls-chev" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="ls-list">
          <input
            ref={input}
            className="ls-search"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-list`}
            aria-activedescendant={shown[hi] ? `${id}-${shown[hi].code}` : undefined}
            aria-label="Search country"
            placeholder="Search country or code"
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHi(0);
            }}
          />
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Countries">
            {shown.map((c, i) => (
              <li
                key={c.code}
                id={`${id}-${c.code}`}
                role="option"
                aria-selected={c.code === value}
                className={i === hi ? "hi" : undefined}
                onPointerMove={() => i !== hi && setHi(i)}
                onClick={() => pick(c)}
              >
                <Flag code={c.code} />
                <span className="ls-cn">{c.name}</span>
                <span className="ls-cd">{c.dial}</span>
              </li>
            ))}
            {shown.length === 0 && <li className="ls-none">No country found</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
