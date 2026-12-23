# Languages

## The idea

Translating an app is a lookup problem: one table per language, from a text to its translation. In C++ it would be a
`std::unordered_map<std::string, std::string>` for each language. The only real question is what the key is.

- **Invented keys** (`t("intro.send")`): short, but the code no longer says what is on the screen, and a missing entry shows a code to the user.
- **The English text as the key** (`t("Send introduction")`): this app uses it. The code stays readable, and a missing entry shows English.
  The price: when you change an English text, its translations no longer match and have to be redone. That is usually right anyway, because the meaning changed.

Three things make it more than a lookup:

- **Word order.** "People at Bangkok AI Night" can put the name elsewhere in another language. So a sentence is never glued together from pieces;
  it has a hole: `"People at {event}"`.
- **Plurals.** English has 2 forms, Thai has 1, Russian has 3 for whole numbers: 1 событие, 2 события, 5 событий, but 21 событие again. The rules come
  from the Unicode CLDR database, through the browser's own `Intl.PluralRules`.
- **Dates.** `Intl.DateTimeFormat` writes them in each language. Times stay in Bangkok time.

## How a text gets to the screen

1. The server picks the language: the `lang` cookie (your choice), else the phone's `Accept-Language` header, else English (`server.ts`).
2. `LocaleProvider` in the root layout loads that one table and gives it to the app.
3. Screens ask for texts:

| Where | How |
| --- | --- |
| Text on any screen | `<T>Send introduction</T>` |
| Text with a value | `<T values={{ event: title }}>{"People at {event}"}</T>` |
| A plain string on the server | `const t = await getT(); t("Write a message")` |
| A plain string in a client component | `const t = useT(); t("Write a message")` |
| A counted text | `t.n(count, "{n} event", "{n} events")` |
| A text stored now and shown later | `msg("Chat first")`, then `<T>{label}</T>` |

`getT()` reads the request, so it has to be behind `<Suspense>`. `<T>` works everywhere.

## Commands

- `npm run i18n` collects every text of the app into `messages/en.json` and lists what each language is missing. It also lists text that nobody wrapped yet.
- `npm run i18n:check` does the same without writing, and fails on real mistakes: a lost `{hole}`, a missing plural form, an old `en.json`.
- `npm run test:i18n` tests the engine.

## Add a language

1. Create `messages/<code>.json`, by hand or with a script (below).
2. Add one line to `LANGUAGES` in `core.ts`.
3. Run `npm run i18n:check`.

Arabic, Hebrew, Persian and Urdu are written from right to left. The screens are not ready for that yet, so those need layout work too.

## Translate with machine learning

`scripts/translate.py` translates `en.json` with an open model on your own computer. It needs no key and costs nothing.
Only the class `Model` knows about machine learning, so you can swap the model without touching the rest.

You can also write your own script in any language. This is the whole contract:

- Read `messages/en.json`. A value is a text, or `{ "one": …, "other": … }` for counted texts.
- Write `messages/<code>.json` with the same keys and translated values. Counted texts need every plural form of that language.
- Keep `{holes}` exactly as they are. `\n` is a line break in a headline and is optional.
- Leave out what you could not translate. The app shows it in English.

Two things to know before choosing a model:

- **Licence.** M2M100 is MIT, so an app that earns money may use its output. Meta's newer NLLB-200 is licensed for non-commercial use only.
- **Quality.** A trial run into Vietnamese kept every `{hole}` and most long sentences read well. Very short texts have no context, so the model guesses:
  "Saved." became "được tiết kiệm" (money that was saved). It also dropped "This cannot be undone." from the delete-account question.
  Treat the result as a draft and let someone who speaks the language read it before it goes live. Your corrections are safe: the script never changes an
  existing translation.
