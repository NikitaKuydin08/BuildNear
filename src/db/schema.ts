import { pgTable, uuid, text, timestamp, primaryKey, unique, doublePrecision, boolean, integer } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// Structured data lives here. The Living Brain stores judgments and reasons, not these rows.
export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  // How the person signs in: one column per provider (a new provider = one more nullable column), exactly one of them set. githubLogin comes with githubId.
  githubId: text("github_id").unique(),
  githubLogin: text("github_login"),
  // Google's "sub" claim: stable for life, unlike an email address. The email itself is not requested or stored.
  googleId: text("google_id").unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  stack: text("stack").array().notNull().default(sql`'{}'::text[]`),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  // 'in_person' | 'open' | 'chat_first'
  meetPreference: text("meet_preference").notNull().default("open"),
  // 'employed' | 'looking' | 'hiring' | null (optional, opt-in)
  workStatus: text("work_status"),
  // No longer used: badges used to be minted to this address. Kept so existing data is not dropped by db:push. Never shown to other users.
  walletAddress: text("wallet_address"),
  // Contacts the user chooses to share. Revealed only to someone whose intro request is accepted.
  telegram: text("telegram"),
  whatsapp: text("whatsapp"),
  linkedin: text("linkedin"),
  contactEmail: text("contact_email"),
  // Opt-in, coarse (rounded to ~1 km), latest position only. Ignored after 4 hours without a refresh.
  shareLocation: boolean("share_location").notNull().default(false),
  locationLat: doublePrecision("location_lat"),
  locationLon: doublePrecision("location_lon"),
  locationAt: timestamp("location_at", { withTimezone: true }),
  // Set when the user uploads a picture. The picture itself lives in user_photos, so it is not loaded with every profile query.
  photoAt: timestamp("photo_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const events = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  venue: text("venue").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  // Shown at the venue; entering it proves presence.
  checkInCode: text("check_in_code").notNull(),
  lumaUrl: text("luma_url"),
  // Venue-level location only (a public place, not a person). Optional; shows a small map on the event page.
  venueLat: doublePrecision("venue_lat"),
  venueLon: doublePrecision("venue_lon"),
  // Which badge field this event counts toward (key from BADGE_FIELDS). Null = no field badge.
  field: text("field"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// joinedAt = signed up for the event tab. checkedInAt = entered the venue code ("here now").
export const attendances = pgTable(
  "attendances",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    // Set when the person taps "I left". Hides "here now" without erasing proof of attendance (the badge needs checkedInAt).
    leftAt: timestamp("left_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

// One request per ordered pair. Contacts (the GitHub link) are revealed only when status = 'accepted'.
export const introRequests = pgTable(
  "intro_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fromUserId: uuid("from_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    toUserId: uuid("to_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "set null" }),
    message: text("message").notNull().default(""),
    // 'pending' | 'accepted' | 'declined'
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
  },
  (t) => [unique("intro_pair").on(t.fromUserId, t.toUserId)],
);

// No longer used: records of the old blockchain badges. Today's badges are worked out from attendances (see lib/badge-levels.ts
// and lib/special-badges.ts). Kept so existing rows are not dropped by db:push, and so "Download my data" stays complete.
export const badges = pgTable(
  "badges",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    eventId: uuid("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
    wallet: text("wallet").notNull(),
    txHash: text("tx_hash").notNull(),
    // Filled once the mint is confirmed on chain (the Transfer event carries it). Null while the transaction is still pending.
    tokenId: text("token_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

// Up to 3 per user; one is "featured" (the project they are proudest of) and shown on their card.
export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  stack: text("stack").array().notNull().default(sql`'{}'::text[]`),
  url: text("url"),
  // 'public' = backed by a public link (e.g. a public GitHub repo). 'private' = written by the user or a private repo: no link is shown.
  visibility: text("visibility").notNull().default("public"),
  featured: boolean("featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// One small square JPEG (about 320 px, base64) per user. Served only to signed-in users by /api/avatar/[id].
export const userPhotos = pgTable("user_photos", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  data: text("data").notNull(),
});

// Evidence for the admin evaluation panel: every time the Brain re-ranks someone's "For you" feed, one row per re-ranked person.
// plainRank = position before the Brain, finalRank = position the user saw. Ranks start at 1. brainMs = how long the Brain call took.
export const rankingLogs = pgTable("ranking_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  candidateId: uuid("candidate_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  eventId: uuid("event_id").references(() => events.id, { onDelete: "set null" }),
  plainRank: integer("plain_rank").notNull(),
  finalRank: integer("final_rank").notNull(),
  brainSimilarity: doublePrecision("brain_similarity"),
  brainMs: integer("brain_ms").notNull(),
  reason: text("reason").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Basic messaging: a short text thread between two people, only after an intro request was accepted.
// Messages are never sent to the Living Brain. They are deleted with the intro request or either account.
export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  introId: uuid("intro_id").notNull().references(() => introRequests.id, { onDelete: "cascade" }),
  fromUserId: uuid("from_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
