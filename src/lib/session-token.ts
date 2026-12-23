import { getToken } from "next-auth/jwt";
import { headers } from "next/headers";

// Reads a secret that sign-in stored in the encrypted session cookie: the GitHub access token or Apple's refresh token.
// It never goes to the browser's JavaScript and is never written to the database.
export async function sessionToken(name: "ghToken" | "appleToken"): Promise<string | null> {
  const h = await headers();
  const secure = (h.get("x-forwarded-proto") ?? "http") === "https";
  const salt = secure ? "__Secure-authjs.session-token" : "authjs.session-token";
  const t = await getToken({ req: { headers: h }, secret: process.env.AUTH_SECRET, salt, secureCookie: secure });
  const v = t?.[name];
  return typeof v === "string" ? v : null;
}
