import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FieldPicker } from "@/components/FieldPicker";
import { TopBar } from "@/components/TopBar";
import { Eyebrow, Lead, Screen, Title, btnPrimary, inputCls } from "@/components/ui";
import { getUser } from "@/lib/queries";
import { requireUserId, safePath } from "@/lib/session";
import { saveSetup } from "../actions";

const label = "flex flex-col gap-2 text-[11px] font-semibold uppercase tracking-[1.1px] text-muted";

// Google and Apple sign-in land here: they know a name at most, but not what someone builds, and matching needs that.
// Anyone who already has a profile passes straight through, so it is seen only the first time.
async function Setup({ searchParams }: { searchParams: PageProps<"/profile/setup">["searchParams"] }) {
  const next = safePath((await searchParams).next);
  const me = await getUser(await requireUserId(`/profile/setup?next=${encodeURIComponent(next)}`));
  if (!me) redirect("/");
  if (me.githubId || me.stack.length > 0 || me.topics.length > 0) redirect(next);

  return (
    <form action={saveSetup} className="mt-7 flex flex-col gap-6">
      <input type="hidden" name="next" value={next} />
      <label className={label}>
        Name
        <input name="name" required maxLength={60} defaultValue={me.name} autoComplete="name" className={inputCls} />
      </label>
      <label className={label}>
        Builds with (comma separated)
        <input name="stack" required maxLength={300} placeholder="Python, React, Figma" className={inputCls} />
      </label>
      <fieldset>
        <legend className="mb-3 text-[11px] font-semibold uppercase tracking-[1.1px] text-muted">Fields you care about</legend>
        <FieldPicker chosen={[]} />
      </fieldset>
      <label className={label}>
        I want to explore (optional)
        <input name="tags" maxLength={300} defaultValue={me.tags.join(", ")} placeholder="Creative tools, product design" className={inputCls} />
      </label>
      <button className={btnPrimary} type="submit">Continue</button>
      <Link href={next} className="self-center text-[13px] text-muted underline">Skip for now</Link>
    </form>
  );
}

export default function SetupPage(props: PageProps<"/profile/setup">) {
  return (
    <>
      <TopBar showMe={false} />
      <Screen>
        <Eyebrow className="mt-2">Make it yours</Eyebrow>
        <Title className="mt-3">What do you build?</Title>
        <Lead className="mt-3">This is how we find people you would click with. You can change it anytime in your profile.</Lead>
        <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
          <Setup searchParams={props.searchParams} />
        </Suspense>
      </Screen>
    </>
  );
}
