import { msg } from "../i18n/msg.ts";

// Leveled field badges. An event has one field; each real check-in counts toward that field.
// Art lives in public/badges/<folder>/<file>.svg (35 files: 7 fields x 5 levels).
export const BADGE_FIELDS = [
  { key: "web3", label: msg("Web3"), folder: "web3" },
  { key: "ai", label: msg("AI / Data"), folder: "ai-data" },
  { key: "cloud", label: msg("Cloud"), folder: "cloud" },
  { key: "security", label: msg("Security"), folder: "security" },
  { key: "web", label: msg("Web & Apps"), folder: "web-apps" },
  { key: "sustainability", label: msg("Green Tech"), folder: "green-tech" },
  { key: "fintech", label: msg("FinTech"), folder: "fintech" },
] as const;

export const BADGE_LEVELS = [
  { name: msg("Newbie"), file: "newbie", at: 1 },
  { name: msg("Explorer"), file: "explorer", at: 2 },
  { name: msg("Researcher"), file: "researcher", at: 4 },
  { name: msg("Veteran"), file: "veteran", at: 7 },
  { name: msg("Legend"), file: "legend", at: 12 },
] as const;

// Index of the highest level reached, or -1 if no check-ins yet.
export function levelIndex(count: number) {
  let idx = -1;
  BADGE_LEVELS.forEach((l, i) => { if (count >= l.at) idx = i; });
  return idx;
}

export function badgeSrc(folder: string, file: string) {
  return `/badges/${folder}/${file}.svg`;
}
