import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BackBar, FootNote, Lead, SectionLabel, Screen, Title, btnPrimary, btnSecondary, firstName } from "@/components/ui";
import { getUser, knows } from "@/lib/queries";
import { MAX_DETAILS, REPORT_REASONS } from "@/lib/safety";
import { requireUserId } from "@/lib/session";
import { reportOrBlock } from "./actions";

type Props = PageProps<"/people/[id]/report">;

const ERRORS: Record<string, string> = {
  reason: "Pick what happened first.",
  limit: "You have sent many reports today. You can still block this person.",
};

// No Figma screen: built from the same parts as the introduction screen.
async function Report({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await requireUserId(`/people/${id}/report`);
  if (me === id || !(await knows(me, id))) notFound();
  const other = await getUser(id);
  if (!other) notFound();
  const them = firstName(other.name);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <Screen>
      <Title size={30} className="mt-4">What happened with {them}?</Title>
      <Lead className="mt-3">Reports go to the BuildNear team. {them} is not told.</Lead>
      <form action={reportOrBlock} className="mt-6 flex flex-col">
        <input type="hidden" name="userId" value={id} />
        <fieldset className="flex flex-col gap-2">
          <legend className="sr-only">Reason</legend>
          {REPORT_REASONS.map((r) => (
            <label key={r.key} className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[14px] border border-line bg-card px-4 text-[15px] has-checked:border-purple has-focus-visible:ring-2">
              <input type="radio" name="reason" value={r.key} className="size-5 accent-purple" />
              {r.label}
            </label>
          ))}
        </fieldset>
        <SectionLabel className="mt-6">Anything we should know? (optional)</SectionLabel>
        <textarea name="details" maxLength={MAX_DETAILS} rows={3} aria-label="Details" className="mt-3 w-full resize-none rounded-[16px] border border-line bg-card p-4 text-[15px] leading-[22px] text-ink" />
        <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="checkbox" name="alsoBlock" defaultChecked className="size-5 accent-purple" />
          Also block {them}
        </label>
        {error && <p role="alert" className="mt-3 text-[13px] text-red-600">{error}</p>}
        <button type="submit" name="intent" value="report" className={`${btnPrimary} mt-6`}>Send report</button>
        <button type="submit" name="intent" value="block" className={`${btnSecondary} mt-3`}>Just block, no report</button>
      </form>
      <FootNote>After a block, neither of you sees the other anywhere in BuildNear, and your chat closes. In an emergency, contact the venue staff or the local police.</FootNote>
    </Screen>
  );
}

async function Back({ params }: { params: Props["params"] }) {
  const { id } = await params;
  return <BackBar href={`/people/${id}`} title="Report or block" />;
}

export default function ReportPage(props: Props) {
  return (
    <>
      <Suspense fallback={null}>
        <Back params={props.params} />
      </Suspense>
      <Suspense fallback={<p className="p-5 text-muted">Loading…</p>}>
        <Report params={props.params} searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
