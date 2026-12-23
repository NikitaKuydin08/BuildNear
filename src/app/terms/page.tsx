import Link from "next/link";
import { BackBar } from "@/components/ui";

export const metadata = { title: "Terms & community rules - BuildNear" };

const h2 = "mt-6 text-lg font-semibold";
const p = "mt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300";

export default function TermsPage() {
  return (
    <>
    <BackBar href="/" title="Terms &amp; community rules" />
    <main className="px-5 pb-10">
      <p className={p}>BuildNear introduces people who build things. By signing in you agree to these rules. They were written by the developer, not a lawyer.</p>

      <h2 className={h2}>Who can use it</h2>
      <p className={p}>You must be 18 or older, use your own identity, and keep one account.</p>

      <h2 className={h2}>What is not allowed</h2>
      <p className={p}>There is no tolerance for objectionable content or abusive people. That means:</p>
      <ul className="list-disc pl-5">
        {[
          "harassment, threats, bullying or hate speech",
          "sexual content, or unwanted romantic or sexual messages",
          "spam, scams, or selling to people who did not ask",
          "pretending to be someone else",
          "sharing another person’s contacts, photos or location without their permission",
          "anything illegal where you are",
        ].map((x) => (
          <li key={x} className="mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">{x}</li>
        ))}
      </ul>

      <h2 className={h2}>What happens when someone breaks a rule</h2>
      <p className={p}>You can report or block anyone from their profile or your chat. We act on reports within 24 hours: we remove the content and suspend the account of the person who posted it.</p>

      <h2 className={h2}>Your content</h2>
      <p className={p}>What you write stays yours. You let BuildNear show it to the people described in the <Link href="/privacy" className="underline">privacy notice</Link>, and only for that.</p>

      <h2 className={h2}>Meeting people</h2>
      <p className={p}>We do not check who people are. Meet in public places and trust your judgement. BuildNear is provided as it is, without guarantees, as far as the law allows.</p>

      <h2 className={h2}>Leaving</h2>
      <p className={p}>You can delete your account at any time at the bottom of your profile. Questions: see <Link href="/support" className="underline">Help</Link>.</p>
    </main>
    </>
  );
}
