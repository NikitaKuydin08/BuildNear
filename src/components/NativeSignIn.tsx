"use client";

import { useEffect, useState } from "react";
import { forgetDevice } from "@/app/device/actions";
import { btnPrimary } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { pushToken, signInNatively } from "@/lib/native";

// The sign-in button of the iPhone app. The sheet it opens shows the normal sign-in page with every sign-in option.
export function NativeSignIn({ next }: { next: string }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  // This screen only shows when nobody is signed in, so this phone must stop receiving the last person's notifications.
  useEffect(() => {
    const t = pushToken.get();
    if (t) forgetDevice(t).then(() => pushToken.set(null)).catch(() => {});
  }, []);

  async function go() {
    setState("busy");
    const r = await signInNatively();
    if (r === "ok") window.location.replace(next);
    else setState(r === "cancelled" ? "idle" : "failed");
  }

  return (
    <div className="native-only mt-8">
      <button type="button" onClick={go} disabled={state === "busy"} className={btnPrimary}><T>{state === "busy" ? msg("Signing in…") : msg("Sign in")}</T></button>
      {state === "failed" && <p role="alert" className="mt-3 text-center text-[13px] text-red-600"><T>Sign-in did not finish. Please try again.</T></p>}
    </div>
  );
}
