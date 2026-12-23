import { connection } from "next/server";

const BUNDLE_ID = "com.buildnear.app"; // same as capacitor.config.ts

// Tells iPhones that event links belong to the app, so scanning an event QR with the camera opens it when it is installed.
// APPLE_TEAM_ID is the 10-character team ID of the Apple developer account that publishes the app.
export async function GET() {
  await connection();
  const team = process.env.APPLE_TEAM_ID;
  if (!team) return new Response("Not configured", { status: 404 });
  return Response.json({
    applinks: { details: [{ appIDs: [`${team}.${BUNDLE_ID}`], components: [{ "/": "/events/*" }, { "/": "/people/*" }, { "/": "/inbox/*" }] }] },
  });
}
