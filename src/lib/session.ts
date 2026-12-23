import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isSuspended } from "@/lib/safety";

// Same-site relative paths only, so a forged "next" can't send people elsewhere.
export function safePath(v: unknown, fallback = "/people") {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") && !s.includes("\\") ? s : fallback;
}

// One lookup per request, however many components ask.
const suspended = cache(isSuspended);

// Call inside a component that sits behind <Suspense>.
// Signed out -> sign-in page, which returns here afterwards when `next` is given (e.g. from a QR scan).
export async function requireUserId(next?: string): Promise<string> {
  await connection();
  const session = await auth();
  if (!session?.user?.id) redirect(next ? `/?next=${encodeURIComponent(next)}` : "/");
  if (await suspended(session.user.id)) redirect("/suspended");
  return session.user.id;
}
