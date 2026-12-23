import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { BackBar, Lead, Screen, Title, btnPrimary, inputCls } from "@/components/ui";
import { T } from "@/i18n/client";
import { reviewLoginEnabled } from "@/lib/review-login";
import { currentAccount } from "@/lib/session";
import { reviewSignIn } from "./actions";

export const metadata = { title: "App review - BuildNear" };

// Sign-in for Apple's app reviewer. It opens a made-up world that real people never see (see lib/test-world.ts).
async function ReviewForm({ searchParams }: { searchParams: PageProps<"/review">["searchParams"] }) {
  await connection();
  if (!reviewLoginEnabled()) notFound();
  if (await currentAccount()) redirect("/people");
  const failed = !!(await searchParams).error;

  return (
    <form action={reviewSignIn} className="mt-8 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        <T>User name</T>
        <input name="user" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={inputCls} />
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        <T>Password</T>
        <input name="password" type="password" required autoComplete="current-password" className={inputCls} />
      </label>
      {failed && <p role="alert" className="text-[13px] text-red-600"><T>That user name or password is not right.</T></p>}
      <button type="submit" className={btnPrimary}><T>Sign in</T></button>
    </form>
  );
}

export default function ReviewPage(props: PageProps<"/review">) {
  return (
    <>
      <BackBar href="/" title={<T>App review</T>} />
      <Screen>
        <Title><T>For the app review team</T></Title>
        <Lead className="mt-3"><T>This opens a demo account with made-up people and events.</T></Lead>
        <Suspense fallback={<p className="mt-8 text-muted"><T>Loading…</T></p>}>
          <ReviewForm searchParams={props.searchParams} />
        </Suspense>
      </Screen>
    </>
  );
}
