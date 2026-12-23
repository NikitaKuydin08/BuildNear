// The small line under a person's own name: where their account comes from.
export const signedInWith = (u: { githubLogin: string | null; appleId: string | null }) =>
  u.githubLogin ? `@${u.githubLogin} · From GitHub` : `Signed in with ${u.appleId ? "Apple" : "Google"}`;
