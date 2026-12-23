import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { isObjectionable } from "@/lib/objectionable";

// Only for people without GitHub: a GitHub name is refreshed from GitHub at every sign-in.
export async function saveName(userId: string, value: FormDataEntryValue | null) {
  const name = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
  if (name && !isObjectionable(name)) await getDb().update(users).set({ name }).where(and(eq(users.id, userId), isNull(users.githubId)));
}
