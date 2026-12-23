import { NextResponse, type NextRequest } from "next/server";
import { openCode, sealSession, sessionCookie, SESSION_TTL_S } from "@/lib/native-handoff";

// Called from the app's own web view with the code from /native/finish and the secret it kept.
export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { code?: unknown; verifier?: unknown } | null;
  const session = typeof body?.code === "string" && typeof body.verifier === "string" ? await openCode(body.code, body.verifier) : null;
  if (!session) return NextResponse.json({ ok: false }, { status: 400 });

  const secure = (req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol).startsWith("https");
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(sessionCookie(secure), await sealSession(session, secure), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: SESSION_TTL_S });
  return res;
}
