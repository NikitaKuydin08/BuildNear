"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { deviceTokens } from "@/db/schema";
import { requireUserId } from "@/lib/session";

const TOKEN = /^[0-9a-f]{64,200}$/i;

// A phone belongs to whoever signed in on it last.
export async function saveDevice(token: string) {
  const userId = await requireUserId();
  if (!TOKEN.test(token)) return;
  await getDb()
    .insert(deviceTokens)
    .values({ token, userId })
    .onConflictDoUpdate({ target: deviceTokens.token, set: { userId, updatedAt: new Date() } });
}

// Runs on the sign-in screen, when nobody is signed in any more. Knowing the token is the proof that it is this phone.
export async function forgetDevice(token: string) {
  if (TOKEN.test(token)) await getDb().delete(deviceTokens).where(eq(deviceTokens.token, token));
}
