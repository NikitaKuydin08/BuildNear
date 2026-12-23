import { sql, type SQLWrapper } from "drizzle-orm";
import { users } from "@/db/schema";

// Apple's reviewer signs in with a password and gets a small made-up world: an account, a few people and two events
// (created in lib/review-login.ts). Real people and test worlds must never see each other, and two test worlds must not either.
//
// Everything in a test world carries its key: an account in users.google_id (real Google numbers contain only digits),
// an event at the start of its slug. A key looks like "demo-review-0123456789abcdef".
export const WORLD_PREFIX = "demo-review-";
const WORLD_RE = "^demo-review-[0-9a-f]{16}";

export const isTestAccount = (u: { googleId?: string | null }) => !!u.googleId?.startsWith(WORLD_PREFIX);

// Which world a row belongs to. The empty text is the real one.
const worldIn = (column: SQLWrapper) => sql`coalesce(substring(${column} from ${sql.raw(`'${WORLD_RE}'`)}), '')`;

export const isReal = (column: SQLWrapper) => sql`${worldIn(column)} = ''`;

// A condition for users.google_id or events.slug: the row is in the same world as this person. Nobody (signed out) counts as real.
export function sameWorld(meId: string | null, column: SQLWrapper) {
  if (!meId) return isReal(column);
  return sql`${worldIn(column)} = (select coalesce(substring(viewer.google_id from ${sql.raw(`'${WORLD_RE}'`)}), '') from ${users} viewer where viewer.id = ${meId})`;
}
