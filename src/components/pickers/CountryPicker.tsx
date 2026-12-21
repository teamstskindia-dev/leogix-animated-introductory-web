"use client";

import { useMemo, type JSX } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";
import SearchSelect, { type SelectOption } from "./SearchSelect";
import s from "./SearchSelect.module.css";

/**
 * A phone field's country picker (Talk to Leo, Contact us): the flag and code of the chosen country, and a searchable
 * list of every country. It sits inside the page's phone box, whose element must be position: relative (the list hangs
 * under the whole box). Flags are SVGs (country-flag-icons), not emoji: Windows shows emoji flags as two letters.
 * Countries and their codes come from libphonenumber-js, their names from the browser (Intl.DisplayNames).
 * Loaded with the popups only (next/dynamic), never with the first page load.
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
  return F ? <F className={s.flag} aria-hidden /> : <span className={`${s.flag} ${s.flagNone}`} aria-hidden="true" />;
}

/** Countries matching what was typed: a code ("+44", "44") by its start, a name by any part (name starts first). */
function search(list: SelectOption[], query: string): SelectOption[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  if (/^\+?\d+$/.test(q)) {
    const digits = q.replace(/\D/g, "");
    return list.filter((o) => o.hint?.slice(1).startsWith(digits));
  }
  const starts: SelectOption[] = [];
  const has: SelectOption[] = [];
  for (const o of list) {
    const name = o.label.toLowerCase();
    if (name.startsWith(q) || o.value.toLowerCase() === q) starts.push(o);
    else if (name.includes(q)) has.push(o);
  }
  return [...starts, ...has];
}

let options: SelectOption[] | null = null;
const countryOptions = () =>
  (options ??= countries().map((c) => ({ value: c.code, label: c.name, hint: c.dial, icon: <Flag code={c.code} /> })));

export default function CountryPicker({
  value,
  onChange,
}: {
  value: CountryCode;
  onChange: (code: CountryCode) => void;
}) {
  const list = useMemo(countryOptions, []);
  const current = countries().find((c) => c.code === value) ?? countries()[0];
  return (
    <SearchSelect
      look="inline"
      label="Country code"
      value={current.code}
      options={list}
      onChange={(v) => onChange(v as CountryCode)}
      search={search}
      searchPlaceholder="Search country or code"
      renderValue={() => (
        <>
          <Flag code={current.code} />
          <span>{current.dial}</span>
        </>
      )}
    />
  );
}
