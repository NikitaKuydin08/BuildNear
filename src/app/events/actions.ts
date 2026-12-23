"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getDb } from "@/db";
import { attendances, users } from "@/db/schema";
import { FIELD_KEYS } from "@/lib/fields";
import { parseList } from "@/lib/parse-list";
import { verifyToken } from "@/lib/qr-token";
import { recordCheckIn, syncProfile } from "@/lib/brain";
import { getBrainUser, getEventBySlug } from "@/lib/queries";
import { saveName } from "@/lib/save-name";
import { requireUserId } from "@/lib/session";

// Entering the venue code proves presence: valid only during the event window (2 h early to the end).
export async function checkIn(formData: FormData) {
  const userId = await requireUserId();
  const slug = String(formData.get("slug") ?? "");
  const code = String(formData.get("code") ?? "").trim().toLowerCase();
  const token = String(formData.get("token") ?? "").trim();
  const event = await getEventBySlug(slug, userId);
  if (!event) redirect("/events");

  const now = Date.now();
  const opens = event.startsAt.getTime() - 2 * 60 * 60 * 1000;
  if (now < opens || now > event.endsAt.getTime()) redirect(`/events/${slug}?error=window`);
  // A live QR token (rotating) or the venue code typed by hand both prove presence.
  const tokenOk = token !== "" && verifyToken(event.id, token);
  const codeOk = code !== "" && code === event.checkInCode.trim().toLowerCase();
  if (!tokenOk && !codeOk) redirect(`/events/${slug}?error=code`);

  const db = getDb();
  // "I want to explore" from the review screen (Figma 02) is saved as the profile's interests (tags).
  if (formData.has("explore")) {
    const tags = parseList(formData.get("explore"));
    // The Brain question is on the same screen, only for people who have not agreed yet. Not ticking it changes nothing.
    const agreed = formData.get("aiConsent") === "on" ? { aiConsent: true } : {};
    await db.update(users).set({ tags, ...agreed }).where(eq(users.id, userId));
  }
  // Shown only to people without GitHub who have no profile yet.
  if (formData.has("stack")) {
    await saveName(userId, formData.get("name"));
    const topics = formData.getAll("field").map(String).filter((k) => FIELD_KEYS.includes(k));
    await db.update(users).set({ stack: parseList(formData.get("stack")), topics }).where(eq(users.id, userId));
  }
  await db.insert(attendances).values({ userId, eventId: event.id }).onConflictDoNothing();
  await db
    .update(attendances)
    .set({ checkedInAt: new Date(), leftAt: null })
    .where(and(eq(attendances.userId, userId), eq(attendances.eventId, event.id)));

  // Make sure the Brain knows this person before others look for matches (deduplicated by profile hash).
  after(async () => {
    const u = await getBrainUser(userId);
    if (u) {
      await syncProfile(u);
      await recordCheckIn(u, event.title, event.id);
    }
  });
  revalidatePath("/people");
  revalidatePath(`/events/${slug}`);
  redirect(`/events/${slug}/welcome`);
}

// Join the event tab ahead of time (flow step 3). Joining does not prove presence: only the venue check-in does that.
export async function joinEvent(formData: FormData) {
  const userId = await requireUserId();
  const slug = String(formData.get("slug") ?? "");
  const event = await getEventBySlug(slug, userId);
  if (!event) redirect("/events");
  // Joining is for events that have not ended yet.
  if (Date.now() > event.endsAt.getTime()) redirect(`/events/${slug}?error=window`);
  await getDb().insert(attendances).values({ userId, eventId: event.id }).onConflictDoNothing();
  revalidatePath("/events");
  revalidatePath(`/events/${slug}`);
  redirect(`/events/${slug}`);
}

// "I left": stop showing as here now. Your check-in (and so your badges) stays.
export async function leaveEvent(formData: FormData) {
  const userId = await requireUserId();
  const slug = String(formData.get("slug") ?? "");
  const event = await getEventBySlug(slug, userId);
  if (!event) redirect("/events");
  await getDb()
    .update(attendances)
    .set({ leftAt: new Date() })
    .where(and(eq(attendances.userId, userId), eq(attendances.eventId, event.id)));
  revalidatePath(`/events/${slug}`);
  revalidatePath("/people");
  redirect(`/events/${slug}/visibility`);
}
