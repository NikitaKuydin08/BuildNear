// The translation engine: pure functions, no React and no Next.js, so scripts and any screen can use it.
//
// The English text itself is the key. A screen says t("Send introduction"), and messages/th.json says what that is in Thai.
// A text nobody has translated yet is shown in English, so a new screen can never break or show a code like "intro.send".
import type { Message, Values } from "./msg";

export { msg, type Message, type Values } from "./msg";

// To add a language: create messages/<code>.json and add a line here. src/i18n/README.md explains how.
export const LANGUAGES = [
  { code: "en", name: "English", dates: "en-GB" },
  { code: "th", name: "ไทย", dates: "th-TH" },
  { code: "ru", name: "Русский", dates: "ru-RU" },
  { code: "ja", name: "日本語", dates: "ja-JP" },
  { code: "zh", name: "简体中文", dates: "zh-CN" },
  { code: "es", name: "Español", dates: "es-ES" },
] as const;

export type Locale = (typeof LANGUAGES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "lang";

// A counted text needs one form per plural category of the language: Thai has only "other", Russian has one/few/many/other.
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
export type Dictionary = Record<string, string | PluralForms>;
export const isLocale = (v: unknown): v is Locale => LANGUAGES.some((l) => l.code === v);
export const dateLocale = (locale: Locale) => LANGUAGES.find((l) => l.code === locale)!.dates;

// Only the language in use is loaded. English needs no file: its texts are the keys.
export async function loadDictionary(locale: Locale): Promise<Dictionary> {
  return locale === "en" ? {} : (await import(`./messages/${locale}.json`)).default;
}

export function fill(template: string, values?: Values) {
  return values ? template.replace(/\{(\w+)\}/g, (hole, name) => (name in values ? String(values[name]) : hole)) : template;
}

export function lookup(dict: Dictionary, text: string) {
  const found = Object.hasOwn(dict, text) ? dict[text] : undefined;
  return typeof found === "string" ? found : text;
}

export type Translate = {
  (text: string, values?: Values): string;
  // Counted texts: t.n(3, "{n} event", "{n} events"). The plural English form is the key in the dictionaries.
  n: (n: number, one: string, many: string, values?: Values) => string;
  // Several messages as sentences, e.g. the reasons of a match.
  all: (messages: Message[]) => string;
  locale: Locale;
};

export function makeT(locale: Locale, dict: Dictionary): Translate {
  const t = ((text: string, values?: Values) => fill(lookup(dict, text), values)) as Translate;
  t.n = (n, one, many, values) => {
    const found = Object.hasOwn(dict, many) ? dict[many] : undefined;
    const form = found === undefined ? (n === 1 ? one : many) : typeof found === "string" ? found : found[new Intl.PluralRules(locale).select(n)] ?? found.other;
    return fill(form, { n, ...values });
  };
  t.all = (messages) => messages.map((m) => t(m.text, m.values)).join(" ");
  t.locale = locale;
  return t;
}

// Picks the best supported language from the browser's Accept-Language header, e.g. "th-TH,th;q=0.9,en;q=0.8".
export function matchLocale(header: string | null | undefined): Locale {
  const wanted = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)?.[1]).find(Boolean);
      return { code: tag.toLowerCase().split("-")[0], q: q === undefined ? 1 : Number(q) };
    })
    .filter((w) => w.q > 0)
    .sort((a, b) => b.q - a.q);
  return wanted.map((w) => w.code).find(isLocale) ?? DEFAULT_LOCALE;
}
