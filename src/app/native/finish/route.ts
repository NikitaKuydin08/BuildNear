import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { CALLBACK_SCHEME, CHALLENGE_RE, makeCode, sessionCookie } from "@/lib/native-handoff";

// Last step inside the system browser sheet: hand the session to the app, and leave no session behind in Safari.
export async function GET(req: NextRequest) {
  const challenge = req.nextUrl.searchParams.get("c") ?? "";
  if (!CHALLENGE_RE.test(challenge)) return new Response("Bad request", { status: 400 });

  const secure = isSecure(req);
  const token = await getToken({ req, secret: process.env.AUTH_SECRET, secureCookie: secure });
  if (!token?.uid) {
    return redirect(`/?next=${encodeURIComponent(`/native/finish?c=${challenge}`)}`);
  }
  const res = redirect(`${CALLBACK_SCHEME}://auth?code=${encodeURIComponent(await makeCode(token, challenge))}`);
  // Auth.js splits a large session over name.0, name.1, ...
  for (const { name } of req.cookies.getAll()) {
    if (name.startsWith(sessionCookie(secure))) res.headers.append("Set-Cookie", `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`);
  }
  return res;
}

const redirect = (to: string) => new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store" } });
const isSecure = (req: NextRequest) => (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol).startsWith("https");
