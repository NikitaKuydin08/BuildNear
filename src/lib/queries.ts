import { and, asc, desc, eq, inArray, isNotNull, lt, ne, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { attendances, events, introRequests, messages, projects, users } from "@/db/schema";
import { contactLinks } from "@/lib/contacts";
import type { BadgeFacts } from "@/lib/special-badges";
import { distanceKm, isFresh, LOCATION_TTL_MS, NEARBY_KM } from "@/lib/presence";
import { blockedIds, blockedWith, visibleTo } from "@/lib/safety";
import { sameWorld } from "@/lib/test-world";

// `viewerId` is null for someone signed out. Demo events exist only for the test account they were made for, and it sees no real ones.
export async function getEventBySlug(slug: string, viewerId: string | null) {
  const [row] = await getDb().select().from(events).where(and(eq(events.slug, slug), sameWorld(viewerId, events.slug))).limit(1);
  return row ?? null;
}

export async function getAttendance(userId: string, eventId: string) {
  const [row] = await getDb()
    .select()
    .from(attendances)
    .where(and(eq(attendances.userId, userId), eq(attendances.eventId, eventId)))
    .limit(1);
  return row ?? null;
}

export async function getUser(userId: string) {
  const [row] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
  return row ?? null;
}

export async function listEventsFor(userId: string) {
  return getDb()
    .select({ event: events, joinedAt: attendances.joinedAt, checkedInAt: attendances.checkedInAt })
    .from(events)
    .leftJoin(attendances, and(eq(attendances.eventId, events.id), eq(attendances.userId, userId)))
    .where(sameWorld(userId, events.slug))
    .orderBy(asc(events.startsAt));
}

// Events I really checked in to, newest first. The home screen picks the one I am still at.
export async function activeEventsFor(userId: string) {
  return getDb()
    .select({ event: events, checkedInAt: attendances.checkedInAt, leftAt: attendances.leftAt })
    .from(attendances)
    .innerJoin(events, eq(attendances.eventId, events.id))
    .where(and(eq(attendances.userId, userId), isNotNull(attendances.checkedInAt)))
    .orderBy(desc(attendances.checkedInAt));
}

// Everyone who joined the event (except me), people who are checked in first.
export async function listAttendees(eventId: string, meId: string) {
  return getDb()
    .select({ user: users, checkedInAt: attendances.checkedInAt, leftAt: attendances.leftAt })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .where(and(eq(attendances.eventId, eventId), ne(attendances.userId, meId), visibleTo(meId)))
    .orderBy(sql`${attendances.checkedInAt} desc nulls last`, desc(attendances.joinedAt));
}

// Do two users share at least one event? Intro requests are only allowed between people who do.
export async function shareEvent(a: string, b: string) {
  const db = getDb();
  const mine = await db.select({ e: attendances.eventId }).from(attendances).where(eq(attendances.userId, a));
  if (mine.length === 0) return null;
  const [row] = await db
    .select({ e: attendances.eventId })
    .from(attendances)
    .where(and(eq(attendances.userId, b), inArray(attendances.eventId, mine.map((m) => m.e))))
    .limit(1);
  return row?.e ?? null;
}

export type IntroState = { id: string; direction: "sent" | "received"; status: string };

// Map of otherUserId -> state of the request between me and them (either direction).
export async function introStatesFor(meId: string, otherIds: string[]) {
  const out = new Map<string, IntroState>();
  if (otherIds.length === 0) return out;
  const rows = await getDb()
    .select()
    .from(introRequests)
    .where(
      or(
        and(eq(introRequests.fromUserId, meId), inArray(introRequests.toUserId, otherIds)),
        and(eq(introRequests.toUserId, meId), inArray(introRequests.fromUserId, otherIds)),
      ),
    );
  const hidden = await blockedIds(meId);
  for (const r of rows) {
    if (hidden.has(r.fromUserId) || hidden.has(r.toUserId)) continue;
    const sent = r.fromUserId === meId;
    out.set(sent ? r.toUserId : r.fromUserId, { id: r.id, direction: sent ? "sent" : "received", status: r.status });
  }
  return out;
}

export async function getIntro(id: string) {
  const [row] = await getDb().select().from(introRequests).where(eq(introRequests.id, id)).limit(1);
  return row ?? null;
}

// Everything in my inbox. githubLogin is selected only for accepted rows (the reveal).
export async function listInbox(meId: string) {
  const rows = await getDb()
    .select({ req: introRequests, from: users })
    .from(introRequests)
    .innerJoin(users, eq(introRequests.fromUserId, users.id))
    .where(and(eq(introRequests.toUserId, meId), visibleTo(meId)))
    .orderBy(desc(introRequests.createdAt));
  const out = await getDb()
    .select({ req: introRequests, to: users })
    .from(introRequests)
    .innerJoin(users, eq(introRequests.toUserId, users.id))
    .where(and(eq(introRequests.fromUserId, meId), visibleTo(meId)))
    .orderBy(desc(introRequests.createdAt));
  // The reveal: GitHub link and contacts are included only when the request was accepted.
  const reveal = (accepted: boolean, u: typeof users.$inferSelect) =>
    accepted ? { login: u.githubLogin, links: contactLinks(u) } : null;
  return {
    incoming: rows.map((r) => ({
      id: r.req.id,
      status: r.req.status,
      message: r.req.message,
      name: r.from.name,
      stack: r.from.stack,
      userId: r.from.id,
      photoAt: r.from.photoAt,
      eventId: r.req.eventId,
      at: r.req.respondedAt ?? r.req.createdAt,
      contact: reveal(r.req.status === "accepted", r.from),
    })),
    outgoing: out.map((r) => ({
      id: r.req.id,
      status: r.req.status,
      message: r.req.message,
      name: r.to.name,
      stack: r.to.stack,
      userId: r.to.id,
      photoAt: r.to.photoAt,
      eventId: r.req.eventId,
      at: r.req.respondedAt ?? r.req.createdAt,
      contact: reveal(r.req.status === "accepted", r.to),
    })),
  };
}

// Events a person really checked in to, newest first. Shown under their badges.
export async function attendedEvents(userId: string) {
  return getDb()
    .select({ id: events.id, slug: events.slug, title: events.title, startsAt: events.startsAt })
    .from(attendances)
    .innerJoin(events, eq(attendances.eventId, events.id))
    .where(and(eq(attendances.userId, userId), isNotNull(attendances.checkedInAt)))
    .orderBy(desc(events.startsAt));
}

// The counts the special badges are worked out from (see lib/special-badges.ts).
export async function badgeFacts(userId: string): Promise<BadgeFacts> {
  const db = getDb();
  const [[seen], [met], [proud]] = await Promise.all([
    db
      .select({ events: sql<number>`count(*)::int`, fields: sql<number>`count(distinct ${events.field})::int` })
      .from(attendances)
      .innerJoin(events, eq(attendances.eventId, events.id))
      .where(and(eq(attendances.userId, userId), isNotNull(attendances.checkedInAt))),
    // Two people can have a request in each direction, so count people, not requests.
    db
      .select({ n: sql<number>`count(distinct case when ${introRequests.fromUserId} = ${userId} then ${introRequests.toUserId} else ${introRequests.fromUserId} end)::int` })
      .from(introRequests)
      .where(and(eq(introRequests.status, "accepted"), or(eq(introRequests.fromUserId, userId), eq(introRequests.toUserId, userId)))),
    db.select({ n: sql<number>`count(*)::int` }).from(projects).where(and(eq(projects.userId, userId), eq(projects.featured, true))),
  ]);
  return { events: Number(seen.events), fields: Number(seen.fields), connections: Number(met.n), proudest: Number(proud.n) > 0 };
}

// Events a person really checked in to, grouped by the event's field. Drives the leveled field badges.
export async function fieldProgress(userId: string) {
  const rows = await getDb()
    .select({ field: events.field, n: sql<number>`count(distinct ${attendances.eventId})::int` })
    .from(attendances)
    .innerJoin(events, eq(attendances.eventId, events.id))
    .where(and(eq(attendances.userId, userId), isNotNull(attendances.checkedInAt), isNotNull(events.field)))
    .groupBy(events.field);
  return rows.map((r) => ({ field: r.field as string, count: Number(r.n) }));
}

// ---- Projects ----
export async function listProjects(userId: string) {
  return getDb().select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.featured), asc(projects.createdAt));
}

