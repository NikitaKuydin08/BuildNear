import type { Translate } from "@/i18n/core";
import { isTestAccount } from "@/lib/test-world";

// The small line under a person's own name: where their account comes from.
export const signedInWith = (t: Translate, u: { githubLogin: string | null; appleId: string | null; googleId: string | null }) =>
  isTestAccount(u) ? t("Demo account") : u.githubLogin ? `@${u.githubLogin} · ${t("From GitHub")}` : u.appleId ? t("Signed in with Apple") : t("Signed in with Google");
