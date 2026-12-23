import { and, eq, isNull, or, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { blocks, users } from "@/db/schema";
import { msg } from "@/i18n/msg";
import { sameWorld } from "@/lib/test-world";

// Reporting, blocking and suspension. Kept in one place so every list and every action follows the same rule.

export const REPORT_REASONS = [
  { key: "harassment", label: msg("Harassment, threats or bullying") },
  { key: "sexual", label: msg("Unwanted sexual content") },
  { key: "hate", label: msg("Hate speech") },
  { key: "spam", label: msg("Spam or a scam") },
  { key: "fake", label: msg("Fake profile or pretending to be someone") },
  { key: "minor", label: msg("Someone under 18") },
  { key: "other", label: msg("Something else") },
] as const;
export const REASON_KEYS: string[] = REPORT_REASONS.map((r) => r.key);
export const MAX_DETAILS = 500;

// A condition for any query that selects from `users`: leaves out suspended people, people I blocked or who blocked me,
// and everyone outside my world (test accounts and real people never meet, see lib/test-world.ts).
export function visibleTo(meId: string) {
  return and(
    isNull(users.suspendedAt),
    sameWorld(meId, users.googleId),
    sql`not exists (select 1 from ${blocks} where (${blocks.blockerId} = ${meId} and ${blocks.blockedId} = ${users.id}) or (${blocks.blockedId} = ${meId} and ${blocks.blockerId} = ${users.id}))`,
  );
}

// True when contact is not allowed between two people: a block in either direction, the other person is suspended,
// or one of them is a test account of another world.
export async function blockedWith(meId: string, otherId: string) {
  const db = getDb();
  const [[block], [other]] = await Promise.all([
    db
      .select({ by: blocks.blockerId })
      .from(blocks)
      .where(or(and(eq(blocks.blockerId, meId), eq(blocks.blockedId, otherId)), and(eq(blocks.blockerId, otherId), eq(blocks.blockedId, meId))))
      .limit(1),
    db.select({ at: users.suspendedAt, sameWorld: sql<boolean>`${sameWorld(meId, users.googleId)}` }).from(users).where(eq(users.id, otherId)).limit(1),
  ]);
  return !!block || !!other?.at || other?.sameWorld === false;
}

// Everyone I blocked and everyone who blocked me.
export async function blockedIds(meId: string) {
  const rows = await getDb()
    .select()
    .from(blocks)
    .where(or(eq(blocks.blockerId, meId), eq(blocks.blockedId, meId)));
  return new Set(rows.map((r) => (r.blockerId === meId ? r.blockedId : r.blockerId)));
}

// "missing": the session cookie is valid, but its account is gone (deleted on another device, or removed from the database).
export async function accountState(userId: string): Promise<"ok" | "suspended" | "missing"> {
  const [row] = await getDb().select({ at: users.suspendedAt }).from(users).where(eq(users.id, userId)).limit(1);
  return !row ? "missing" : row.at ? "suspended" : "ok";
}

export async function listBlocked(meId: string) {
  return getDb()
    .select({ id: users.id, name: users.name, photoAt: users.photoAt })
    .from(blocks)
    .innerJoin(users, eq(blocks.blockedId, users.id))
    .where(eq(blocks.blockerId, meId))
    .orderBy(users.name);
}
