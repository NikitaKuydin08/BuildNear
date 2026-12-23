"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { saveDevice } from "@/app/device/actions";
import { isNative, pushToken } from "@/lib/native";

// Only same-site paths, whoever sent the link.
function pathOf(url: string) {
  try {
    const u = new URL(url);
    return u.origin === window.location.origin ? u.pathname + u.search : null;
  } catch {
    return null;
  }
}

// Inside the iPhone app: opens the right screen for event links and tapped notifications, and keeps the
// notification address of this phone up to date. Does nothing on the website.
export function NativeBridge() {
  const router = useRouter();
  useEffect(() => {
    if (!isNative()) return;
    let off = false;
    const handles: { remove: () => Promise<void> }[] = [];
    const keep = (h: { remove: () => Promise<void> }) => (off ? void h.remove() : void handles.push(h));

    (async () => {
      const [{ App }, { PushNotifications }] = await Promise.all([import("@capacitor/app"), import("@capacitor/push-notifications")]);
      const open = (url: string) => { const p = pathOf(url); if (p) router.push(p); };
      keep(await App.addListener("appUrlOpen", (e) => open(e.url)));
      keep(await PushNotifications.addListener("pushNotificationActionPerformed", (e) => {
        const p = e.notification.data?.path;
        if (typeof p === "string") open(new URL(p, window.location.origin).href);
      }));
      keep(await PushNotifications.addListener("registration", (t) => { pushToken.set(t.value); void saveDevice(t.value); }));

      // This component also mounts again after a full page load, so the link that started the app is used only once.
      const launch = await App.getLaunchUrl();
      if (launch?.url && sessionStorage.getItem("launch-url") !== launch.url) {
        sessionStorage.setItem("launch-url", launch.url);
        open(launch.url);
      }
      if (window.location.pathname !== "/" && (await PushNotifications.checkPermissions()).receive === "granted") await PushNotifications.register();
    })().catch((e) => console.error("native bridge:", e));

    return () => { off = true; handles.forEach((h) => void h.remove()); };
  }, [router]);
  return null;
}
