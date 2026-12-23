"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { reports, users } from "@/db/schema";
import { requireAdmin } from "@/lib/organizer";

const UUID = /^[0-9a-f-]{36}$/i;

export async function closeReport(formData: FormData) {
  await requireAdmin("/admin/reports");
  const id = String(formData.get("id") ?? "");
  if (UUID.test(id)) await getDb().update(reports).set({ resolvedAt: new Date() }).where(eq(reports.id, id));
  revalidatePath("/admin/reports");
}

// Suspending hides the person everywhere, stops sharing their location, and closes every open report about them.
export async function setSuspended(formData: FormData) {
  const me = await requireAdmin("/admin/reports");
  const userId = String(formData.get("userId") ?? "");
  if (!UUID.test(userId) || userId === me) return;
  const on = formData.get("on") === "1";
  const db = getDb();
  await db
    .update(users)
    .set(on ? { suspendedAt: new Date(), shareLocation: false, locationLat: null, locationLon: null, locationAt: null } : { suspendedAt: null })
    .where(eq(users.id, userId));
  if (on) await db.update(reports).set({ resolvedAt: new Date() }).where(and(eq(reports.reportedId, userId), isNull(reports.resolvedAt)));
  revalidatePath("/admin/reports");
}
