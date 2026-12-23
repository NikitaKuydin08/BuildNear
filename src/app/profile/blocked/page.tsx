import { Suspense } from "react";
import { Avatar } from "@/components/Avatar";
import { BackBar, Lead, Screen, Title, btnSecondary } from "@/components/ui";
import { unblock } from "@/app/people/[id]/report/actions";
import { listBlocked } from "@/lib/safety";
import { requireUserId } from "@/lib/session";

type Props = PageProps<"/profile/blocked">;

const DONE: Record<string, string> = {
  both: "Report sent and person blocked. Thank you for telling us.",
  reported: "Report sent. Thank you for telling us.",
  blocked: "Person blocked. They are not told.",
};

async function Blocked({ searchParams }: { searchParams: Props["searchParams"] }) {
  const sp = await searchParams;
  const people = await listBlocked(await requireUserId("/profile/blocked"));
  const done = typeof sp.done === "string" ? DONE[sp.done] : undefined;
  return (
    <>
      {done && <p role="status" className="mt-4 rounded-[14px] bg-lilac p-4 text-[14px] font-semibold text-purple">{done}</p>}
      {people.length === 0 ? (
        <p className="mt-6 text-[14px] text-muted">You haven’t blocked anyone.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {people.map((p) => (
            <li key={p.id} className="flex items-center gap-4 rounded-[18px] bg-card p-4">
              <Avatar userId={p.id} name={p.name} photoAt={p.photoAt} size={56} />
              <p className="min-w-0 flex-1 truncate text-[16px] font-semibold">{p.name}</p>
              <form action={unblock}>
                <input type="hidden" name="userId" value={p.id} />
                <button type="submit" aria-label={`Unblock ${p.name}`} className={`${btnSecondary} !min-h-11 !w-auto`}>Unblock</button>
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
      <BackBar href="/profile" title="Blocked people" />
      <Screen>
        <Title size={30} className="mt-4">Your space, your call.</Title>
        <Lead className="mt-3">Blocked people can’t see you, find you nearby or write to you.</Lead>
        <Suspense fallback={<p className="mt-6 text-muted">Loading…</p>}>
          <Blocked searchParams={props.searchParams} />
        </Suspense>
      </Screen>
    </>
  );
}
