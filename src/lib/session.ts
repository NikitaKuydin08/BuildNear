import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { accountState } from "@/lib/safety";

// Same-site relative paths only, so a forged "next" can't send people elsewhere.
export function safePath(v: unknown, fallback = "/people") {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : fallback;
}

// One lookup per request, however many components ask.
const stateOf = cache(accountState);

// The session, but only when its account still exists. The sign-in page and requireUserId() must both use this:
// if they disagree about who is signed in, they send the person back and forth without end.
export async function currentAccount() {
  const id = (await auth())?.user?.id;
  if (!id) return null;
  const state = await stateOf(id);
  return state === "missing" ? null : { id, suspended: state === "suspended" };
}

// Call inside a component that sits behind <Suspense>.
// Signed out -> sign-in page, which returns here afterwards when `next` is given (e.g. from a QR scan).
export async function requireUserId(next?: string): Promise<string> {
  await connection();
  const me = await currentAccount();
  if (!me) redirect(next ? `/?next=${encodeURIComponent(next)}` : "/");
  if (me.suspended) redirect("/suspended");
  return me.id;
}
