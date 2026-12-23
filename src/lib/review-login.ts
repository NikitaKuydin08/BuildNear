import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { and, like, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { attendances, events, introRequests, messages, projects, users } from "@/db/schema";
import { WORLD_PREFIX } from "@/lib/test-world";

// The sign-in for Apple's reviewer. It is off (no link, no page) until REVIEW_LOGIN_PASSWORD is set in Vercel.
// The same user name and password go into App Store Connect, under "App Review Information".
export const REVIEW_USER = "reviewer";
const MIN_LENGTH = 16;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KEEP_DAYS = 30;

const password = () => process.env.REVIEW_LOGIN_PASSWORD?.trim() ?? "";
// A short password could be guessed, so it does not switch the sign-in on.
export const reviewLoginEnabled = () => password().length >= MIN_LENGTH;

// Hashes have equal length, which timingSafeEqual needs, and the time it takes says nothing about the password.
const hash = (s: string) => createHash("sha256").update(s).digest();
export function reviewLoginOk(user: string, pass: string) {
  return reviewLoginEnabled() && user.trim().toLowerCase() === REVIEW_USER && timingSafeEqual(hash(pass.trim()), hash(password()));
}

const PEOPLE = {
  maya: {
    name: "Maya Example", stack: ["Swift", "TypeScript"], topics: ["mobile", "design"], tags: ["quiet cafes"],
    meetPreference: "chat_first", workStatus: "employed", contactEmail: "maya@example.com",
  },
  leo: {
    name: "Leo Example", stack: ["Python", "C++"], topics: ["ai", "mobile"], tags: ["robotics"],
    meetPreference: "in_person", workStatus: "looking", contactEmail: "leo@example.com",
  },
  nina: {
    name: "Nina Example", stack: ["Go", "TypeScript"], topics: ["cloud", "opensource"], tags: ["board games"],
    meetPreference: "open", workStatus: "hiring", contactEmail: "nina@example.com",
  },
  omar: {
    name: "Omar Example", stack: ["C++", "Rust"], topics: ["games", "design"], tags: ["pixel art"],
    meetPreference: "chat_first", workStatus: null, contactEmail: "omar@example.com",
  },
} as const;

// A new world for every sign-in, so the reviewer can block people or delete the account and still start fresh next time.
// Returns the id of the reviewer's account.
export async function createTestWorld() {
  const db = getDb();
  const now = Date.now();
  const at = (ms: number) => new Date(now + ms);

  // Old worlds go first. Deleting the people and the events also deletes their check-ins, chats and reports.
  const old = at(-KEEP_DAYS * DAY);
  await db.delete(users).where(and(like(users.googleId, `${WORLD_PREFIX}%`), lt(users.createdAt, old)));
  await db.delete(events).where(and(like(events.slug, `${WORLD_PREFIX}%`), lt(events.createdAt, old)));

  const world = WORLD_PREFIX + randomBytes(8).toString("hex");
  const id = { me: randomUUID(), maya: randomUUID(), leo: randomUUID(), nina: randomUUID(), omar: randomUUID() };
  const [here, other] = [randomUUID(), randomUUID()];
  const [chat, waiting] = [randomUUID(), randomUUID()];
  const names = Object.keys(PEOPLE) as (keyof typeof PEOPLE)[];
  const venue = { startsAt: at(-HOUR), endsAt: at(KEEP_DAYS * DAY) };

  // One batch is one transaction: the reviewer gets the whole world or none of it.
  await db.batch([
    db.insert(users).values([
      { id: id.me, googleId: `${world}-me`, name: "App Reviewer", stack: ["Swift", "C++"], topics: ["mobile", "ai", "design"], meetPreference: "open" },
      ...names.map((n) => {
        const p = PEOPLE[n];
        return { ...p, id: id[n], googleId: `${world}-${n}`, stack: [...p.stack], topics: [...p.topics], tags: [...p.tags] };
      }),
    ]),
    db.insert(events).values([
      { id: here, slug: world, title: "Demo: Builders Evening", venue: "Sample Cafe, Bangkok", checkInCode: "WELCOME", field: "mobile", ...venue },
      { id: other, slug: `${world}-two`, title: "Demo: Weekend Hack", venue: "Sample Space, Bangkok", checkInCode: "HELLO", field: "ai", ...venue },
    ]),
    db.insert(attendances).values([
      { userId: id.me, eventId: here, checkedInAt: at(-10 * 60_000) },
      ...names.flatMap((n, i) => [here, other].map((eventId) => ({ userId: id[n], eventId, checkedInAt: at(-(20 + i * 5) * 60_000) }))),
    ]),
    db.insert(projects).values([
      { userId: id.maya, title: "Pocket Garden", description: "Reminds you to water your plants, with small drawings.", stack: ["Swift"], visibility: "private", featured: true },
      { userId: id.leo, title: "Desk Robot", description: "A little arm that sorts pens by colour.", stack: ["C++", "Python"], visibility: "private", featured: true },
    ]),
    db.insert(introRequests).values([
      { id: chat, fromUserId: id.maya, toUserId: id.me, eventId: here, message: "Hi! I also build for iPhone. Want to compare notes?", status: "accepted", createdAt: at(-9 * 60_000), respondedAt: at(-8 * 60_000) },
      { id: waiting, fromUserId: id.leo, toUserId: id.me, eventId: here, message: "Hello! I am at the table near the window. Would you like to see my robot?", createdAt: at(-5 * 60_000) },
    ]),
    db.insert(messages).values([
      { introId: chat, fromUserId: id.maya, body: "Nice to meet you! What are you working on?", createdAt: at(-7 * 60_000) },
      { introId: chat, fromUserId: id.me, body: "Testing apps today. Yours sounds fun.", createdAt: at(-6 * 60_000) },
      { introId: chat, fromUserId: id.maya, body: "I am by the coffee machine if you want to say hi.", createdAt: at(-4 * 60_000) },
    ]),
  ]);
  return id.me;
}
