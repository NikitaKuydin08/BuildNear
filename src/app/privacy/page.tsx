import Link from "next/link";
import { BackBar } from "@/components/ui";
import { T } from "@/i18n/client";

export const metadata = { title: "Privacy & data - BuildNear" };

const h2 = "mt-6 text-lg font-semibold";
const p = "mt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300";
const li = "mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300";

export default function PrivacyPage() {
  return (
    <>
    <BackBar href="/" title={<T>Privacy &amp; data</T>} />
    <main className="px-5 pb-10">
      <p className={p}>
        <T>
          BuildNear helps builders talk to each other at events, cafes and co-working spaces. This page says what we collect, where it comes from, how we use it, who else touches it, and how you delete it. It is written for the Thailand Personal Data Protection Act (PDPA) and for plain reading. It was prepared by the developer, not a lawyer.
        </T>
      </p>

      <h2 className={h2}><T>What we collect, and how</T></h2>
      <ul className="list-disc pl-5">
        <li className={li}><b><T>From GitHub, if you sign in with GitHub:</T></b> <T>your name, GitHub username, avatar, and public repository languages and topics. We never receive your GitHub password. The temporary GitHub access token lives only in your encrypted session cookie, never in our database.</T></li>
        <li className={li}><b><T>From Google, if you sign in with Google instead:</T></b> <T>your name and an account number that lets us recognise you next time. We do not ask for your email address and never receive your Google password. You write the rest of your profile yourself.</T></li>
        <li className={li}><b><T>From Apple, if you sign in with Apple instead:</T></b> <T>your name, if you choose to share it, and an account number that lets us recognise you next time. We do not ask for your email address. A key that lets us end the link with Apple when you delete your account lives only in your encrypted session cookie, never in our database.</T></li>
        <li className={li}><b><T>From your repositories, only if you pick them:</T></b> <T>on &quot;Import from GitHub&quot; we read the name, description (or the first paragraph of the README) and main language of a repository you choose (private ones too, if you gave the app access). We never read code. A private repository shows no link.</T></li>
        <li className={li}><b><T>A profile picture, only if you upload one:</T></b> <T>your phone shrinks it to a small square before sending. It is shown to signed-in people who can see your card or profile. Remove it any time on your profile, and it is deleted with your account.</T></li>
        <li className={li}><b><T>From you:</T></b> <T>stack, interests, tags, meeting preference, work status (optional), up to 3 projects, and optional Telegram, WhatsApp, LinkedIn and email contacts.</T></li>
        <li className={li}><b><T>From your use:</T></b> <T>which events you join and check in to, when you check in, intro requests you send or receive, and short messages you send to people you connected with. Your badges are worked out from your check-ins, accepted introductions and proudest project. For evaluating the matching, the app also logs how a feed was ordered for you (positions only).</T></li>
        <li className={li}><b><T>Location, only if you tap &quot;Share my area&quot;:</T></b> <T>your browser asks permission. We store one approximate position (rounded to about 1 km) and the time. No history. It is erased automatically soon after 4 hours (the cleanup runs whenever the app is in use) and straight away when you stop sharing.</T></li>
        <li className={li}><b><T>From the iPhone app, only if you allow notifications:</T></b> <T>an address Apple gives your phone, so we can tell you about introductions and messages. Removed when you sign out.</T></li>
        <li className={li}><b><T>Safety:</T></b> <T>people you block, and reports you send or that are about you. Only the organizer reads reports. If you delete your account, reports you sent stay without your name.</T></li>
      </ul>

      <h2 className={h2}><T>Why we use it</T></h2>
      <ul className="list-disc pl-5">
        <li className={li}><T>To show you and other attendees to each other and suggest who to talk to (matching by stack, interests and meeting preference).</T></li>
        <li className={li}><T>Contacts are shown only to a person whose intro request you accept, or who accepts yours. They never appear on cards.</T></li>
        <li className={li}><T>Messages can only be exchanged between two people who both accepted an intro. They are never sent to the Living Brain.</T></li>
        <li className={li}><T>Location is used only to list opted-in people within about 5 km, shown as &quot;same area&quot; or an approximate distance, never coordinates.</T></li>
        <li className={li}><T>Your legal basis is your consent, which you can withdraw at any time by editing your profile, stopping location sharing, or deleting your account.</T></li>
      </ul>

      <h2 className={h2}><T>Who else processes it</T></h2>
      <ul className="list-disc pl-5">
        <li className={li}>
          <T values={{ github: <b>GitHub</b>, google: <b>Google</b>, apple: <b>Apple</b>, vercel: <b>Vercel</b>, neon: <b>Neon</b> }}>
            {"{github}, {google} or {apple} (sign-in, whichever you choose). {vercel} (hosting). {neon} (database, Singapore)."}
          </T>
        </li>
        <li className={li}>
          <b>Living Brain</b>{" "}
          <T values={{ off: <b><T>off until you turn it on</T></b> }}>
            {"(optional smart matching, {off} at check-in or in your profile): if you agree, a short text summary of your profile (name, stack, interests, tags, meeting style, proudest project) and the events you check in to are sent to this service, which uses external AI processing. When an intro is accepted and both people agreed to this, the two names, the event and the intro message (shortened) are sent too, so the Brain can remember why you met. Declined intros are never sent. Phone numbers, emails and links typed into an intro message are removed before it is sent. We never send contacts, messages or location. Copies there cannot be deleted automatically from this app; ask us and we will remove them."}
          </T>
        </li>
        <li className={li}>
          <T values={{ apple: <b>Apple</b> }}>{"{apple} delivers iPhone notifications. They carry the other person’s name, never the text of a message."}</T>
        </li>
        <li className={li}><b><T>The organizer</T></b> <T>(the person running this app) can see a private page that lists how the matching re-ordered feeds (names, positions, timing) and how often intro requests were accepted, to judge whether the matching works. Nothing else is added to it.</T></li>
        <li className={li}><b><T>Older blockchain badges:</T></b> <T>BuildNear no longer uses a blockchain. If you saved a badge to a wallet in an earlier version, that record stays on the public BNB Smart Chain test network and cannot be deleted by anyone, including us. We still hold the wallet address and receipt you gave us then; they are in your data download and are deleted with your account.</T></li>
      </ul>

      <h2 className={h2}><T>How long we keep it</T></h2>
      <p className={p}><T>Your data stays until you delete your account. Location expires after 4 hours. We do not sell data or show ads.</T></p>

      <h2 className={h2}><T>Your rights</T></h2>
      <p className={p}>
        <T values={{ help: <Link href="/support" className="underline"><T>Help</T></Link> }}>
          {"You can see and edit your data on the Profile tab, download everything we hold (Profile, \"Download my data\"), and delete your account and all linked records (Profile, \"Delete my account\"). For anything else, including Living Brain copies, see {help}."}
        </T>
      </p>

      <h2 className={h2}><T>Safety</T></h2>
      <p className={p}><T>Only meet people in public places, share contacts only with people you chose to accept, and stop sharing location when you leave.</T></p>
    </main>
    </>
  );
}
