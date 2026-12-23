import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { appleEnabled, googleEnabled, signIn } from "@/auth";
import { AppleLogo } from "@/components/AppleLogo";
import { GoogleLogo } from "@/components/GoogleLogo";
import { NativeSignIn } from "@/components/NativeSignIn";
import { TopBar } from "@/components/TopBar";
import { Eyebrow, Icon, Lead, Poster, Screen, Title, btnPrimary, btnSecondary } from "@/components/ui";
import { LanguagePicker } from "@/components/LanguagePicker";
import { T } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { eventCounts, getEventBySlug } from "@/lib/queries";
import { reviewLoginEnabled } from "@/lib/review-login";
import { currentAccount, safePath } from "@/lib/session";

// Apple's rules for a custom button: its logo, black (or white on dark), and as large as the other sign-in buttons.
const btnApple =
  "flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-black px-5 text-[15px] font-semibold text-white hover:opacity-90 dark:bg-white dark:text-black";

// Figma 01 · QR arrival. When the sign-in was opened from an event QR, the event card is shown; otherwise the plain welcome.
async function Arrival({ next }: { next: Promise<string | string[] | undefined> }) {
  await connection();
  const t = await getT();
  const target = safePath(await next);
  if (await currentAccount()) redirect(target);

  const slug = target.match(/^\/events\/([^/?]+)\/checkin/)?.[1];
  const event = slug ? await getEventBySlug(decodeURIComponent(slug), null) : null;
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
            {event.venue} · {t.n(counts.joined, "{n} builder joining", "{n} builders joining")}
          </p>
        </section>
      )}

      <div className="mt-7 flex gap-[10px]">
        <span className="text-purple"><Icon name="shield" /></span>
        <div>
          <p className="text-[13px] font-semibold leading-[18px]">{event ? t("Meet here. Keep your location private.") : t("Your contacts stay private.")}</p>
          <p className="mt-1.5 text-[12px] leading-[17px] text-muted">
            {event ? t("You choose when your profile becomes visible.") : t("They are shown only to people whose introduction you accept.")}
          </p>
        </div>
      </div>

      <NativeSignIn next={setup} />

      <div className="web-only flex flex-col">
      <details className="mt-5 rounded-[16px] bg-card p-4 text-[12px] leading-[17px] text-muted">
        <summary className="cursor-pointer font-semibold text-ink"><T>What GitHub will ask, in plain words</T></summary>
        <p className="mt-2">
          <T>
            GitHub shows &quot;act on your behalf&quot; for every app. BuildNear is set up read-only: it reads your public profile (name, picture, public repos) and, only if you choose them,
            the repos you share. It cannot post, push, star, comment or change anything on your account.
          </T>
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
          <T>Continue with GitHub</T>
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
            <AppleLogo /> <T>Continue with Apple</T>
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
            <GoogleLogo /> <T>Continue with Google</T>
          </button>
        </form>
      )}
      {(appleEnabled || googleEnabled) && (
        <p className="mt-2 text-center text-[12px] text-muted">
          {t("No GitHub? Use {service} and write your profile yourself.", { service: appleEnabled && googleEnabled ? t("Apple or Google") : appleEnabled ? "Apple" : "Google" })}
        </p>
      )}
      <p className="mt-4 text-center text-[12px] text-muted"><T>No download needed.</T></p>
      </div>
      <p className="mt-3 text-center text-[11px] leading-[16px] text-muted">
        <T
          values={{
            rules: <Link href="/terms" className="underline"><T>community rules</T></Link>,
            notice: <Link href="/privacy" className="underline"><T>privacy notice</T></Link>,
          }}
        >
          {"By signing in you agree to the {rules} and the {notice}: what we collect, why, and how to delete it."}
        </T>
      </p>
      <Link href="/admin/events" className="mt-3 self-center text-[11px] text-muted underline">
        <T>Staff</T>
      </Link>
      {reviewLoginEnabled() && !target.startsWith("/native/finish") && (
        <Link href="/review" className="mt-3 self-center text-[11px] text-muted underline">
          <T>App review</T>
        </Link>
      )}
    </>
  );
}

export default function Home(props: PageProps<"/">) {
  return (
    <>
      <TopBar showMe={false} />
      <Screen>
        <Eyebrow className="mt-2"><T>A room full of possibilities</T></Eyebrow>
        <Title size={36} className="mt-3">
          <T>{"You’re in the\nright room."}</T>
        </Title>
        <Lead className="mt-3"><T>Meet the builders behind the projects.</T></Lead>
        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold"><T>Language</T></span>
          <LanguagePicker />
        </div>
        <Suspense fallback={<p className="mt-8 text-muted"><T>Loading…</T></p>}>
          <Arrival next={props.searchParams.then((sp) => sp.next)} />
        </Suspense>
      </Screen>
    </>
  );
}
