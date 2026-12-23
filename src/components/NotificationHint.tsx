"use client";

import { useEffect, useState } from "react";
import { Icon, btnSecondary } from "@/components/ui";
import { T } from "@/i18n/client";
import { isNative } from "@/lib/native";

// Shown in Chats in the iPhone app until the person decides. iOS asks only once, so our own explanation comes first.
export function NotificationHint() {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (!isNative()) return;
    import("@capacitor/push-notifications")
      .then(({ PushNotifications }) => PushNotifications.checkPermissions())
      .then((s) => setAsk(s.receive === "prompt"))
      .catch(() => {});
  }, []);
  if (!ask) return null;

  async function enable() {
    setAsk(false);
    const { PushNotifications } = await import("@capacitor/push-notifications");
    // NativeBridge listens for the result and saves it.
    if ((await PushNotifications.requestPermissions()).receive === "granted") await PushNotifications.register();
  }

  return (
    <div className="mt-4 rounded-[18px] bg-lilac p-4">
      <p className="flex items-center gap-2 text-[14px] font-semibold"><span className="text-purple"><Icon name="chat" size={20} /></span><T>Know when someone says hello</T></p>
      <p className="mt-1.5 text-[13px] leading-[19px] text-muted"><T>Only for introductions and messages. The text itself never appears on your lock screen.</T></p>
      <button type="button" onClick={enable} className={`${btnSecondary} mt-3`}><T>Turn on notifications</T></button>
    </div>
  );
}
