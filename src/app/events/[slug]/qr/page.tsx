import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LiveQr } from "@/components/LiveQr";
import { T } from "@/i18n/client";
import { requireAdmin } from "@/lib/organizer";
import { getEventBySlug } from "@/lib/queries";

// Admin screen: show it on a projector or print it. Only admins can open it, because the QR
// lets anyone who sees it check in.
async function QrView({ params }: { params: PageProps<"/events/[slug]/qr">["params"] }) {
  const { slug } = await params;
  const meId = await requireAdmin(`/events/${slug}/qr`);
  const event = await getEventBySlug(slug, meId);
  if (!event) notFound();

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-2xl font-semibold">{event.title}</h1>
      <p className="text-muted"><T>Scan to check in. The QR changes every 30 seconds.</T></p>
      <LiveQr slug={slug} />
      <div className="mt-2 w-full max-w-sm rounded-[18px] bg-card p-4">
        <p className="text-xs text-muted"><T>QR not working for someone? Give them this code to type in.</T></p>
        <p className="mt-1 font-mono text-2xl font-semibold tracking-widest">{event.checkInCode}</p>
      </div>
    </div>
  );
}

export default function QrPage(props: PageProps<"/events/[slug]/qr">) {
  return (
    <main className="flex flex-col gap-4 p-4">
      <Suspense fallback={<p className="text-muted"><T>Loading…</T></p>}>
        <QrView params={props.params} />
      </Suspense>
    </main>
  );
}
