import { createPrivateKey, sign } from "node:crypto";

// One key (.p8) from the Apple developer account signs both our notifications and Sign in with Apple. Off until all three are set.
export const appleKeySet = !!(process.env.APPLE_KEY_P8 && process.env.APPLE_KEY_ID && process.env.APPLE_TEAM_ID);

// Sign in with Apple also needs its "Services ID", the name Apple gives a website.
export const appleEnabled = appleKeySet && !!process.env.AUTH_APPLE_ID;

// A short text (JWT) signed with our key: it proves to Apple that a request comes from us.
export function appleJwt(claims: Record<string, unknown>) {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${part({ alg: "ES256", kid: process.env.APPLE_KEY_ID })}.${part({ iss: process.env.APPLE_TEAM_ID, iat: Math.floor(Date.now() / 1000), ...claims })}`;
  // Vercel keeps line breaks in a pasted key; "\\n" typed as two characters is accepted as well.
  const key = createPrivateKey(process.env.APPLE_KEY_P8!.replace(/\\n/g, "\n"));
  return `${body}.${sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

// Apple has no fixed client secret: we sign one ourselves. Making a new one each time means it never expires unnoticed.
export const appleClientSecret = () =>
  appleJwt({ aud: "https://appleid.apple.com", sub: process.env.AUTH_APPLE_ID, exp: Math.floor(Date.now() / 1000) + 10 * 60 });

// Apple asks apps to end the link when an account is deleted, so BuildNear also leaves the person's "Sign in with Apple" list.
// Never throws: a problem at Apple must not stop someone from deleting their data.
export async function revokeApple(refreshToken: string) {
  try {
    const res = await fetch("https://appleid.apple.com/auth/revoke", {
      method: "POST",
      body: new URLSearchParams({ client_id: process.env.AUTH_APPLE_ID!, client_secret: appleClientSecret(), token: refreshToken, token_type_hint: "refresh_token" }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("Apple revoke refused:", res.status, await res.text());
  } catch (e) {
    console.error("Apple revoke failed:", e instanceof Error ? e.message : e);
  }
}
