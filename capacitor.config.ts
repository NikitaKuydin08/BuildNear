import type { CapacitorConfig } from "@capacitor/cli";

// The iPhone app is a native shell: it opens the live site in a web view and adds native sign-in, QR scanning,
// location and notifications (ios/App/App/*.swift, called from src/lib/native.ts).
// The address is baked into each build. Move to your own domain BEFORE the first App Store upload if you plan to have one.
const url = process.env.CAP_SERVER_URL ?? "https://buildnear-eight.vercel.app";

const config: CapacitorConfig = {
  appId: "com.buildnear.app", // permanent once the first build is uploaded
  appName: "BuildNear",
  webDir: "native-shell", // only the offline screen lives inside the app itself
  server: { url, errorPath: "offline.html", cleartext: url.startsWith("http://") },
  // The server uses this to leave out browser-only things, such as "Add to home screen".
  appendUserAgent: "BuildNearApp/1",
  backgroundColor: "#f6f7f9",
  ios: { contentInset: "never" },
  plugins: { PushNotifications: { presentationOptions: ["banner", "sound"] } },
};

export default config;
