import type { Translate } from "@/i18n/core";

// The small line under a person's own name: where their account comes from.
export const signedInWith = (t: Translate, u: { githubLogin: string | null; appleId: string | null }) =>
  u.githubLogin ? `@${u.githubLogin} · ${t("From GitHub")}` : u.appleId ? t("Signed in with Apple") : t("Signed in with Google");
