import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { BadgeShelf } from "@/components/BadgeShelf";
import { IntroControl } from "@/components/IntroControl";
import { MEET_BAND, Topic, WORK } from "@/components/PersonCard";
import { SpecialBadges } from "@/components/SpecialBadges";
import { BackBar, Chips, Icon, SectionLabel, Screen, btnSecondary, firstName } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { getT } from "@/i18n/server";
import { introDraft } from "@/lib/intro-draft";
import type { MeetPreference } from "@/lib/match";
import { badgeFacts, canConnect, fieldProgress, getUser, introStatesFor, listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { SPECIAL_BADGES } from "@/lib/special-badges";

// A builder's full profile (no Figma screen: built from the card's parts). Contacts are never here;
// they appear in the chat after an accepted introduction.
async function Profile({ params }: { params: PageProps<"/people/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const meId = await requireUserId(`/people/${id}`);
  const isMe = meId === id;

  const [t, person, projects, progress, facts, me] = await Promise.all([
    getT(),
    getUser(id),
    listProjects(id),
    fieldProgress(id),
    badgeFacts(id),
    getUser(meId),
  ]);
  if (!person) notFound();

  const states = isMe ? new Map() : await introStatesFor(meId, [id]);
  // You may look at someone you share an event with, are nearby, or already have an intro with.
  if (!isMe && !(await canConnect(meId, id)).allowed && !states.get(id)) notFound();

  const proudest = projects.find((p) => p.featured);
  const hasBadges = progress.length > 0 || SPECIAL_BADGES.some((b) => !b.ownerOnly && b.earned(facts));
  const others = projects.filter((p) => !p.featured);
  const curious = [...person.topics.map((t) => <Topic key={t} id={t} />), ...person.tags];

  return (
    <Screen>
      <div className="overflow-hidden rounded-[22px] bg-card">
        <div className="h-20 bg-lavender px-5 pt-5">
          <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-purple"><T>{MEET_BAND[person.meetPreference as MeetPreference] ?? ""}</T></p>
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-6 w-fit" data-person-picture={person.id}><Avatar userId={person.id} name={person.name} photoAt={person.photoAt} size={80} /></div>
          <h1 className="mt-4 text-[26px] font-semibold leading-[32px] tracking-[-0.4px]">{person.name}</h1>
          {person.workStatus && <p className="mt-1 text-[13px] text-muted"><T>{WORK[person.workStatus] ?? ""}</T></p>}
          {person.stack.length > 0 && (
            <>
              <SectionLabel className="mt-5"><T>{person.githubLogin ? msg("Builds with · From GitHub") : msg("Builds with")}</T></SectionLabel>
              <div className="mt-2.5"><Chips items={person.stack} max={12} /></div>
            </>
          )}
          {curious.length > 0 && (
            <>
              <SectionLabel className="mt-5"><T>Curious about</T></SectionLabel>
              <div className="mt-2.5"><Chips items={curious} tone="lilac" max={12} /></div>
            </>
          )}
        </div>
      </div>

      {proudest && (
        <section className="mt-4 rounded-[18px] bg-card p-5">
          <SectionLabel>{proudest.visibility === "private" ? <T>Proudest project · private</T> : <T>Proudest project</T>}</SectionLabel>
          <p className="mt-2 text-[18px] font-semibold">{proudest.title}</p>
          {proudest.description && <p className="mt-1 text-[14px] leading-[20px] text-muted">{proudest.description}</p>}
          {proudest.stack.length > 0 && <div className="mt-3"><Chips items={proudest.stack} /></div>}
          {proudest.url && (
            <a href={proudest.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-purple">
              <T>Open link</T> <Icon name="external" size={14} />
            </a>
          )}
        </section>
      )}

      {others.length > 0 && (
        <section className="mt-6">
          <SectionLabel><T>Other projects</T></SectionLabel>
          <div className="mt-3 flex flex-col gap-3">
            {others.map((p) => (
              <div key={p.id} className="rounded-[16px] bg-card p-4">
                <p className="text-[15px] font-semibold">{p.title}</p>
                {p.description && <p className="mt-1 text-[13px] text-muted">{p.description}</p>}
                {p.url && (
                  <a href={p.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-purple">
                    <T>Open link</T> <Icon name="external" size={12} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {hasBadges && (
        <section className="mt-6">
          <SectionLabel><T>Badges</T></SectionLabel>
          <div className="mt-3 flex flex-col gap-3">
            <BadgeShelf rows={progress} />
            <SpecialBadges facts={facts} />
          </div>
        </section>
      )}

      <div className="mt-8">
        {isMe ? (
          <Link href="/profile" className={btnSecondary}><T>Edit my profile</T></Link>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <IntroControl
              toUserId={id}
              name={person.name}
              photoAt={person.photoAt}
              draft={introDraft(t, { them: firstName(person.name), myStack: me?.stack[0], project: proudest?.title })}
              back={`/people/${id}`}
              state={states.get(id)}
            />
            <Link href={`/people/${id}/report`} className="px-4 py-3 text-[13px] text-muted underline underline-offset-2"><T>Report or block</T></Link>
          </div>
        )}
      </div>
    </Screen>
  );
}

export default function PersonPage(props: PageProps<"/people/[id]">) {
  return (
    <>
      <BackBar href="/people" title={<T>Builder profile</T>} />
      <Suspense fallback={<p className="p-5 text-muted"><T>Loading…</T></p>}>
        <Profile params={props.params} />
      </Suspense>
    </>
  );
}
