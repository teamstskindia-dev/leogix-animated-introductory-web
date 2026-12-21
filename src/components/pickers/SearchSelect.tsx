"use client";

import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import s from "./SearchSelect.module.css";

/**
 * A searchable dropdown: a button showing the choice, and a list with a search box. Used by CountryPicker and
 * LanguagePicker on both the homepage and the Sales page (its CSS is a module, so it works under either stylesheet).
 * Keyboard: ↑/↓, Enter, Esc. Esc closes only the list and marks the event (defaultPrevented), so a popup around it can
 * tell it apart from its own Esc. A click outside closes it.
 */

export interface SelectOption {
  value: string;
  label: string;
  /** Shown on the right of the row ("+91"). */
  hint?: string;
  /** Before the label (a flag). */
  icon?: ReactNode;
  /** Other words it is found by (a language's own name). */
  keywords?: string;
  /** A heading shown above the first option of each group, while nothing is searched. */
  group?: string;
}

/** Options matching what was typed: those starting with it first, then those containing it. */
export function defaultSearch(options: SelectOption[], query: string): SelectOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  const starts: SelectOption[] = [];
  const has: SelectOption[] = [];
  for (const o of options) {
    const words = `${o.label} ${o.keywords ?? ""} ${o.hint ?? ""}`.toLowerCase();
    if (o.label.toLowerCase().startsWith(q) || o.value.toLowerCase() === q) starts.push(o);
    else if (words.includes(q)) has.push(o);
  }
  return [...starts, ...has];
}

export interface SearchSelectProps {
  value: string | null;
  options: SelectOption[];
  onChange(value: string): void;
  /** What the button shows; default: the icon and label of the choice. */
  renderValue?(option: SelectOption | null): ReactNode;
  /** "inline": inside a bordered box (the phone field), the list as wide as that box; "field": a field of its own. */
  look: "inline" | "field";
  /** The page's field class for the "field" look (it gives the box). */
  className?: string;
  /** The button's name for screen readers, e.g. "Country code" (the choice is added). */
  label: string;
  /** For a <label htmlFor>: the button's id. */
  id?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  invalid?: boolean;
  search?(options: SelectOption[], query: string): SelectOption[];
}

export default function SearchSelect({
  value,
  options,
  onChange,
  renderValue,
  look,
  className,
  label,
  id,
  placeholder = "Choose…",
  searchPlaceholder = "Search",
  invalid,
  search = defaultSearch,
}: SearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const uid = useId();
  const optionId = (v: string) => `${uid}-o-${v}`;

  const current = options.find((o) => o.value === value) ?? null;
  const shown = useMemo(() => search(options, query), [search, options, query]);

  const close = (focusButton: boolean) => {
    setOpen(false);
    setQuery("");
    if (focusButton) button.current?.focus();
  };
  const pick = (o: SelectOption) => {
    onChange(o.value);
    close(true);
  };

  // opening: the search box gets the focus, with the current choice lit up; a click outside closes it
  useEffect(() => {
    if (!open) return;
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    input.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
    // only on opening: the lit row then follows the keys and the search
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // the lit-up row stays in view
  useEffect(() => {
    if (!open || !shown[hi]) return;
    document.getElementById(optionId(shown[hi].value))?.scrollIntoView({ block: "nearest" });
  }, [hi, open, shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    if (!open) {
      if (e.key === "ArrowDown" && e.target === button.current) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault(); // the popup around it checks this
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
    } else if (e.key === "Tab") {
      close(false);
    }
  };

  const grouped = !query.trim();

  return (
    <div className={`${s.root} ${look === "field" ? s.anchor : ""}`} ref={root} onKeyDown={onKey}>
      <button
        ref={button}
        id={id}
        type="button"
        className={`${s.trigger} ${look === "inline" ? s.inline : s.field} ${className ?? ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-label={`${label}: ${current ? `${current.label}${current.hint ? ` ${current.hint}` : ""}` : "not chosen"}`}
        onClick={() => (open ? close(false) : setOpen(true))}
      >
        {renderValue ? (
          renderValue(current)
        ) : current ? (
          <>
            {current.icon}
            <span className={s.value}>
              {current.label}
              {current.hint && <span className={s.valueHint}>{current.hint}</span>}
            </span>
          </>
        ) : (
          <span className={`${s.value} ${s.placeholder}`}>{placeholder}</span>
        )}
        <svg className={s.chev} width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className={s.panel}>
          <input
            ref={input}
            className={s.search}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-activedescendant={shown[hi] ? optionId(shown[hi].value) : undefined}
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHi(0);
            }}
          />
          <ul id={`${uid}-list`} className={s.list} role="listbox" aria-label={label}>
            {shown.map((o, i) => (
              <Fragment key={o.value}>
                {grouped && o.group && o.group !== shown[i - 1]?.group && (
                  <li className={s.group} role="presentation">
                    {o.group}
                  </li>
                )}
                <li
                  id={optionId(o.value)}
                  role="option"
                  aria-selected={o.value === value}
                  className={`${s.option} ${i === hi ? s.hi : ""}`}
                  onPointerMove={() => i !== hi && setHi(i)}
                  onClick={() => pick(o)}
                >
                  {o.icon}
                  <span className={s.label}>{o.label}</span>
                  {o.hint && <span className={s.hint}>{o.hint}</span>}
                </li>
              </Fragment>
            ))}
            {shown.length === 0 && <li className={s.none}>Nothing found</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