export type FeaturedProject = { title: string; description: string; url: string | null; visibility: string };

// The "proudest project" for a set of people, shown on their cards.
export async function featuredFor(userIds: string[]) {
  const out = new Map<string, FeaturedProject>();
  if (userIds.length === 0) return out;
  const rows = await getDb()
    .select()
    .from(projects)
    .where(and(inArray(projects.userId, userIds), eq(projects.featured, true)));
  for (const r of rows) out.set(r.userId, { title: r.title, description: r.description, url: r.url, visibility: r.visibility });
  return out;
}

// User + featured project, in the shape the Brain note needs.
export async function getBrainUser(userId: string) {
  const u = await getUser(userId);
  if (!u) return null;
  const f = (await featuredFor([userId])).get(userId) ?? null;
  return { ...u, project: f ? { title: f.title, description: f.description } : null };
}

// ---- Nearby ----
// Positions older than the time limit are erased from the database, not just ignored ("auto-expiring").
// Runs whenever someone loads a screen that uses locations, so there is no scheduler to maintain.
export async function purgeExpiredLocations() {
  const cutoff = new Date(Date.now() - LOCATION_TTL_MS);
  await getDb()
    .update(users)
    .set({ locationLat: null, locationLon: null, locationAt: null })
    .where(and(isNotNull(users.locationAt), lt(users.locationAt, cutoff)));
}

