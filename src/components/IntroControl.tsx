import Link from "next/link";
import { sendIntro } from "@/app/inbox/actions";
import { ConnectSheet } from "@/components/ConnectSheet";
import { Icon, btnPrimary } from "@/components/ui";
import { T } from "@/i18n/client";
import type { IntroState } from "@/lib/queries";

// The "Let's connect" button (Figma 05) in every state of an introduction. Contacts stay hidden until it is accepted.
// `back` is where the intro screens return to (the feed or the profile the person came from).
// `draft` is the suggested first note.
export function IntroControl({ toUserId, name, photoAt, draft, back, state }: { toUserId: string; name: string; photoAt?: Date | null; draft: string; back: string; state?: IntroState }) {
  if (state?.status === "accepted") {
    return (
      <Link href={`/inbox/${state.id}`} className={btnPrimary}>
        <Icon name="chat" size={20} /> <T>Open chat</T>
      </Link>
    );
  }
  if (state?.status === "declined") {
    return <button disabled className={btnPrimary}><T>Intro closed</T></button>;
  }
  if (state?.direction === "sent") {
    return <button disabled className={btnPrimary}><T>Introduction sent</T></button>;
  }
  if (state?.direction === "received") {
    // They said hello first: one tap accepts it.
    return (
      <form action={sendIntro} className="w-full">
        <input type="hidden" name="toUserId" value={toUserId} />
        <input type="hidden" name="back" value={`/inbox`} />
        <button className={btnPrimary} type="submit">
          <Icon name="check" size={20} /> <T>Accept their hello</T>
        </button>
      </form>
    );
  }
  // The key gives each person in the deck their own sheet and note.
  return <ConnectSheet key={toUserId} toUserId={toUserId} name={name} photoAt={photoAt} draft={draft} back={back} />;
}
