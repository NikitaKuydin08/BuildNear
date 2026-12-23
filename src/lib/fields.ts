import { msg } from "@/i18n/msg";

// The fields people can say they care about. `key` is what is stored in users.topics (lowercase, matched by scorePair).
// Colours are the same ones used for badges later.
export const FIELDS = [
  { key: "web3", label: msg("Web3 / Blockchain"), color: "#F2B705" },
  { key: "ai", label: msg("AI / Data"), color: "#8E5CF0" },
  { key: "cloud", label: msg("Cloud / DevOps"), color: "#2F8CF0" },
  { key: "security", label: msg("Security"), color: "#1F7A7A" },
  { key: "web", label: msg("Web & Apps"), color: "#F2761B" },
  { key: "sustainability", label: msg("Green tech"), color: "#3DAA4F" },
  { key: "mobile", label: msg("Mobile"), color: "#D6457E" },
  { key: "hardware", label: msg("Hardware / IoT"), color: "#8A6A4F" },
  { key: "games", label: msg("Games"), color: "#C2410C" },
  { key: "design", label: msg("Design / UX"), color: "#DB2777" },
  { key: "opensource", label: msg("Open source"), color: "#4B5563" },
  { key: "fintech", label: msg("Fintech"), color: "#0E7490" },
] as const;

export const FIELD_KEYS: string[] = FIELDS.map((f) => f.key);
