import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { githubToken, listMyRepos } from "@/lib/github";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { getUser, listProjects } from "@/lib/queries";
import { requireUserId } from "@/lib/session";
import { importRepo } from "./actions";
import { removeProjectFromList } from "../actions";

const ERRORS: Record<string, string> = {
  token: msg("GitHub access is missing. Sign out and sign in again, then come back here."),
  repo: msg("That repository could not be read."),
  dup: msg("That repository is already in your projects."),
  full: msg("You already have 3 other projects. Remove one on your profile first."),
};

async function RepoList({ searchParams }: { searchParams: PageProps<"/profile/repos">["searchParams"] }) {
  const sp = await searchParams;
  const me = await getUser(await requireUserId("/profile/repos"));
  const token = await githubToken();
  if (!me) return null;
  // Signed in without GitHub: there are no repositories to import.
  if (!me.githubLogin) redirect("/profile");
  if (!token) return <p className="text-sm text-muted"><T>{ERRORS.token}</T></p>;

  const [{ repos, hasInstallation }, mine] = await Promise.all([listMyRepos(me.githubLogin, token), listProjects(me.id)]);
  // A repo counts as added when a project with its name exists (the same rule the import uses to refuse duplicates).
  const added = new Map(mine.map((p) => [p.title, p]));
  // The app's own install page, where the person picks which private repos to share. Slug = github.com/apps/<slug>.
  const slug = process.env.GITHUB_APP_SLUG || "buildnear";
  const manage = `https://github.com/apps/${slug}/installations/new`;
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <>
      {error && <p className="text-sm text-red-600"><T>{error}</T></p>}
      {sp.removed && <p className="text-sm text-green-700 dark:text-green-400"><T>Project removed.</T></p>}
      <p className="text-sm text-muted">
        <T>Pick a repository to add it as a project. Only its name, description (or the first paragraph of its README) and main language are copied, never its code. A private repository shows no link.</T>
      </p>
      <a href={manage} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center rounded-[14px] border border-line bg-card px-6 text-sm font-medium">
        <T>{hasInstallation ? msg("Give access to more repositories") : msg("Give access to private repositories")}</T>
      </a>
      {repos.length === 0 && <p className="text-muted"><T>No repositories found.</T></p>}
      <ul className="flex flex-col gap-3">
        {repos.map((r) => (
          <li key={r.full_name} className="rounded-[18px] bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate font-medium">{r.name}</p>
              {r.private && <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-xs"><T>Private</T></span>}
            </div>
            {r.description && <p className="mt-1 text-sm text-muted">{r.description}</p>}
            {r.language && <p className="mt-1 text-xs text-muted">{r.language}</p>}
            {added.has(r.name) ? (
              <form action={removeProjectFromList} className="mt-3 flex items-center justify-between gap-2">
                <input type="hidden" name="id" value={added.get(r.name)!.id} />
                <p className="text-sm font-medium text-green-700 dark:text-green-400">
                  <T>{added.get(r.name)!.featured ? msg("Added ✓ as your proudest project") : msg("Added ✓")}</T>
                </p>
                <ConfirmSubmit message={<T>Remove this project from your profile?</T>} className="min-h-11 rounded-[14px] border border-line bg-card px-4 text-sm font-medium">
                  <T>Remove</T>
                </ConfirmSubmit>
              </form>
            ) : (
              <form action={importRepo} className="mt-3 flex gap-2">
                <input type="hidden" name="fullName" value={r.full_name} />
                <button name="as" value="proudest" className="min-h-11 flex-1 rounded-[14px] bg-yellow px-4 text-sm font-semibold text-[#202127]">
                  <T>Proudest project</T>
                </button>
                <button name="as" value="other" className="min-h-11 flex-1 rounded-[14px] border border-line bg-card px-4 text-sm font-medium">
                  <T>Add</T>
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ReposPage(props: PageProps<"/profile/repos">) {
  return (
    <main className="flex flex-col gap-4 p-4">
      <Link href="/profile" className="text-sm underline"><T>← Back to profile</T></Link>
      <h1 className="text-2xl font-semibold"><T>Import from GitHub</T></h1>
      <Suspense fallback={<p className="text-muted"><T>Loading…</T></p>}>
        <RepoList searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
