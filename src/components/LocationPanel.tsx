"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Icon, btnPrimary, btnSecondary } from "@/components/ui";
import { locate as getPosition, locationAllowed } from "@/lib/native";
import { stopSharing, updateLocation } from "@/app/nearby/actions";
import { T, useT } from "@/i18n/client";


// Explicit, opt-in. The browser's own permission prompt only appears after the user taps the button.
export function LocationPanel({ sharing, until }: { sharing: boolean; until: string | null }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function locate() {
    setError(null);
    start(async () => {
      const pos = await getPosition();
      if (!pos.ok) return setError(pos.denied ? t("Location permission was denied. You can allow it in your settings.") : t("Could not get your location."));
      const r = await updateLocation(pos.lat, pos.lon);
      if (!r.ok) setError(t("Could not save your location."));
    });
  }

  // If you already opted in and the browser already allows it, quietly refresh once each time this tab opens.
  useEffect(() => {
    if (!sharing) return;
    locationAllowed().then((ok) => { if (ok) locate(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (sharing) {
    return (
      <div className="flex flex-col gap-4 rounded-[18px] bg-lilac p-5">
        <div className="flex gap-3">
          <span className="text-purple"><Icon name="shield" /></span>
          <div>
            <p className="text-[15px] font-semibold">{until ? t("You’re visible nearby until about {time}", { time: until }) : t("You’re visible nearby")}</p>
            <p className="mt-1 text-[13px] leading-[19px] text-muted"><T>Only your approximate area is stored (about 1 km), never exact coordinates. It disappears after 4 hours unless you open this tab again.</T></p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={locate} disabled={pending} className={btnPrimary}><T>Update now</T></button>
          <button onClick={() => start(async () => { await stopSharing(); })} disabled={pending} className={btnSecondary}><T>Stop sharing</T></button>
        </div>
        {error && <p className="text-[13px] text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-[18px] bg-lilac p-5">
      <div className="flex gap-3">
        <span className="text-purple"><Icon name="pin" /></span>
        <div>
          <p className="text-[15px] font-semibold"><T>Find builders around you right now</T></p>
          <p className="mt-1 text-[13px] leading-[19px] text-muted">
            <T>If you share, other people who share can see you here. We store only your approximate area (about 1 km), only your latest position, and delete it after 4 hours or when you stop. Nobody sees coordinates, only “same area” or an approximate distance.</T>{" "}
            <Link href="/privacy" className="underline"><T>Privacy notice</T></Link>
          </p>
        </div>
      </div>
      <button onClick={locate} disabled={pending} className={btnPrimary}>
        {pending ? t("Saving…") : t("Share my area")}
      </button>
      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}
