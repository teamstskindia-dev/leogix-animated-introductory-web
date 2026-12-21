"use client";

import { useMemo } from "react";
import type { Language } from "@/lib/languages";
import SearchSelect, { type SelectOption } from "./SearchSelect";

/**
 * A language field: a searchable list showing each language's English name and its own ("Tamil  தமிழ்"), found by
 * either. Its box is the page's own field class (className). The lists are in lib/languages.ts.
 */

export default function LanguagePicker({
  id,
  value,
  onChange,
  languages,
  className,
  invalid,
  label = "Language",
}: {
  id?: string;
  value: string | null;
  onChange: (code: string) => void;
  languages: (Language & { group?: string })[];
  /** the page's field class (the box) */
  className?: string;
  invalid?: boolean;
  label?: string;
}) {
  const options = useMemo<SelectOption[]>(
    () =>
      languages.map((l) => ({
        value: l.code,
        label: l.name,
        hint: l.native || undefined,
        keywords: l.native,
        group: l.group,
      })),
    [languages],
  );
  return (
    <SearchSelect
      look="field"
      id={id}
      className={className}
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      invalid={invalid}
      placeholder="Choose a language"
      searchPlaceholder="Search language"
    />
  );
}
