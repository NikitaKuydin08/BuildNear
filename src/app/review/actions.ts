"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { sealSession, sessionCookie, SESSION_TTL_S } from "@/lib/native-handoff";
import { createTestWorld, reviewLoginOk } from "@/lib/review-login";

// The same session cookie as every other sign-in, so the rest of the app needs no special case.
export async function reviewSignIn(formData: FormData) {
  if (!reviewLoginOk(String(formData.get("user") ?? ""), String(formData.get("password") ?? ""))) {
    // Slows down guessing.
    await new Promise((r) => setTimeout(r, 1000));
    redirect("/review?error=1");
  }
  const uid = await createTestWorld();
  const secure = ((await headers()).get("x-forwarded-proto") ?? "http").startsWith("https");
  (await cookies()).set(sessionCookie(secure), await sealSession({ uid }, secure), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_TTL_S });
  redirect("/people");
}
