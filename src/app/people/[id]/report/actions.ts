"use server";

import { and, eq, gt, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { blocks, reports } from "@/db/schema";
import { knows } from "@/lib/queries";
import { MAX_DETAILS, REASON_KEYS } from "@/lib/safety";
import { requireUserId } from "@/lib/session";

const UUID = /^[0-9a-f-]{36}$/i;
const MAX_PER_DAY = 20;

// "Report", "Report and block" and "Just block" share one form. The reported person is never told.
export async function reportOrBlock(formData: FormData) {
  const me = await requireUserId();
  const other = String(formData.get("userId") ?? "");
  if (!UUID.test(other) || other === me || !(await knows(me, other))) redirect("/people");

  const intent = String(formData.get("intent") ?? "");
  const wantsReport = intent === "report";
  const wantsBlock = intent === "block" || formData.get("alsoBlock") === "on";
  const db = getDb();

  if (wantsReport) {
    const reason = String(formData.get("reason") ?? "");
    if (!REASON_KEYS.includes(reason)) redirect(`/people/${other}/report?error=reason`);
    const [today] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(reports)
      .where(and(eq(reports.reporterId, me), gt(reports.createdAt, new Date(Date.now() - 86_400_000))));
    // Past the limit the report is not stored, but blocking still works.
    if ((today?.n ?? 0) < MAX_PER_DAY) {
      const details = String(formData.get("details") ?? "").trim().slice(0, MAX_DETAILS);
      await db.insert(reports).values({ reporterId: me, reportedId: other, reason, details });
    } else if (!wantsBlock) redirect(`/people/${other}/report?error=limit`);
  }
  if (wantsBlock) await db.insert(blocks).values({ blockerId: me, blockedId: other }).onConflictDoNothing();

  revalidatePath("/people");
  revalidatePath("/inbox");
  redirect(`/profile/blocked?done=${wantsReport ? (wantsBlock ? "both" : "reported") : "blocked"}`);
}

export async function unblock(formData: FormData) {
  const me = await requireUserId();
  const other = String(formData.get("userId") ?? "");
  if (UUID.test(other)) await getDb().delete(blocks).where(and(eq(blocks.blockerId, me), eq(blocks.blockedId, other)));
  revalidatePath("/people");
  revalidatePath("/inbox");
  redirect("/profile/blocked");
}
