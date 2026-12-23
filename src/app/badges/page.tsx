import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { BadgeShelf } from "@/components/BadgeShelf";
import { SpecialBadges } from "@/components/SpecialBadges";
import { TopBar } from "@/components/TopBar";
import { Eyebrow, Icon, SectionLabel, Screen, Title, btnSecondary } from "@/components/ui";
import { T, When } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { BADGE_FIELDS, BADGE_LEVELS, badgeSrc, levelIndex } from "@/lib/badge-levels";
import { attendedEvents, badgeFacts, fieldProgress } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { SPECIAL_BADGES, specialSrc } from "@/lib/special-badges";

// Figma 17 · My badges. The levels are the app's own field badges (Newbie 1, Explorer 2, Researcher 4, Veteran 7, Legend 12 events
// in one field), shown in the Figma layout: your strongest field as the hero, its next levels as "Next chapters".
// Below them: special badges for one-off moments, and the events you checked in to.
async function Badges() {
  const userId = await requireUserId("/badges");
  const [t, progress, facts, attended] = await Promise.all([getT(), fieldProgress(userId), badgeFacts(userId), attendedEvents(userId)]);

  const ranked = BADGE_FIELDS.map((f) => ({ f, count: progress.find((p) => p.field === f.key)?.count ?? 0 }))
    .filter((x) => levelIndex(x.count) >= 0)
    .sort((a, b) => b.count - a.count);
  const hero = ranked[0];
  const level = hero ? BADGE_LEVELS[levelIndex(hero.count)] : null;
  const next = hero ? BADGE_LEVELS.filter((l) => l.at > hero.count) : BADGE_LEVELS.slice(1);

  return (
    <>
      {hero && level ? (
        <div className="mt-7 flex flex-col items-center rounded-[24px] bg-lilac px-5 py-6 text-center">
          <Image src={badgeSrc(hero.f.folder, level.file)} alt="" width={150} height={125} unoptimized className="h-auto w-[150px]" />
          <p className="mt-3 text-[26px] font-semibold leading-[32px] text-purple">{t(level.name)}</p>
          <p className="mt-1 text-[14px] text-purple">
            {t.n(hero.count, "{n} event", "{n} events")} · {t(hero.f.label)}
          </p>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[1.3px] text-purple">{t("Earned")}</p>
        </div>
      ) : facts.events > 0 ? (
        // Checked in, but only at events without a field: the first special badge takes the hero spot.
        <div className="mt-7 flex flex-col items-center rounded-[24px] bg-lilac px-5 py-6 text-center text-purple">
          <Image src={specialSrc("first-chapter")} alt="" width={150} height={125} unoptimized className="h-auto w-[150px]" />
          <p className="mt-3 text-[26px] font-semibold leading-[32px]">{t("First chapter")}</p>
          <p className="mt-1 text-[14px] leading-[20px]">{t("Your story has started. Events about a field, like AI or Web3, earn badges that level up.")}</p>
        </div>
      ) : (
        <div className="mt-7 flex flex-col items-center rounded-[24px] bg-lilac px-5 py-8 text-center text-purple">
          <Icon name="badge" size={56} />
          <p className="mt-4 text-[22px] font-semibold">{t("Your first badge is one event away")}</p>
          <p className="mt-2 text-[14px] leading-[20px]">{t("Check in at an event with the venue QR and it is yours, with nothing to claim.")}</p>
        </div>
      )}

      {next.length > 0 && (
        <>
          <SectionLabel className="mt-7">{t("Next chapters")}{hero && ` · ${t(hero.f.label)}`}</SectionLabel>
          <ul className="mt-3 grid grid-cols-4 gap-2">
            {next.map((l) => (
              <li key={l.name} className="flex flex-col items-center rounded-[14px] bg-card px-1 py-3 text-center">
                {hero ? (
                  <Image src={badgeSrc(hero.f.folder, l.file)} alt="" width={64} height={54} unoptimized className="h-auto w-full max-w-16 opacity-45 grayscale" />
                ) : (
                  <span className="text-[25px] font-semibold leading-[32px] text-purple">{l.at}</span>
                )}
                <span className="mt-1 text-[11px] font-medium">{t(l.name)}</span>
                <span className="text-[10px] text-muted">{hero ? t("{n} to go", { n: l.at - hero.count }) : t.n(l.at, "event", "events")}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {ranked.length > 1 && (
        <>
          <SectionLabel className="mt-8">{t("Other fields")}</SectionLabel>
          <div className="mt-3">
            <BadgeShelf rows={progress} showNext skip={hero?.f.key} />
          </div>
        </>
      )}

      <SectionLabel className="mt-8" right={<span className="text-[11px] text-muted">{t("{n} of {total}", { n: SPECIAL_BADGES.filter((b) => b.earned(facts)).length, total: SPECIAL_BADGES.length })}</span>}>
        {t("Special moments")}
      </SectionLabel>
      <div className="mt-3">
        <SpecialBadges facts={facts} own />
      </div>

      {attended.length > 0 && (
        <>
          <SectionLabel className="mt-8">{t("You were there")}</SectionLabel>
          <ul className="mt-3 flex flex-col gap-2">
            {attended.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.slug}`} className="flex items-center gap-3 rounded-[16px] bg-card p-4">
                  <span className="text-purple"><Icon name="check" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{e.title}</span>
                    <span className="block text-[12px] text-muted"><When at={e.startsAt} /></span>
                  </span>
                  <span className="text-muted"><Icon name="arrow" size={20} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {!hero && (
        <Link href="/events" className={`${btnSecondary} mt-6`}>{t("See events")}</Link>
      )}
    </>
  );
}

export default function BadgesPage() {
  return (
    <>
      <TopBar />
      <Screen>
        <Eyebrow className="mt-2"><T>Your story, one event at a time</T></Eyebrow>
        <Title size={30} className="mt-3">
          <T>{"Small steps.\nReal connections."}</T>
        </Title>
        <Suspense fallback={<p className="mt-6 text-muted"><T>Loading…</T></p>}>
          <Badges />
        </Suspense>
      </Screen>
    </>
  );
}
