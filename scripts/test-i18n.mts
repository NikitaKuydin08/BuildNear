import { fill, makeT, matchLocale, type Dictionary } from "../src/i18n/core";

const ru: Dictionary = { "Say hello to {name}.": "Привет, {name}.", "{n} events": { one: "{n} событие", few: "{n} события", many: "{n} событий", other: "{n} события" } };
const t = makeT("ru", ru);
const en = makeT("en", {});
const events = (n: number) => t.n(n, "{n} event", "{n} events");

const cases: [string, unknown, unknown][] = [
  ["a translated text gets its values", t("Say hello to {name}.", { name: "Ann" }), "Привет, Ann."],
  ["a missing text falls back to English", t("Not translated {n}", { n: 2 }), "Not translated 2"],
  ["a value is never read as a template", fill("{a}", { a: "{b}", b: "x" }), "{b}"],
  ["names like toString are not translations", t("toString"), "toString"],
  ["English one", en.n(1, "{n} event", "{n} events"), "1 event"],
  ["English many", en.n(0, "{n} event", "{n} events"), "0 events"],
  ["Russian 1, 2, 5, 11, 21", [1, 2, 5, 11, 21].map(events).join(), "1 событие,2 события,5 событий,11 событий,21 событие"],
  ["the phone's language", matchLocale("th-TH,th;q=0.9,en;q=0.8"), "th"],
  ["the highest weight wins", matchLocale("en;q=0.3, ja;q=0.9"), "ja"],
  ["an unknown language takes the next one", matchLocale("sw,es;q=0.5"), "es"],
  ["a refused language is skipped", matchLocale("th;q=0,ru;q=0.1"), "ru"],
  ["no header", matchLocale(null), "en"],
];
let failed = 0;
for (const [name, got, want] of cases) {
  if (got !== want) failed++;
  console.log(got === want ? "PASS" : "FAIL", name, got === want ? "" : `| got ${got}, want ${want}`);
}
if (failed) process.exit(1);
