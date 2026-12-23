"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "./core";

// Remembers the chosen language for a year. Setting a cookie in an action also re-renders the page in the new language.
export async function setLocale(formData: FormData) {
  const lang = formData.get("lang");
  if (!isLocale(lang)) return;
  (await cookies()).set(LOCALE_COOKIE, lang, { maxAge: 365 * 24 * 3600, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production" });
}
