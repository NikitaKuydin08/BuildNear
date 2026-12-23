import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AutoRefresh } from "@/components/AutoRefresh";
import { Topic } from "@/components/PersonCard";
import { RoomMoment } from "@/components/RoomMoment";
import { Settle } from "@/components/Settle";
import { TopBar } from "@/components/TopBar";
import { Chips, Eyebrow, Lead, Screen, Title, btnPrimary, btnSecondary } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { getT } from "@/i18n/server";
import { BADGE_FIELDS, BADGE_LEVELS, badgeSrc, levelIndex } from "@/lib/badge-levels";
import { toPerson } from "@/lib/match";
import { isHere } from "@/lib/presence";
import { attendedEvents, fieldProgress, getAttendance, getEventBySlug, getUser, listAttendees } from "@/lib/queries";
import { readRoom } from "@/lib/room";
import { requireUserId } from "@/lib/session";
import { specialSrc } from "@/lib/special-badges";

// Shown right after a successful check-in: who in the room matches you (replaces Figma 04 · Checked in).
async function Welcome({ params }: { params: PageProps<"/events/[slug]/welcome">["params"] }) {
  const { slug } = await params;
  const meId = await requireUserId(`/events/${slug}/welcome`);
  const event = await getEventBySlug(slug, meId);
  if (!event) notFound();
  const attendance = await getAttendance(meId, event.id);
  if (!attendance?.checkedInAt) redirect(`/events/${slug}`);

  const [t, me, attendees, progress, attended] = await Promise.all([getT(), getUser(meId), listAttendees(event.id, meId), fieldProgress(meId), attendedEvents(meId)]);
  if (!me) notFound();
  const here = attendees.filter((a) => isHere(a.checkedInAt, a.leftAt, event.endsAt));
  const room = readRoom(toPerson(me), here.map(({ user }) => ({ ...toPerson(user), id: user.id, name: user.name, photoAt: user.photoAt })));
  const found = room.matches.length;
  // Matching starts from interests, so without any there is nothing to find yet.
  const blank = me.topics.length + me.tags.length === 0;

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
      <Settle className="mt-2 flex flex-col">
        <RoomMoment me={me} matches={room.matches} others={room.others} />
        <div aria-live="polite">
          {/* A new key when the first match walks in while you watch, so the text comes in again with them. */}
          <div key={found > 0 ? "found" : "early"} className="room-text mt-5" style={{ "--delay": found > 0 ? "650ms" : "300ms" } as React.CSSProperties}>
            <Title size={30} className="whitespace-pre-line">
              {found > 0
                ? t.n(found, "{n} person here\nmatches you.", "{n} people here\nmatch you.")
                : here.length > 0
                  ? t.n(here.length, "{n} person is\nalready here.", "{n} people are\nalready here.")
                  : t("You’re the first\none here.")}
            </Title>
            {room.shared.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-[12px] text-muted"><T>In common</T></span>
                <Chips items={room.shared.map((s) => <Topic key={s} id={s} />)} tone="lilac" max={3} />
              </div>
            )}
            <Lead className="mt-4 text-[16px] leading-[24px]">
              <T values={{ event: event.title }}>{"You’re visible at {event}."}</T>
              <br />
              <T>
                {found > 0
                  ? msg("Say hello whenever you feel ready.")
                  : blank
                    ? msg("Add what you’re into, so we can find your people.")
                    : msg("Get comfortable. This screen tells you when someone who matches you walks in.")}
              </T>
            </Lead>
          </div>
        </div>
      </Settle>
      {found === 0 && <AutoRefresh seconds={10} />}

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
        {blank && (
          <Link href="/profile" className={btnSecondary}>
            <T>Add my interests</T>
          </Link>
        )}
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
