import Link from "next/link";
import { BackBar, Lead, Screen, Title, btnPrimary, btnSecondary } from "@/components/ui";
import { ISSUES_URL, SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Help - BuildNear" };

const QA = [
  { q: "Someone is bothering me", a: "Open their profile or your chat with them and tap “Report or block”. A block works at once. We read every report within 24 hours." },
  { q: "I can’t check in", a: "Check-in opens 2 hours before the event and closes when it ends. The QR code changes every 30 seconds, so scan the live one, or type the code shown at the venue." },
  { q: "Who can see me?", a: "People at an event you joined, and people nearby only while you share your area. Contacts stay hidden until you both agree to connect." },
  { q: "How do I delete my account?", a: "Profile, then “Delete my account” at the bottom. It removes your profile, chats and check-ins straight away." },
];

export default function SupportPage() {
  return (
    <>
      <BackBar href="/profile" title="Help" />
      <Screen>
        <Title size={30} className="mt-4">How can we help?</Title>
        <Lead className="mt-3">Written and answered by the person who builds BuildNear.</Lead>
        <dl className="mt-6 flex flex-col gap-3">
          {QA.map((x) => (
            <div key={x.q} className="rounded-[18px] bg-card p-5">
              <dt className="text-[16px] font-semibold">{x.q}</dt>
              <dd className="mt-1.5 text-[14px] leading-[21px] text-muted">{x.a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3">
          {SUPPORT_EMAIL ? (
            <a href={`mailto:${SUPPORT_EMAIL}`} className={btnPrimary}>Email {SUPPORT_EMAIL}</a>
          ) : (
            <a href={ISSUES_URL} target="_blank" rel="noreferrer" className={btnPrimary}>Open a public issue on GitHub</a>
          )}
          <Link href="/terms" className={btnSecondary}>Terms and community rules</Link>
          <Link href="/privacy" className={btnSecondary}>Privacy &amp; data</Link>
        </div>
      </Screen>
    </>
  );
}
