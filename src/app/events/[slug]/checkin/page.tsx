import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { ConsentJoin } from "@/components/ConsentJoin";
import { FieldPicker } from "@/components/FieldPicker";
import { BackBar, Chips, Eyebrow, FootNote, SectionLabel, Screen, Title, firstName, inputCls } from "@/components/ui";
import { T } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { brainEnabled } from "@/lib/brain";
import { makeToken, verifyToken } from "@/lib/qr-token";
import { getAttendance, getEventBySlug, getUser } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { signedInWith } from "@/lib/signed-in-with";
import { checkIn } from "../../actions";

// Figma 02/03 · Review profile + visibility consent. Opened by scanning the event QR (after sign-in).
// Nothing happens on page load: the check-in is a POST sent only when the person ticks the box and taps "Join the event",
// so link previews and prefetching can never check anyone in.
async function Review({ params, searchParams }: { params: PageProps<"/events/[slug]/checkin">["params"]; searchParams: PageProps<"/events/[slug]/checkin">["searchParams"] }) {
  const { slug } = await params;
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code : "";
  const given = typeof sp.t === "string" ? sp.t : "";

  const meId = await requireUserId(`/events/${slug}/checkin?${given ? `t=${encodeURIComponent(given)}` : `code=${encodeURIComponent(code)}`}`);
  const event = await getEventBySlug(slug, meId);
  if (!event) notFound();
  const [t, attendance, me] = await Promise.all([getT(), getAttendance(meId, event.id), getUser(meId)]);
  if (!me) notFound();

  const stillHere = !!attendance?.checkedInAt && !(attendance.leftAt && attendance.leftAt >= attendance.checkedInAt);
  if (stillHere) redirect(`/people?event=${slug}`);

  // The QR token is short-lived. If it was valid when this screen opened, hand the form a fresh one,
  // so reading the profile and ticking the box never makes the scan expire.
  const token = given && verifyToken(event.id, given) ? makeToken(event.id) : given;

  // Signed in without GitHub and nothing written yet: ask for the basics right here, so matching has something to work with.
  const manual = !me.githubLogin && me.stack.length === 0 && me.topics.length === 0;

  return (
    <Screen>
      <Eyebrow className="mt-2"><T>Step 1 of 2 · Make it yours</T></Eyebrow>
      <Title className="mt-3">
        <T values={{ name: firstName(me.name) }}>{"Nice to meet\nyou, {name}."}</T>
      </Title>

      <div className="mt-6 flex items-center gap-4 rounded-[18px] bg-card p-4">
        <Avatar userId={me.id} name={me.name} photoAt={me.photoAt} size={56} />
        <div className="min-w-0">
          <p className="truncate text-[18px] font-semibold leading-[24px]">{me.name}</p>
          <p className="truncate text-[12px] text-muted">{signedInWith(t, me)}</p>
        </div>
      </div>

      <form action={checkIn} className="flex flex-col">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="code" value={code} />
        <input type="hidden" name="token" value={token} />

        {manual && (
          <>
            <SectionLabel className="mt-7"><T>Name</T></SectionLabel>
            <input name="name" aria-label={t("Name")} required maxLength={60} defaultValue={me.name} autoComplete="name" className={`${inputCls} mt-3`} />
          </>
        )}

        <SectionLabel className="mt-7"><T>Builds with</T></SectionLabel>
        <div className="mt-3">
          {manual ? (
            <input name="stack" aria-label={t("Builds with (comma separated)")} maxLength={300} placeholder="Python, React, Figma" className={inputCls} />
          ) : me.stack.length > 0 ? (
            <Chips items={me.stack} max={8} />
          ) : (
            <p className="text-[12px] text-muted">{me.githubLogin ? t("No stack found on GitHub yet. You can add it in your profile.") : t("You can add it in your profile.")}</p>
          )}
        </div>
        {manual && (
          <>
            <SectionLabel className="mt-7"><T>Fields you care about</T></SectionLabel>
            <div className="mt-3"><FieldPicker chosen={[]} /></div>
          </>
        )}

        <SectionLabel className="mt-7"><T>I want to explore</T></SectionLabel>
        <input name="explore" defaultValue={me.tags.join(", ")} maxLength={300} placeholder={t("Creative tools, product design")} className={`${inputCls} mt-3 min-h-[70px]`} />
        <p className="mt-3 text-[12px] text-muted"><T>Your interests are yours to choose.</T></p>

        <ConsentJoin eventTitle={event.title} askAi={brainEnabled() && !me.aiConsent} />
      </form>
      <FootNote><T>Checking in proves you are at the venue. Your contacts stay hidden until you accept an introduction.</T></FootNote>
    </Screen>
  );
}

export default function CheckInPage(props: PageProps<"/events/[slug]/checkin">) {
  return (
    <>
      <Suspense fallback={null}>
        <BackFor params={props.params} />
      </Suspense>
      <Suspense fallback={<p className="p-5 text-muted"><T>Loading…</T></p>}>
        <Review params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function BackFor({ params }: { params: PageProps<"/events/[slug]/checkin">["params"] }) {
  const { slug } = await params;
  return <BackBar href={`/events/${slug}`} title={<T>Your builder profile</T>} />;
}
