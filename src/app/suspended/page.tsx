import { signOut } from "@/auth";
import { DeleteAccountButton } from "@/components/DeleteAccountButton";
import { Lead, Screen, Title, btnSecondary } from "@/components/ui";
import { ISSUES_URL, SUPPORT_EMAIL } from "@/lib/support";

export const metadata = { title: "Account suspended - BuildNear" };

// Where a suspended person lands. They can still read why, ask for a review, and delete their data.
export default function SuspendedPage() {
  return (
    <Screen className="pt-[calc(4rem+env(safe-area-inset-top))]">
      <Title>Your account is suspended.</Title>
      <Lead className="mt-4">Someone reported your account and we found that it broke the community rules. Other people can no longer see you. If you think this is a mistake, <a className="underline" href={SUPPORT_EMAIL ? `mailto:${SUPPORT_EMAIL}` : ISSUES_URL}>contact us</a>.</Lead>
      <div className="mt-10 flex flex-col gap-3">
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button type="submit" className={btnSecondary}>Sign out</button>
        </form>
        <DeleteAccountButton />
      </div>
    </Screen>
  );
}
