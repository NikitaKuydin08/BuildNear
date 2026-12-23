import NextAuth from "next-auth";
import Apple from "next-auth/providers/apple";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { appleClientSecret, appleEnabled } from "@/lib/apple";
import { isObjectionable } from "@/lib/objectionable";

export { appleEnabled };

type GitHubProfile = {
  id: number;
  login: string;
  name?: string | null;
  avatar_url?: string | null;
};

type Repo = { language: string | null; topics?: string[]; fork: boolean };

// Builds a first guess of the user's stack and topics from their public repos.
// Failure is fine: the user can edit both on the profile page.
async function fetchStackFromGitHub(login: string, token?: string) {
  const url = `https://api.github.com/users/${encodeURIComponent(login)}/repos?per_page=100&sort=pushed&type=owner`;
  const headers = { Accept: "application/vnd.github+json" } as Record<string, string>;
  try {
    let res = await fetch(url, { headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers, cache: "no-store" });
    if (!res.ok && token) res = await fetch(url, { headers, cache: "no-store" });
    if (!res.ok) return { stack: [] as string[], topics: [] as string[] };

    const repos = ((await res.json()) as Repo[]).filter((r) => !r.fork);
    const langs = new Map<string, number>();
    const topics = new Map<string, number>();
    for (const r of repos) {
      if (r.language) langs.set(r.language, (langs.get(r.language) ?? 0) + 1);
      for (const t of r.topics ?? []) topics.set(t, (topics.get(t) ?? 0) + 1);
    }
    const top = (m: Map<string, number>, n: number) =>
      [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
    return { stack: top(langs, 6), topics: top(topics, 8) };
  } catch {
    return { stack: [] as string[], topics: [] as string[] };
  }
}

// Google sign-in stays off (no button, no provider) until both values are set.
export const googleEnabled = !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

// Only the name is asked for: no email scope. "select_account" lets people on a shared device pick the right account.
const google = Google({ authorization: { params: { scope: "openid profile", prompt: "select_account" } } });

// Only the name is asked for, as with Google. The getter makes Auth.js sign a fresh secret for every request.
const apple = Apple({
  clientId: process.env.AUTH_APPLE_ID,
  get clientSecret() {
    return appleClientSecret();
  },
  authorization: { params: { scope: "name", response_mode: "form_post" } },
  profile: (p) => ({ id: p.sub, name: appleName(p) }),
});

// Apple sends the name only the very first time someone signs in, and only if they agree to share it.
function appleName(profile: unknown) {
  const n = (profile as { user?: { name?: { firstName?: string; lastName?: string } } }).user?.name;
  return [n?.firstName, n?.lastName].filter(Boolean).join(" ");
}

// Apple returns from its site with a POST. Browsers leave "lax" cookies out of such a request, and without these three
// Auth.js could not check that the answer belongs to this browser, or remember where the person was going.
const crossSite = { options: { httpOnly: true, sameSite: "none", path: "/", secure: true } } as const;
const appleCookies = { state: crossSite, nonce: crossSite, callbackUrl: crossSite };

// First sign-in creates the user. Later ones only find it: the person edits their name in the app, so Google and Apple never overwrite it.
async function upsertUser(id: { googleId: string } | { appleId: string }, name?: string | null) {
  const clean = name?.replace(/\s+/g, " ").trim().slice(0, 60);
  const [row] = await getDb()
    .insert(users)
    .values({ ...id, name: clean && !isObjectionable(clean) ? clean : "Builder" })
    // A no-op update, so "returning" also gives the id of a row that already exists.
    .onConflictDoUpdate({ target: "googleId" in id ? users.googleId : users.appleId, set: id })
    .returning({ id: users.id });
  return row.id;
}

// AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET and AUTH_SECRET are read from the environment automatically.
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub, ...(appleEnabled ? [apple] : []), ...(googleEnabled ? [google] : [])],
  cookies: appleEnabled ? appleCookies : undefined,
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, account, profile }) {
      // Runs with `account` and `profile` only at sign-in: upsert the user, keep our own id in the token.
      if (account?.provider === "google" && profile?.sub) {
        token.uid = await upsertUser({ googleId: profile.sub }, profile.name);
      } else if (account?.provider === "apple" && profile?.sub) {
        token.uid = await upsertUser({ appleId: profile.sub }, appleName(profile));
        // Kept only in the encrypted session cookie, like the GitHub token below. Needed to end the link when the account is deleted.
        if (account.refresh_token) token.appleToken = account.refresh_token;
      } else if (account?.provider === "github" && profile) {
        const gh = profile as unknown as GitHubProfile;
        const db = getDb();
        const [row] = await db
          .insert(users)
          .values({
            githubId: String(gh.id),
            githubLogin: gh.login,
            name: gh.name ?? gh.login,
            avatarUrl: gh.avatar_url ?? null,
          })
          .onConflictDoUpdate({
            target: users.githubId,
            set: { githubLogin: gh.login, name: gh.name ?? gh.login, avatarUrl: gh.avatar_url ?? null },
          })
          .returning({ id: users.id });
        token.uid = row.id;
        // Kept only in the encrypted session cookie (never in our database), so the repo picker can read the user's repos.
        if (account.access_token) token.ghToken = account.access_token;

        // Only fill stack/topics when still empty, so manual edits are never overwritten.
        const guess = await fetchStackFromGitHub(gh.login, account.access_token);
        if (guess.stack.length > 0 || guess.topics.length > 0) {
          await db
            .update(users)
            .set({ stack: guess.stack, topics: guess.topics })
            .where(and(eq(users.id, row.id), sql`cardinality(${users.stack}) = 0`));
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});
