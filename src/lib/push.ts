import { createPrivateKey, sign } from "node:crypto";
import http2 from "node:http2";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { deviceTokens } from "@/db/schema";

// iPhone notifications, sent straight to Apple (APNs) over HTTP/2. Off until these are set:
//   APNS_KEY_P8 (contents of the .p8 key), APNS_KEY_ID, APPLE_TEAM_ID.
// Builds run from Xcode use Apple's test server: set APNS_HOST=https://api.sandbox.push.apple.com for those.
const TOPIC = "com.buildnear.app";

let cached: { jwt: string; at: number } | null = null;

// Apple wants the same signed token reused for 20 to 60 minutes.
function providerToken() {
  if (cached && Date.now() - cached.at < 40 * 60_000) return cached.jwt;
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = `${part({ alg: "ES256", kid: process.env.APNS_KEY_ID })}.${part({ iss: process.env.APPLE_TEAM_ID, iat: Math.floor(Date.now() / 1000) })}`;
  // Vercel keeps line breaks in a pasted key; "\n" typed as two characters is accepted as well.
  const key = createPrivateKey(process.env.APNS_KEY_P8!.replace(/\\n/g, "\n"));
  const jwt = `${body}.${sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
  cached = { jwt, at: Date.now() };
  return jwt;
}

function post(client: http2.ClientHttp2Session, token: string, payload: string) {
  return new Promise<{ status: number; reason: string }>((resolve, reject) => {
    const req = client.request({
      ":method": "POST",
      ":path": `/3/device/${token}`,
      authorization: `bearer ${providerToken()}`,
      "apns-topic": TOPIC,
      "apns-push-type": "alert",
      "apns-priority": "10",
    });
    let status = 0;
    let data = "";
    req.setTimeout(5000, () => req.close(http2.constants.NGHTTP2_CANCEL));
    req.on("response", (h) => { status = Number(h[":status"]); });
    req.on("data", (d) => { data += d; });
    req.on("end", () => resolve({ status, reason: data ? String(JSON.parse(data).reason ?? "") : "" }));
    req.on("error", reject);
    req.end(payload);
  });
}

// `path` is the screen that opens on tap. Message text is never included: it would show on a locked phone.
// Call it inside after(): it never throws and never delays the person who caused it.
export async function notify(userId: string, title: string, path: string) {
  if (!process.env.APNS_KEY_P8 || !process.env.APNS_KEY_ID || !process.env.APPLE_TEAM_ID) return;
  let client: http2.ClientHttp2Session | null = null;
  try {
    const db = getDb();
    const devices = await db.select({ token: deviceTokens.token }).from(deviceTokens).where(eq(deviceTokens.userId, userId));
    if (devices.length === 0) return;
    client = http2.connect(process.env.APNS_HOST ?? "https://api.push.apple.com");
    client.on("error", () => {}); // reported by each request below
    const payload = JSON.stringify({ aps: { alert: { title }, sound: "default" }, path });
    const c = client;
    const results = await Promise.allSettled(devices.map((d) => post(c, d.token, payload)));
    const dead: string[] = [];
    results.forEach((r, i) => {
      if (r.status === "rejected") return console.error("push failed:", r.reason instanceof Error ? r.reason.message : r.reason);
      if (r.value.status === 200) return;
      // The app was deleted from that phone.
      if (r.value.status === 410 || r.value.reason === "BadDeviceToken") dead.push(devices[i].token);
      else console.error("push refused:", r.value.status, r.value.reason);
    });
    if (dead.length > 0) await db.delete(deviceTokens).where(inArray(deviceTokens.token, dead));
  } catch (e) {
    console.error("push failed:", e instanceof Error ? e.message : e);
  } finally {
    client?.close();
  }
}
