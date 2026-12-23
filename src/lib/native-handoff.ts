import { createHash } from "node:crypto";
import { decode, encode, type JWT } from "next-auth/jwt";

// Sign-in for the iPhone app. Google refuses to run inside an app's web view, so the app opens the normal sign-in page in a
// system browser sheet, which has its own cookies. This carries the finished session back into the app:
//   1. The app makes a random secret (verifier) and opens the sheet with only its SHA-256 (challenge).
//   2. After sign-in, /native/finish puts the session in an encrypted code, valid 60 s and tied to the challenge.
//   3. The app posts code + verifier to /native/session and gets its own session cookie.
// A stolen code is useless without the verifier, which never leaves the app (the same idea as OAuth's PKCE).

export const CALLBACK_SCHEME = "buildnear";
export const CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/; // base64url of 32 bytes
const SALT = "buildnear-native-handoff";
const CODE_TTL_S = 60;
export const SESSION_TTL_S = 30 * 24 * 60 * 60; // Auth.js default

const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return s;
};

export const challengeOf = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

export async function makeCode(session: JWT, challenge: string) {
  return encode({ token: { ...session, handoff: challenge }, secret: secret(), salt: SALT, maxAge: CODE_TTL_S });
}

// The session inside the code, or null when it is expired, forged or belongs to another device.
export async function openCode(code: string, verifier: string): Promise<JWT | null> {
  try {
    const token = await decode({ token: code, secret: secret(), salt: SALT });
    if (!token?.uid || !verifier || token.handoff !== challengeOf(verifier)) return null;
    const session: JWT = { ...token };
    for (const k of ["handoff", "iat", "exp", "jti"]) delete session[k];
    return session;
  } catch {
    return null;
  }
}

// Auth.js names its cookie by protocol and uses the name as the encryption salt.
export const sessionCookie = (secure: boolean) => (secure ? "__Secure-authjs.session-token" : "authjs.session-token");

export async function sealSession(session: JWT, secure: boolean) {
  return encode({ token: session, secret: secret(), salt: sessionCookie(secure), maxAge: SESSION_TTL_S });
}
