import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { isLocale, loadDictionary, LOCALE_COOKIE, makeT, matchLocale } from "./core";

// The language of this visitor: their own choice (cookie), else the phone's language, else English.
export const getLocale = cache(async () => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(chosen) ? chosen : matchLocale((await headers()).get("accept-language"));
});

// For server components and actions: const t = await getT().
// It reads the request, so call it only behind <Suspense> (where requireUserId is called). Anywhere else, use <T>.
export const getT = cache(async () => {
  const locale = await getLocale();
  return makeT(locale, await loadDictionary(locale));
});
