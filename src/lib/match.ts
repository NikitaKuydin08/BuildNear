import { msg, type Message } from "../i18n/msg.ts";

export type MeetPreference = "in_person" | "open" | "chat_first";
export type WorkStatus = "employed" | "looking" | "hiring" | null;
export type Relationship = "peers" | "complementary" | "cross_domain" | "low";

export type Person = {
  stack: string[];
  topics: string[];
  tags: string[];
  meetPreference: MeetPreference;
  workStatus: WorkStatus;
};

export type MatchResult = {
  score: number; // 0-100
  relationship: Relationship;
  action: "meet" | "chat";
  why: Message[]; // sentences, translated when they are shown
  // Counted in "3 people here match you": a shared interest, or one hires and the other is looking.
  // A shared tool alone is not enough: at a school where everyone writes C, everyone would match.
  matches: boolean;
  shared: string[]; // what you have in common, fields first
};

// The parts of a user row that matter for matching.
export function toPerson(u: { stack: string[]; topics: string[]; tags: string[]; meetPreference: string; workStatus: string | null }): Person {
  return {
    stack: u.stack,
    topics: u.topics,
    tags: u.tags,
    meetPreference: u.meetPreference as MeetPreference,
    workStatus: u.workStatus as WorkStatus,
  };
}

const norm = (xs: string[]) =>
  new Set(xs.map((x) => x.trim().toLowerCase()).filter(Boolean));
// Keeps the first list's original spelling (e.g. "TypeScript") for display.
const shared = (mine: string[], theirs: Set<string>) =>
  [...new Set(mine.map((x) => x.trim()).filter(Boolean))].filter((x) => theirs.has(x.toLowerCase()));
const pretty = (xs: string[]) => xs.slice(0, 3).join(", ");

// Plain, predictable score. The Living Brain agent later re-ranks the top few and rewrites "why".
export function scorePair(me: Person, other: Person): MatchResult {
  const sharedStack = shared(me.stack, norm(other.stack));
  const sharedField = shared([...me.topics, ...me.tags], norm([...other.topics, ...other.tags]));
  const sameStack = sharedStack.length > 0;
  const sameField = sharedField.length > 0;
  const values = { stack: pretty(sharedStack), field: pretty(sharedField) };

  let relationship: Relationship;
  let score: number;
  const reasons: Message[] = [];

  if (sameStack && sameField) {
    relationship = "peers";
    score = 70;
    reasons.push({ text: msg("You both use {stack} and care about {field}."), values });
  } else if (!sameStack && sameField) {
    relationship = "complementary";
    score = 80;
    reasons.push({ text: msg("Same field ({field}) with a different stack, a good pairing for a team."), values });
  } else if (sameStack && !sameField) {
    relationship = "cross_domain";
    score = 50;
    reasons.push({ text: msg("Same tools ({stack}) in a different field."), values });
  } else {
    relationship = "low";
    score = 10;
    reasons.push({ text: msg("Not much in common yet.") });
  }

  // More overlap, small bonus (max +15).
  const extra = Math.max(0, sharedStack.length + sharedField.length - (sameStack ? 1 : 0) - (sameField ? 1 : 0));
  score += Math.min(15, extra * 5);

  // Job intent: one is looking, the other is hiring.
  const jobMatch =
    (me.workStatus === "looking" && other.workStatus === "hiring") ||
    (me.workStatus === "hiring" && other.workStatus === "looking");
  if (jobMatch) {
    score += 15;
    reasons.push({ text: msg("One of you is hiring and the other is looking.") });
  }

  // Meeting preference: shapes the suggestion and the order. Never excludes anyone.
  let action: "meet" | "chat" = "meet";
  if (me.meetPreference === "chat_first" || other.meetPreference === "chat_first") {
    action = "chat";
    score -= 30;
    reasons.push({ text: msg("Better to chat first.") });
  } else if (me.meetPreference === "in_person" && other.meetPreference === "in_person") {
    score += 10;
    reasons.push({ text: msg("You both like meeting in person.") });
  }

  score = Math.max(0, Math.min(100, score));
  return { score, relationship, action, matches: sameField || jobMatch, shared: [...sharedField, ...sharedStack], why: reasons };
}
