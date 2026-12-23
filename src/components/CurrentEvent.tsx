import Link from "next/link";
import { Icon, Poster, btnPrimary, btnSecondary } from "@/components/ui";
import { T, When } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { eventCounts } from "@/lib/queries";

type Ev = { id: string; slug: string; title: string; venue: string; startsAt: Date };

// Figma 14 · Current event: poster, details, "You're visible" card, visibility + meet buttons.
export async function CurrentEvent({ event }: { event: Ev }) {
  const [t, counts] = await Promise.all([getT(), eventCounts(event.id)]);
  return (
    <div className="flex flex-col">
      <Poster title={event.title} startsAt={event.startsAt} compact />
      <p className="mt-6 text-[27px] font-semibold leading-[33px] tracking-[-0.4px]">{event.title}</p>
      <p className="mt-2 text-[15px] leading-[22px] text-muted">
        <When at={event.startsAt} /> · <T>Bangkok time</T>
        <br />
        {event.venue} · {t.n(counts.here, "{n} builder here", "{n} builders here")}
      </p>
      <div className="mt-6 flex gap-3 rounded-[18px] bg-card p-5">
        <span className="text-purple"><Icon name="shield" /></span>
        <div>
          <p className="text-[14px] font-semibold"><T>You’re visible at this event</T></p>
          <p className="mt-1.5 text-[13px] leading-[19px] text-muted">
            <T>{"Only your profile and attendance\nare shared. No GPS tracking."}</T>
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-4">
        <Link href={`/events/${event.slug}/visibility`} className={btnSecondary}><T>Manage my visibility</T></Link>
        <Link href={`/people?event=${event.slug}`} className={btnPrimary}><T>Meet the builders</T></Link>
      </div>
    </div>
  );
}
