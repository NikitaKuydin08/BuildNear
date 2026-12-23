import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { BackBar, Lead, Screen, Title, btnSecondary } from "@/components/ui";
import { unblock } from "@/app/people/[id]/report/actions";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { getT } from "@/i18n/server";
import { listBlocked } from "@/lib/safety";
import { requireUserId } from "@/lib/session";

type Props = PageProps<"/profile/blocked">;

const DONE: Record<string, string> = {
  both: msg("Report sent and person blocked. Thank you for telling us."),
  reported: msg("Report sent. Thank you for telling us."),
  blocked: msg("Person blocked. They are not told."),
};

async function Blocked({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const me = await requireUserId("/profile/blocked");
  const [t, people] = await Promise.all([getT(), listBlocked(me)]);
  const done = typeof sp.done === "string" ? DONE[sp.done] : undefined;
  return (
    <>
      {done && <p role="status" className="mt-4 rounded-[14px] bg-lilac p-4 text-[14px] font-semibold text-purple"><T>{done}</T></p>}
      {people.length === 0 ? (
        <p className="mt-6 text-[14px] text-muted"><T>You haven’t blocked anyone.</T></p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-4 rounded-[18px] bg-card p-4">
              <Avatar userId={p.id} name={p.name} photoAt={p.photoAt} size={56} />
              <p className="min-w-0 flex-1 truncate text-[16px] font-semibold">{p.name}</p>
              <form action={unblock}>
                <input type="hidden" name="userId" value={p.id} />
                <button type="submit" aria-label={t("Unblock {name}", { name: p.name })} className={`${btnSecondary} !min-h-11 !w-auto`}><T>Unblock</T></button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function BlockedPage(props: Props) {
  return (
    <>
      <BackBar href="/profile" title={<T>Blocked people</T>} />
      <Screen>
        <Title size={30} className="mt-4"><T>Your space, your call.</T></Title>
        <Lead className="mt-3"><T>Blocked people can’t see you, find you nearby or write to you.</T></Lead>
        <Suspense fallback={<p className="mt-6 text-muted"><T>Loading…</T></p>}>
          <Blocked searchParams={props.searchParams} />
        </Suspense>
      </Screen>
    </>
  );
}
