import { connection } from "next/server";
import { auth, signOut } from "@/auth";
import { T } from "@/i18n/client";

// In the footer of every screen, so signing out never depends on the profile page opening.
// It looks only at the session cookie, not at the database: it must also work when the account behind the cookie is gone.
export async function SignOutLink() {
  await connection();
  if (!(await auth())) return null;
  return (
    <form
      className="inline"
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    >
      {" · "}
      <button type="submit" className="py-2 underline underline-offset-2"><T>Sign out</T></button>
    </form>
  );
}
