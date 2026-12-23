import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { appleEnabled, auth, googleEnabled, signIn } from "@/auth";
import { AppleLogo } from "@/components/AppleLogo";
import { GoogleLogo } from "@/components/GoogleLogo";
import { NativeSignIn } from "@/components/NativeSignIn";
import { TopBar } from "@/components/TopBar";
import { Eyebrow, Icon, Lead, Poster, Screen, Title, btnPrimary, btnSecondary } from "@/components/ui";
import { eventCounts, getEventBySlug } from "@/lib/queries";
import { safePath } from "@/lib/session";

// Apple's rules for a custom button: its logo, black (or white on dark), and as large as the other sign-in buttons.
const btnApple =
  "flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-black px-5 text-[15px] font-semibold text-white hover:opacity-90 dark:bg-white dark:text-black";

// Figma 01 · QR arrival. When the sign-in was opened from an event QR, the event card is shown; otherwise the plain welcome.
async function Arrival({ next }: { next: Promise<string | string[] | undefined> }) {
  await connection();
  const session = await auth();
  const target = safePath(await next);
  if (session?.user) redirect(target);

  const slug = target.match(/^\/events\/([^/?]+)\/checkin/)?.[1];
  const event = slug ? await getEventBySlug(decodeURIComponent(slug)) : null;
  const counts = event ? await eventCounts(event.id) : null;

  // GitHub fills the profile; Google and Apple cannot, so those people pass the setup screen first (it lets a finished profile straight through).
  // At the venue the check-in screen asks for the basics itself (the QR is short-lived).
  const setup = slug ? target : `/profile/setup?next=${encodeURIComponent(target)}`;
  // In the iPhone app's sign-in sheet the session goes back to the app first, and the app opens the setup screen (NativeSignIn below).
  const viaSetup = target.startsWith("/native/finish") ? target : setup;

  return (
    <>
      {event && counts && (
        <section className="mt-7 flex flex-col">
          <Poster title={event.title} startsAt={event.startsAt} />
          <p className="mt-[22px] text-[23px] font-semibold leading-[32px]">{event.title}</p>
          <p className="mt-1 text-[14px] leading-[20px] text-muted">
            {event.venue} · {counts.joined} {counts.joined === 1 ? "builder" : "builders"} joining
          </p>
        </section>
      )}

      <div className="mt-7 flex gap-[10px]">
        <span className="text-purple"><Icon name="shield" /></span>
        <div>
          <p className="text-[13px] font-semibold leading-[18px]">{event ? "Meet here. Keep your location private." : "Your contacts stay private."}</p>
          <p className="mt-1.5 text-[12px] leading-[17px] text-muted">
            {event ? "You choose when your profile becomes visible." : "They are shown only to people whose introduction you accept."}
          </p>
        </div>
      </div>

      <NativeSignIn next={setup} />

      <div className="web-only flex flex-col">
      <details className="mt-5 rounded-[16px] bg-card p-4 text-[12px] leading-[17px] text-muted">
        <summary className="cursor-pointer font-semibold text-ink">What GitHub will ask, in plain words</summary>
        <p className="mt-2">
          GitHub shows &quot;act on your behalf&quot; for every app. BuildNear is set up read-only: it reads your public profile (name, picture, public repos) and, only if you choose them,
          the repos you share. It cannot post, push, star, comment or change anything on your account.
        </p>
      </details>

      <form
        className="mt-8"
        action={async () => {
          "use server";
          await signIn("github", { redirectTo: target });
        }}
      >
        <button className={btnPrimary} type="submit">
          Continue with GitHub
        </button>
      </form>
      {appleEnabled && (
        <form
          className="mt-3"
          action={async () => {
            "use server";
            await signIn("apple", { redirectTo: viaSetup });
          }}
        >
          <button className={btnApple} type="submit">
            <AppleLogo /> Continue with Apple
          </button>
        </form>
      )}
      {googleEnabled && (
        <form
          className="mt-3"
          action={async () => {
            "use server";
            await signIn("google", { redirectTo: viaSetup });
          }}
        >
          <button className={btnSecondary} type="submit">
            <GoogleLogo /> Continue with Google
          </button>
        </form>
      )}
      {(appleEnabled || googleEnabled) && (
        <p className="mt-2 text-center text-[12px] text-muted">No GitHub? Use {[appleEnabled && "Apple", googleEnabled && "Google"].filter(Boolean).join(" or ")} and write your profile yourself.</p>
      )}
      <p className="mt-4 text-center text-[12px] text-muted">No download. No wallet needed.</p>
      </div>
      <p className="mt-3 text-center text-[11px] leading-[16px] text-muted">
        By signing in you agree to the <Link href="/terms" className="underline">community rules</Link> and the <Link href="/privacy" className="underline">privacy notice</Link>: what we collect, why, and how to delete it.
      </p>
      <Link href="/admin/events" className="mt-3 self-center text-[11px] text-muted underline">
        Staff
      </Link>
    </>
  );
}

export default function Home(props: PageProps<"/">) {
  return (
    <>
      <TopBar showMe={false} />
      <Screen>
        <Eyebrow className="mt-2">A room full of possibilities</Eyebrow>
        <Title size={36} className="mt-3">
          You’re in the
          <br />
          right room.
        </Title>
        <Lead className="mt-3">Meet the builders behind the projects.</Lead>
        <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
          <Arrival next={props.searchParams.then((sp) => sp.next)} />
        </Suspense>
      </Screen>
    </>
  );
}
