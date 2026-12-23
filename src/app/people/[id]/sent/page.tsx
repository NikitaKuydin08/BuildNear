import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { withIndex } from "@/components/PersonDeck";
import { BackBar, IconBubble, Lead, Screen, Title, btnPrimary, btnSecondary, firstName } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { getUser, introStatesFor } from "@/lib/queries";
import { requireUserId, safePath } from "@/lib/session";

type Props = PageProps<"/people/[id]/sent">;

// Figma 10 · Introduction sent. Reads the real state of the request, so it never claims something that did not happen.
async function Sent({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const back = safePath(sp.back, "/people");
  // "Meet someone else" continues the deck at the next person.
  const at = Number(new URLSearchParams(back.split("?")[1] ?? "").get("i") ?? 0) || 0;
  const next = back.startsWith("/people") || back.startsWith("/nearby") ? withIndex(back, at + 1) : back;
  const meId = await requireUserId(`/people/${id}/sent`);
  const [other, states] = await Promise.all([getUser(id), introStatesFor(meId, [id])]);
  if (!other) notFound();
  const state = states.get(id);
  const them = firstName(other.name);

  // They had already said hello to you: sending yours connected you both right away.
  if (state?.status === "accepted") {
    return (
      <Screen>
        <div className="mt-8 self-center"><IconBubble name="check" /></div>
        <Title size={30} className="mt-12"><T values={{ name: them }}>{"You’re connected\nwith {name}."}</T></Title>
        <Lead className="mt-4 text-[16px] leading-[24px]"><T>You both said hello. Your chat is open and the contacts you each chose are shared.</T></Lead>
        <div className="mt-24 flex flex-col gap-3">
          <Link href={`/inbox/${state.id}`} className={btnPrimary}><T>Open chat</T></Link>
          <Link href={next} className={btnSecondary}><T>Meet someone else</T></Link>
        </div>
      </Screen>
    );
  }

  if (!state) {
    return (
      <Screen>
        <Title size={30} className="mt-8"><T>That didn’t go through.</T></Title>
        <Lead className="mt-4"><T>You can say hello to people who joined the same event as you, or who are nearby right now.</T></Lead>
        <Link href={back} className={`${btnPrimary} mt-10`}><T>Back</T></Link>
      </Screen>
    );
  }

  const waiting = state.status === "pending" && state.direction === "sent";
  return (
    <Screen>
      <div className="mt-8 self-center"><IconBubble name="send" /></div>
      <Title size={30} className="mt-12">
        <T>{"A good conversation\nstarts somewhere."}</T>
      </Title>
      <Lead className="mt-4 text-[16px] leading-[24px]">
        <T values={{ name: them }}>{"Your introduction is with {name}.\nWhen they accept, you can chat here."}</T>
      </Lead>
      <div className="mt-8 rounded-[16px] bg-card p-4">
        <p className="text-[15px] font-semibold"><T>{waiting ? msg("Waiting for a reply") : state.status === "declined" ? msg("Not this time") : msg("Waiting for you")}</T></p>
        <p className="mt-1.5 text-[12px] text-muted"><T>You can keep meeting other builders.</T></p>
      </div>
      <div className="mt-16 flex flex-col gap-3">
        <Link href="/inbox" className={btnPrimary}><T>View connections</T></Link>
        <Link href={next} className={btnSecondary}><T>Meet someone else</T></Link>
      </div>
    </Screen>
  );
}

export default function SentPage(props: Props) {
  return (
    <>
      <BackBar href="/inbox" title={<T>Introduction sent</T>} />
      <Suspense fallback={<p className="p-5 text-muted"><T>Loading…</T></p>}>
        <Sent params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
