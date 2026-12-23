"use client";

import { useRef } from "react";
import { setLocale } from "@/i18n/actions";
import { useT } from "@/i18n/client";
import { LANGUAGES } from "@/i18n/core";

// Every language is listed under its own name, so you can find yours even when the app is in one you can't read.
export function LanguagePicker() {
  const t = useT();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={setLocale}>
      <select
        // A form action resets its fields when it finishes; the key rebuilds the select with the new language.
        key={t.locale}
        name="lang"
        defaultValue={t.locale}
        onChange={() => form.current?.requestSubmit()}
        aria-label={t("Language")}
        className="min-h-11 rounded-[12px] border border-line bg-soft px-3 text-ink"
      >
        {LANGUAGES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.name}</option>)}
      </select>
    </form>
  );
}
