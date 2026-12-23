import { Suspense } from "react";
import Link from "next/link";
import { desc, eq, isNotNull, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import { reports, users } from "@/db/schema";
import { requireAdmin } from "@/lib/organizer";
import { REPORT_REASONS } from "@/lib/safety";
import { isReal } from "@/lib/test-world";
import { closeReport, setSuspended } from "./actions";

const fmt = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
const btn = "min-h-11 rounded-[14px] border border-line bg-card px-4 text-sm font-medium";

async function Reports() {
  await requireAdmin("/admin/reports");
  const db = getDb();
  const reporter = alias(users, "reporter");
  const rows = await db
    .select({ r: reports, name: users.name, suspendedAt: users.suspendedAt, by: reporter.name })
    .from(reports)
    .innerJoin(users, eq(reports.reportedId, users.id))
    .leftJoin(reporter, eq(reports.reporterId, reporter.id))
    // Reports the app reviewer sends about made-up people need no answer.
    .where(isReal(users.googleId))
    .orderBy(sql`${reports.resolvedAt} is not null`, desc(reports.createdAt))
    .limit(100);
  const suspended = await db.select({ id: users.id, name: users.name }).from(users).where(isNotNull(users.suspendedAt));

  return (
    <>
      {rows.length === 0 && <p className="text-muted">No reports.</p>}
      <ul className="flex flex-col gap-3">
        {rows.map(({ r, name, suspendedAt, by }) => (
          <li key={r.id} className={`rounded-[18px] bg-card p-4 ${r.resolvedAt ? "opacity-60" : ""}`}>
            <p className="font-medium">{name}: {REPORT_REASONS.find((x) => x.key === r.reason)?.label ?? r.reason}</p>
            {r.details && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{r.details}</p>}
            <p className="mt-1 text-xs text-muted">{fmt(r.createdAt)} · from {by ?? "a deleted account"}{r.resolvedAt ? " · closed" : ""}</p>
            {!r.resolvedAt && (
              <div className="mt-3 flex gap-2">
                <form action={closeReport}><input type="hidden" name="id" value={r.id} /><button className={btn} type="submit">Close, no action</button></form>
                {!suspendedAt && (
                  <form action={setSuspended}>
                    <input type="hidden" name="userId" value={r.reportedId} /><input type="hidden" name="on" value="1" />
                    <button className={`${btn} text-red-700 dark:text-red-400`} type="submit">Suspend {name}</button>
                  </form>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {suspended.length > 0 && (
        <section className="mt-4 flex flex-col gap-3">
          <h2 className="font-medium">Suspended</h2>
          {suspended.map((u) => (
            <form key={u.id} action={setSuspended} className="flex items-center justify-between rounded-[18px] bg-card p-4">
              <input type="hidden" name="userId" value={u.id} /><input type="hidden" name="on" value="0" />
              <span>{u.name}</span>
              <button className={btn} type="submit">Restore</button>
            </form>
          ))}
        </section>
      )}
    </>
  );
}

export default function AdminReportsPage() {
  return (
    <main className="flex flex-col gap-4 p-4">
      <h1 className="text-2xl font-semibold">Organizer: reports</h1>
      <p className="text-sm text-muted">The rules promise an answer within 24 hours.</p>
      <Link href="/admin/events" className="text-sm underline">Back to events</Link>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Reports />
      </Suspense>
    </main>
  );
}
