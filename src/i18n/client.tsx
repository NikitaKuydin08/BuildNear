"use client";

import { createContext, Fragment, useContext, useEffect, useMemo } from "react";
import { DEFAULT_LOCALE, dateLocale, lookup, makeT, type Dictionary, type Locale, type Translate } from "./core";

const Context = createContext<{ t: Translate; dict: Dictionary }>({ t: makeT(DEFAULT_LOCALE, {}), dict: {} });

// Gets only the dictionary of the current language from the server, so nobody downloads the other languages.
export function LocaleContext({ locale, dict, children }: { locale: Locale; dict: Dictionary; children: React.ReactNode }) {
  const value = useMemo(() => ({ t: makeT(locale, dict), dict }), [locale, dict]);
  // <html> is outside this component, so its language is set here. The wrapper below is right from the first paint.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <Context value={value}>
      <div lang={locale} className="contents">{children}</div>
    </Context>
  );
}

// For client components that need a plain string (placeholders, aria-labels, errors).
export const useT = () => useContext(Context).t;

// Translated text on any screen, server or client: <T>Send introduction</T>.
// Values may be text or elements: <T values={{ name: <b>Ann</b> }}>{"Say hello to {name}."}</T>
// "\n" in the text is a line break, so each language can break its headline where it reads best.
export function T({ children, values }: { children: string; values?: Record<string, React.ReactNode> }) {
  const { dict } = useContext(Context);
  const parts = lookup(dict, children).split(/(\n|\{\w+\})/);
  return parts.map((part, i) => {
    if (part === "\n") return <br key={i} />;
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    return <Fragment key={i}>{name && values && name in values ? values[name] : part}</Fragment>;
  });
}

const WHEN = {
  full: [{ weekday: "short", day: "numeric", month: "short" }, { hour: "2-digit", minute: "2-digit" }],
  day: [{ day: "numeric" }],
  month: [{ month: "short" }],
} satisfies Record<string, Intl.DateTimeFormatOptions[]>;

// An event date in the reader's language, always in Bangkok time.
export function When({ at, show = "full" }: { at: Date; show?: keyof typeof WHEN }) {
  const { t } = useContext(Context);
  // Phones and the server may carry different versions of the date tables; the server's text is kept.
  return (
    <time dateTime={at.toISOString()} suppressHydrationWarning>
      {WHEN[show].map((o) => new Intl.DateTimeFormat(dateLocale(t.locale), { timeZone: "Asia/Bangkok", ...o }).format(at)).join(" · ")}
    </time>
  );
}
