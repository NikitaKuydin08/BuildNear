import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { Eyebrow, IconBubble, Lead, Screen, Title, btnPrimary, btnSecondary } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { getT } from "@/i18n/server";
import { BADGE_FIELDS, BADGE_LEVELS, badgeSrc, levelIndex } from "@/lib/badge-levels";
import { attendedEvents, eventCounts, fieldProgress, getAttendance, getEventBySlug } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { specialSrc } from "@/lib/special-badges";

// Figma 04 · Checked in. Shown right after a successful check-in.
async function Welcome({ params }: { params: PageProps<"/events/[slug]/welcome">["params"] }) {
  const { slug } = await params;
  const meId = await requireUserId(`/events/${slug}/welcome`);
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const attendance = await getAttendance(meId, event.id);
  if (!attendance?.checkedInAt) redirect(`/events/${slug}`);

  const [t, counts, progress, attended] = await Promise.all([getT(), eventCounts(event.id), fieldProgress(meId), attendedEvents(meId)]);
  const others = Math.max(0, counts.here - 1);

  // The field badge this check-in counts toward (only events with a field have one).
  const field = BADGE_FIELDS.find((f) => f.key === event.field);
  const count = field ? (progress.find((p) => p.field === field.key)?.count ?? 0) : 0;
  const level = field && levelIndex(count) >= 0 ? BADGE_LEVELS[levelIndex(count)] : null;
  const justReached = level && level.at === count;
  // The very first check-in also earns "First chapter", whatever the event is about.
  const firstEver = attended.length === 1;

  return (
    <Screen>
      <Eyebrow className="mt-4"><T>Step 2 of 2 · You’re in</T></Eyebrow>
      <div className="mt-10 self-center">
        <IconBubble name="check" />
      </div>
      <Title size={30} className="mt-9">
        <T>{others > 0 ? msg("Someone interesting\nis already here.") : msg("You’re the first\none here.")}</T>
      </Title>
      <Lead className="mt-4 text-[16px] leading-[24px]">
        <T values={{ event: event.title }}>{"You’re visible at {event}."}</T>
        <br />
        <T>{others > 0 ? msg("Find a shared interest and say hello.") : msg("People show up here as they check in.")}</T>
      </Lead>

      {field && level && (
        <Link href="/badges" className="mt-9 flex items-center gap-4 rounded-[20px] bg-card p-5">
          <Image src={badgeSrc(field.folder, level.file)} alt="" width={64} height={54} unoptimized className="h-auto w-16 shrink-0" />
          <div>
            <p className="text-[18px] font-semibold leading-[24px]">{justReached ? t("{badge} unlocked", { badge: t(level.name) }) : `${t(field.label)} · ${t(level.name)}`}</p>
            <p className="mt-1 text-[12px] text-muted">
              {count === 1
                ? t("Your first {field} event.", { field: t(field.label) })
                : t.n(count, "{n} {field} event. Your story keeps growing.", "{n} {field} events. Your story keeps growing.", { field: t(field.label) })}
            </p>
          </div>
        </Link>
      )}

      {firstEver && (
        <Link href="/badges" className={`${level ? "mt-3" : "mt-9"} flex items-center gap-4 rounded-[20px] bg-card p-5`}>
          <Image src={specialSrc("first-chapter")} alt="" width={64} height={54} unoptimized className="h-auto w-16 shrink-0" />
          <div>
            <p className="text-[18px] font-semibold leading-[24px]">{t("{badge} unlocked", { badge: t("First chapter") })}</p>
            <p className="mt-1 text-[12px] text-muted"><T>You walked into the room. That is the hardest part.</T></p>
          </div>
        </Link>
      )}

      <div className="mt-9 flex flex-col gap-3">
        <Link href={`/people?event=${slug}`} className={btnPrimary}>
          <T>Meet the builders</T>
        </Link>
        {(level || firstEver) && (
          <Link href="/badges" className={btnSecondary}>
            <T>{firstEver ? msg("View my first badge") : msg("View my badges")}</T>
          </Link>
        )}
      </div>
      <p className="mt-6 text-center text-[11px] text-muted"><T>Checked in with the event QR · No GPS location collected</T></p>
    </Screen>
  );
}

export default function WelcomePage(props: PageProps<"/events/[slug]/welcome">) {
  return (
    <>
      <TopBar />
      <Suspense fallback={<p className="p-5 text-muted"><T>Loading…</T></p>}>
        <Welcome params={props.params} />
      </Suspense>
    </>
  );
}