// Opted-in people with a fresh position within NEARBY_KM of me, closest first. Coordinates never leave the server.
export async function nearbyPeople(me: { id: string; locationLat: number | null; locationLon: number | null }) {
  await purgeExpiredLocations();
  if (me.locationLat === null || me.locationLon === null) return [];
  const rows = await getDb()
    .select()
    .from(users)
    .where(and(ne(users.id, me.id), eq(users.shareLocation, true), visibleTo(me.id)));
  return rows
    .filter((u) => u.locationLat !== null && u.locationLon !== null && isFresh(u.locationAt))
    .map((u) => ({ user: u, km: distanceKm(me.locationLat!, me.locationLon!, u.locationLat!, u.locationLon!) }))
    .filter((x) => x.km <= NEARBY_KM)
    .sort((a, b) => a.km - b.km);
}

// Have these two people met in the app: same event, both nearby, or an intro in either direction? Ignores blocks on purpose:
// it decides whom you may report or block.
export async function knows(meId: string, otherId: string) {
  if ((await inSameCircle(meId, otherId)).allowed) return true;
  const [row] = await getDb()
    .select({ id: introRequests.id })
    .from(introRequests)
    .where(or(and(eq(introRequests.fromUserId, meId), eq(introRequests.toUserId, otherId)), and(eq(introRequests.fromUserId, otherId), eq(introRequests.toUserId, meId))))
    .limit(1);
  return !!row;
}

// Intro requests are allowed between people who share an event, or who are both nearby right now.
export async function canConnect(meId: string, otherId: string) {
  if (await blockedWith(meId, otherId)) return { allowed: false, eventId: null };
  return inSameCircle(meId, otherId);
}

async function inSameCircle(meId: string, otherId: string) {
  const eventId = await shareEvent(meId, otherId);
  if (eventId) return { allowed: true, eventId };
  const [a, b] = await Promise.all([getUser(meId), getUser(otherId)]);
  if (!a || !b) return { allowed: false, eventId: null };
  const bothFresh =
    a.shareLocation && b.shareLocation && isFresh(a.locationAt) && isFresh(b.locationAt) &&
    a.locationLat !== null && a.locationLon !== null && b.locationLat !== null && b.locationLon !== null;
  const near = bothFresh && distanceKm(a.locationLat!, a.locationLon!, b.locationLat!, b.locationLon!) <= NEARBY_KM;
  return { allowed: !!near, eventId: null };
}

// People who checked in to any event I also checked in to (never strangers), with the event titles they share with me.
// Same visibility circle as an event page, just across all of my events.
export async function coAttendeesAcrossEvents(meId: string) {
  const db = getDb();
  const mine = await db
    .select({ e: attendances.eventId })
    .from(attendances)
    .where(and(eq(attendances.userId, meId), isNotNull(attendances.checkedInAt)));
  if (mine.length === 0) return [];
  const rows = await db
    .select({ user: users, title: events.title, at: attendances.checkedInAt })
    .from(attendances)
    .innerJoin(users, eq(attendances.userId, users.id))
    .innerJoin(events, eq(attendances.eventId, events.id))
    .where(and(inArray(attendances.eventId, mine.map((m) => m.e)), ne(attendances.userId, meId), isNotNull(attendances.checkedInAt), visibleTo(meId)))
    .orderBy(desc(attendances.checkedInAt));
  const byUser = new Map<string, { user: (typeof rows)[number]["user"]; titles: string[] }>();
  for (const r of rows) {
    const cur = byUser.get(r.user.id) ?? { user: r.user, titles: [] };
    if (!cur.titles.includes(r.title)) cur.titles.push(r.title);
    byUser.set(r.user.id, cur);
  }
  return [...byUser.values()];
}

// ---- Screen helpers for the redesign ----

// How many people joined an event, and how many are checked in right now (not marked as left).
export async function eventCounts(eventId: string) {
  const [row] = await getDb()
    .select({
      joined: sql<number>`count(*)::int`,
      here: sql<number>`count(*) filter (where ${attendances.checkedInAt} is not null and (${attendances.leftAt} is null or ${attendances.leftAt} < ${attendances.checkedInAt}))::int`,
    })
    .from(attendances)
    .where(eq(attendances.eventId, eventId));
  return { joined: Number(row?.joined ?? 0), here: Number(row?.here ?? 0) };
}

// The newest message of each conversation, for the connection list preview.
export async function lastMessages(introIds: string[]) {
  const out = new Map<string, { body: string; fromUserId: string; createdAt: Date }>();
  if (introIds.length === 0) return out;
  const rows = await getDb()
    .selectDistinctOn([messages.introId], { introId: messages.introId, body: messages.body, fromUserId: messages.fromUserId, createdAt: messages.createdAt })
    .from(messages)
    .where(inArray(messages.introId, introIds))
    .orderBy(messages.introId, desc(messages.createdAt));
  for (const r of rows) out.set(r.introId, { body: r.body, fromUserId: r.fromUserId, createdAt: r.createdAt });
  return out;
}

export async function eventTitles(ids: string[]) {
  const out = new Map<string, string>();
  const uniq = [...new Set(ids)];
  if (uniq.length === 0) return out;
  const rows = await getDb().select({ id: events.id, title: events.title }).from(events).where(inArray(events.id, uniq));
  for (const r of rows) out.set(r.id, r.title);
  return out;
}
