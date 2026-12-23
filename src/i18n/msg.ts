export type Values = Record<string, string | number>;

// A text with its values, not translated yet. Used where the language is not known (e.g. the matching score).
export type Message = { text: string; values?: Values };

// Marks a text for translation where it is written, when it is only translated later: const LABEL = msg("Chat first").
// `npm run i18n` collects the texts inside msg(), <T>, t() and t.n().
export const msg = (text: string) => text;
