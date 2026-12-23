import { Suspense } from "react";
import Link from "next/link";
import { signOut } from "@/auth";
import { LanguagePicker } from "@/components/LanguagePicker";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BackBar, Eyebrow, Screen, Title, btnPrimary, btnSecondary, firstName, inputCls } from "@/components/ui";
import { AiConsent } from "@/components/AiConsent";
import { DownloadDataButton } from "@/components/DownloadDataButton";
import { FieldPicker } from "@/components/FieldPicker";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { brainEnabled } from "@/lib/brain";
import { FIELD_KEYS } from "@/lib/fields";
import { T } from "@/i18n/client";
import { getT } from "@/i18n/server";
import { signedInWith } from "@/lib/signed-in-with";
import { isAdminLogin } from "@/lib/organizer";
import { getUser, listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { OtherProjects } from "@/components/OtherProjects";
import { PhotoUpload } from "@/components/PhotoUpload";
import { ProudestProject } from "@/components/ProudestProject";
import { saveProfile } from "./actions";

// Your builder profile. The Figma kit only has the review step (02); this full editor uses the same parts.
const input = inputCls;
const label = "flex flex-col gap-2 text-[11px] font-semibold uppercase tracking-[1.1px] text-muted";
const hint = "mt-1 text-[12px] font-normal normal-case tracking-normal text-muted";
const card = "flex flex-col gap-4 rounded-[18px] bg-card p-5";
const outlineBtn = btnSecondary;

async function ProfileForm({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const sp = await searchParams;
  const userId = await requireUserId();
  const [t, me, mine] = await Promise.all([getT(), getUser(userId), listProjects(userId)]);
  if (!me) return <p><T>Profile not found.</T></p>;

  const proudest = mine.find((p) => p.featured) ?? null;
  const others = mine.filter((p) => !p.featured);
  const extraTopics = me.topics.filter((t) => !FIELD_KEYS.includes(t));

  return (
    <form action={saveProfile} className="flex flex-col gap-4">
      <section className={card}>
        <PhotoUpload userId={me.id} name={me.name} photoAt={me.photoAt ? me.photoAt.getTime() : null} />
        <div>
          <p className="text-[18px] font-semibold">{me.name}</p>
          <p className="text-[12px] text-muted">{signedInWith(t, me)}</p>
          <p className="mt-2 text-[13px] leading-[19px] text-muted">{me.githubLogin ? t("Your stack comes from your public GitHub. Edit anything. Your contacts stay hidden until an intro is accepted.") : t("You write this profile yourself. The more you add, the better your matches. Your contacts stay hidden until an intro is accepted.")}</p>
          <Link href={`/people/${me.id}`} className="mt-2 inline-block text-[13px] font-semibold text-purple"><T>See how others see you</T></Link>
        </div>
      </section>

      <section className={card}>
        <div>
          <h2 className="text-[17px] font-semibold"><T>Fields you care about</T></h2>
          <p className={hint}><T>Tap all that fit. These are used to find people you would click with.</T></p>
        </div>
        <FieldPicker chosen={me.topics} />
        <label className={label}>
          <T>Something else? (comma separated)</T>
          <input name="topicsOther" defaultValue={extraTopics.join(", ")} className={input} />
        </label>
      </section>

      <section className={card}>
        <h2 className="text-[17px] font-semibold"><T>About you</T></h2>
        {/* A GitHub name is refreshed at every sign-in, so only people without GitHub edit it here. */}
        {!me.githubLogin && (
          <label className={label}>
            <T>Name</T>
            <input name="name" required maxLength={60} defaultValue={me.name} autoComplete="name" className={input} />
          </label>
        )}
        <label className={label}>
          <T>Builds with (comma separated)</T>
          <input name="stack" defaultValue={me.stack.join(", ")} className={input} />
        </label>
        <label className={label}>
          <T>I want to explore</T>
          <input name="tags" defaultValue={me.tags.join(", ")} placeholder={t("Creative tools, product design")} className={input} />
        </label>
        <label className={label}>
          <T>Meeting preference</T>
          <select name="meetPreference" defaultValue={me.meetPreference} className={input}>
            <option value="in_person"><T>Happy to meet in person</T></option>
            <option value="open"><T>Open to meeting</T></option>
            <option value="chat_first"><T>Chat first</T></option>
          </select>
        </label>
        <label className={label}>
          <T>Work status (optional)</T>
          <select name="workStatus" defaultValue={me.workStatus ?? ""} className={input}>
            <option value=""><T>Prefer not to say</T></option>
            <option value="employed"><T>Employed</T></option>
            <option value="looking"><T>Looking for a job</T></option>
            <option value="hiring"><T>Hiring</T></option>
          </select>
        </label>
      </section>

      <section className={card}>
        <div>
          <h2 className="text-[17px] font-semibold"><T>Your proudest project</T></h2>
          <p className={hint}><T>The one thing you want people to ask you about. It appears at the top of your profile and on your card.</T></p>
        </div>
        <ProudestProject
          canImport={!!me.githubLogin}
          initial={proudest ? { id: proudest.id, title: proudest.title, description: proudest.description, stack: proudest.stack.join(", "), url: proudest.url ?? "" } : null}
        />
      </section>

      <section className={card}>
        <div>
          <h2 className="text-[17px] font-semibold"><T>Other projects</T></h2>
          <p className={hint}><T>Up to 3. They appear on your profile, below your proudest project.</T></p>
        </div>
        <OtherProjects
          initial={others.slice(0, 3).map((p) => ({ id: p.id, title: p.title, description: p.description, stack: p.stack.join(", "), url: p.url ?? "" }))}
        />
      </section>

      <section className={card}>
        <div>
          <h2 className="text-[17px] font-semibold"><T>Contacts to share</T></h2>
          <p className={hint}><T>Optional. Shown only to a person whose intro you accept (or who accepts yours). Never on cards.</T></p>
        </div>
        <label className={label}>Telegram<input name="telegram" defaultValue={me.telegram ? `@${me.telegram}` : ""} placeholder="@username" autoCapitalize="none" className={input} /></label>
        <label className={label}>WhatsApp<input name="whatsapp" defaultValue={me.whatsapp ?? ""} placeholder="+66 81 234 5678" inputMode="tel" className={input} /></label>
        <label className={label}>LinkedIn<input name="linkedin" defaultValue={me.linkedin ?? ""} placeholder={t("linkedin.com/in/you or just your handle")} autoCapitalize="none" className={input} /></label>
        <label className={label}><T>Email</T><input name="contactEmail" type="email" defaultValue={me.contactEmail ?? ""} placeholder="you@example.com" autoCapitalize="none" className={input} /></label>
      </section>

      {brainEnabled() && <AiConsent checked={me.aiConsent} />}

      {sp.saved && <p className="text-[13px] font-semibold text-purple"><T>Saved.</T></p>}
      <button className={btnPrimary} type="submit">
        <T>Save</T>
      </button>
    </form>
  );
}

async function AdminLink() {
  const me = await getUser(await requireUserId());
  if (!me || !isAdminLogin(me.githubLogin)) return null;
  return <a href="/admin/events" className={outlineBtn}>Organizer tools</a>;
}

async function Hello() {
  const me = await getUser(await requireUserId("/profile"));
  return (
    <Title size={32} className="mt-3">
      <T values={{ name: me ? firstName(me.name) : <T>builder</T> }}>{"Nice to meet\nyou, {name}."}</T>
    </Title>
  );
}

export default function ProfilePage(props: PageProps<"/profile">) {
  return (
    <>
      <BackBar href="/people" title={<T>Your builder profile</T>} />
      <Screen className="gap-4">
      <div className="mb-3">
        <Eyebrow className="mt-2"><T>Make it yours</T></Eyebrow>
        <Suspense fallback={null}>
          <Hello />
        </Suspense>
      </div>
      <Suspense fallback={<p className="text-muted"><T>Loading…</T></p>}>
        <ProfileForm searchParams={props.searchParams} />
      </Suspense>
      <div className="flex min-h-[52px] items-center justify-between rounded-[14px] bg-card px-4">
        <span className="text-[15px] font-semibold"><T>Dark mode</T></span>
        <ThemeToggle />
      </div>
      <div className="flex min-h-[52px] items-center justify-between rounded-[14px] bg-card px-4">
        <span className="text-[15px] font-semibold"><T>Language</T></span>
        <LanguagePicker />
      </div>
      <Link href="/badges" className={outlineBtn}><T>My badges</T></Link>
      <Suspense fallback={null}>
        <AdminLink />
      </Suspense>
      <div className="flex flex-col gap-3">
        <Link href="/profile/blocked" className={outlineBtn}><T>Blocked people</T></Link>
        <Link href="/support" className={outlineBtn}><T>Help and rules</T></Link>
        <DownloadDataButton />
        <DeleteAccountButton />
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button className={outlineBtn} type="submit"><T>Sign out</T></button>
        </form>
      </div>
      </Screen>
    </>
  );
}
