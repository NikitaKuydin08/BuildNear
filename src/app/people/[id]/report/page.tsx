import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BackBar, FootNote, Lead, SectionLabel, Screen, Title, btnPrimary, btnSecondary, firstName } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { getT } from "@/i18n/server";
import { getUser, knows } from "@/lib/queries";
import { MAX_DETAILS, REPORT_REASONS } from "@/lib/safety";
import { requireUserId } from "@/lib/session";
import { reportOrBlock } from "./actions";

type Props = PageProps<"/people/[id]/report">;

const ERRORS: Record<string, string> = {
  reason: msg("Pick what happened first."),
  limit: msg("You have sent many reports today. You can still block this person."),
};

// No Figma screen: built from the same parts as the introduction screen.
async function Report({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireUserId(`/people/${id}/report`);
  if (me === id || !(await knows(me, id))) notFound();
  const [t, other] = await Promise.all([getT(), getUser(id)]);
  if (!other) notFound();
  const them = firstName(other.name);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <Screen>
      <Title size={30} className="mt-4">{t("What happened with {name}?", { name: them })}</Title>
      <Lead className="mt-3">{t("Reports go to the BuildNear team. {name} is not told.", { name: them })}</Lead>
      <form action={reportOrBlock} className="mt-6 flex flex-col">
        <input type="hidden" name="userId" value={id} />
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only"><T>Reason</T></legend>
          {REPORT_REASONS.map((r) => (
            <label key={r.key} className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[14px] border border-line bg-card px-4 text-[15px] has-checked:border-purple has-focus-visible:ring-2">
              <input type="radio" name="reason" value={r.key} className="size-5 shrink-0 accent-purple" />
              <T>{r.label}</T>
            </label>
          ))}
        </fieldset>
        <SectionLabel className="mt-6"><T>Anything we should know? (optional)</T></SectionLabel>
        <textarea name="details" maxLength={MAX_DETAILS} rows={3} aria-label={t("Details")} className="mt-3 w-full resize-none rounded-[16px] border border-line bg-card p-4 text-[15px] leading-[22px] text-ink" />
        <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="checkbox" name="alsoBlock" defaultChecked className="size-5 accent-purple" />
          {t("Also block {name}", { name: them })}
        </label>
        {error && <p role="alert" className="mt-3 text-[13px] text-red-600"><T>{error}</T></p>}
        <button type="submit" name="intent" value="report" className={`${btnPrimary} mt-6`}><T>Send report</T></button>
        <button type="submit" name="intent" value="block" className={`${btnSecondary} mt-3`}><T>Just block, no report</T></button>
      </form>
      <FootNote><T>After a block, neither of you sees the other anywhere in BuildNear, and your chat closes. In an emergency, contact the venue staff or the local police.</T></FootNote>
    </Screen>
  );
}

async function Back({ params }: { params: Props["params"] }) {
  const { id } = await params;
  return <BackBar href={`/people/${id}`} title={<T>Report or block</T>} />;
}

export default function ReportPage(props: Props) {
  return (
    <>
      <Suspense fallback={null}>
        <Back params={props.params} />
      </Suspense>
      <Suspense fallback={<p className="p-5 text-muted"><T>Loading…</T></p>}>
        <Report params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
