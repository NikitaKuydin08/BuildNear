// A first filter for text other people will read (App Store guideline 1.2 asks for one). It catches slurs, threats and
// explicit sexual wording, not ordinary swearing: a wrong refusal annoys an honest person, and anything subtler is what
// "Report" is for. No imports, so it can be tested on its own (npm run test:filter).

// Whole words, after normalising. English, then Russian. Endings are listed so that "Scunthorpe" or "class" never match.
const WORDS = [
  "nigg(?:er|a)s?", "fagg?ots?", "kikes?", "trann(?:y|ies)", "retards?", "chinks?", "wetbacks?",
  "cunts?", "whores?", "sluts?", "blow ?jobs?", "hand ?jobs?", "dick ?pics?", "send nudes?", "nudes", "porno?", "rape(?:d|s)?", "rapists?",
  "kill yourself", "kys", "(?:i will|ill|gonna) (?:kill|rape) (?:you|u)",
  "пид[оа]р(?:ас)?(?:ы|а|ов)?", "хохол", "хохлы", "чурк[аи]", "шлюх[аиу]", "порно", "изнасилую", "убью тебя", "убей себя",
];
// Thai is written without spaces between words, so these match anywhere.
const ANYWHERE = ["เย็ด", "กะหรี่", "อีตัว", "ฆ่ามึง", "ข่มขืน"];

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };
const wordRe = new RegExp(`(?<![\\p{L}\\p{N}])(?:${WORDS.join("|")})(?![\\p{L}\\p{N}])`, "u");

function normalise(text: string) {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200b-\u200f\u2060\ufeff]/g, "") // invisible characters used to split a word
    .replace(/['’]/g, "")
    .replace(/(?<=\p{L})[013457@$](?=\p{L})/gu, (c) => LEET[c]) // only inside a word, so "5 apps" stays a number
    .replace(/[\s_.\-*]+/g, " ");
}

export function isObjectionable(...texts: (string | null | undefined)[]) {
  return texts.some((t) => {
    if (!t) return false;
    const n = normalise(t);
    return wordRe.test(n) || ANYWHERE.some((w) => n.includes(w));
  });
}
