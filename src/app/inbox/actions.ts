"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { RedirectType, redirect } from "next/navigation";
import { after } from "next/server";
import { getDb } from "@/db";
import { events, introRequests } from "@/db/schema";
import { recordConnection } from "@/lib/brain";
import { INTRO_MAX } from "@/lib/intro-draft";
import { isObjectionable } from "@/lib/objectionable";
import { notify } from "@/lib/push";
import { canConnect, getIntro, getUser } from "@/lib/queries";
import { blockedWith } from "@/lib/safety";
import { requireUserId } from "@/lib/session";

// Only accepted connections are remembered by the Brain (declines never). Runs after the response is sent.
function rememberConnection(req: { id: string; fromUserId: string; toUserId: string; eventId: string | null; message: string }) {
  after(async () => {
    const [a, b] = await Promise.all([getUser(req.fromUserId), getUser(req.toUserId)]);
    let title: string | null = null;
    if (req.eventId) {
      const [ev] = await getDb().select().from(events).where(eq(events.id, req.eventId)).limit(1);
      title = ev?.title ?? null;
    }
    if (a && b) await recordConnection(a, b, title, req.id, req.message);
  });
}

// Tells the other person on their phone, after the response is sent.
function tell(toUserId: string, fromUserId: string, what: (name: string) => string, path: string) {
  after(async () => {
    const from = await getUser(fromUserId);
    if (from) await notify(toUserId, what(from.name), path);
  });
}

// Only same-site relative paths, so a forged "back" field can't redirect elsewhere.
function safeBack(v: unknown) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : "/events";
}

// Send an intro request. Server-side rules (the UI is not trusted):
// - not to yourself, - only to someone who joined an event you joined, or who is nearby right now,
// - one request per pair; if they already asked you, this accepts theirs.
export async function sendIntro(formData: FormData) {
  const me = await requireUserId();
  const to = String(formData.get("toUserId") ?? "");
  const back = safeBack(formData.get("back"));
  const message = String(formData.get("message") ?? "").trim().slice(0, INTRO_MAX);

  if (!to || to === me) redirect(back);
  const { allowed, eventId } = await canConnect(me, to);
  if (!allowed) redirect(back);
  if (isObjectionable(message)) redirect(`/people/${to}/intro?error=words`);

  const db = getDb();
  const [reverse] = await db
    .select()
    .from(introRequests)
    .where(and(eq(introRequests.fromUserId, to), eq(introRequests.toUserId, me)))
    .limit(1);

  if (reverse) {
    if (reverse.status === "pending") {
      await db
        .update(introRequests)
        .set({ status: "accepted", respondedAt: new Date() })
        .where(eq(introRequests.id, reverse.id));
      // A mutual request is an accepted intro too, so the Brain must learn about it.
      rememberConnection(reverse);
      tell(to, me, (name) => `${name} said hello back. You’re connected.`, `/inbox/${reverse.id}`);
    }
  } else {
    const sent = await db.insert(introRequests).values({ fromUserId: me, toUserId: to, eventId, message }).onConflictDoNothing().returning({ id: introRequests.id });
    if (sent.length > 0) tell(to, me, (name) => `${name} wants to connect`, "/inbox");
  }

  revalidatePath("/inbox");
  // The sheet on the People deck has its own history entry; replacing it keeps Back to a single step.
  redirect(back, formData.get("replace") ? RedirectType.replace : RedirectType.push);
}

// The "Let's connect" sheet stays open with the note still in it when the words are not allowed, so it gets an answer instead of a redirect.
export async function sendIntroFromSheet(formData: FormData): Promise<"words" | void> {
  if (isObjectionable(String(formData.get("message") ?? ""))) return "words";
  await sendIntro(formData);
}

// Only the recipient can accept or decline.
export async function respondIntro(formData: FormData) {
  const me = await requireUserId();
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "accept" ? "accepted" : "declined";

  const req = await getIntro(id);
  if (!req || req.toUserId !== me || req.status !== "pending") redirect("/inbox");
  if (await blockedWith(me, req.fromUserId)) redirect("/inbox");

  await getDb().update(introRequests).set({ status: decision, respondedAt: new Date() }).where(eq(introRequests.id, id));

  // Only accepted connections are remembered by the Brain. Declines are never stored.
  if (decision === "accepted") {
    rememberConnection(req);
    tell(req.fromUserId, me, (name) => `${name} accepted your introduction`, `/inbox/${id}`);
  }
  revalidatePath("/inbox");
  redirect("/inbox");
}
