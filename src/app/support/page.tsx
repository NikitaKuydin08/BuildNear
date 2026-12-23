import Link from "next/link";
import { BackBar, Lead, Screen, Title, btnPrimary, btnSecondary } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { ISSUES_URL, SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Help - BuildNear" };

const QA = [
  { q: msg("Someone is bothering me"), a: msg("Open their profile or your chat with them and tap “Report or block”. A block works at once. We read every report within 24 hours.") },
  { q: msg("I can’t check in"), a: msg("Check-in opens 2 hours before the event and closes when it ends. The QR code changes every 30 seconds, so scan the live one, or type the code shown at the venue.") },
  { q: msg("Who can see me?"), a: msg("People at an event you joined, and people nearby only while you share your area. Contacts stay hidden until you both agree to connect.") },
  { q: msg("How do I delete my account?"), a: msg("Profile, then “Delete my account” at the bottom. It removes your profile, chats and check-ins straight away.") },
];

export default function SupportPage() {
  return (
    <>
      <BackBar href="/profile" title={<T>Help</T>} />
      <Screen>
        <Title size={30} className="mt-4"><T>How can we help?</T></Title>
        <Lead className="mt-3"><T>Written and answered by the person who builds BuildNear.</T></Lead>
        <dl className="mt-6 flex flex-col gap-3">
          {QA.map((x) => (
            <div key={x.q} className="rounded-[18px] bg-card p-5">
              <dt className="text-[16px] font-semibold"><T>{x.q}</T></dt>
              <dd className="mt-1.5 text-[14px] leading-[21px] text-muted"><T>{x.a}</T></dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3">
          {SUPPORT_EMAIL ? (
            <a href={`mailto:${SUPPORT_EMAIL}`} className={btnPrimary}><T values={{ address: SUPPORT_EMAIL }}>{"Email {address}"}</T></a>
          ) : (
            <a href={ISSUES_URL} target="_blank" rel="noreferrer" className={btnPrimary}><T>Open a public issue on GitHub</T></a>
          )}
          <Link href="/terms" className={btnSecondary}><T>Terms and community rules</T></Link>
          <Link href="/privacy" className={btnSecondary}><T>Privacy &amp; data</T></Link>
        </div>
      </Screen>
    </>
  );
}
