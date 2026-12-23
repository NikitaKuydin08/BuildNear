import Link from "next/link";
import { BackBar } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";

export const metadata = { title: "Terms & community rules - BuildNear" };

const h2 = "mt-6 text-lg font-semibold";
const p = "mt-2 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300";

export default function TermsPage() {
  return (
    <>
    <BackBar href="/" title={<T>Terms &amp; community rules</T>} />
    <main className="px-5 pb-10">
      <p className={p}><T>BuildNear introduces people who build things. By signing in you agree to these rules. They were written by the developer, not a lawyer.</T></p>

      <h2 className={h2}><T>Who can use it</T></h2>
      <p className={p}><T>You must be 18 or older, use your own identity, and keep one account.</T></p>

      <h2 className={h2}><T>What is not allowed</T></h2>
      <p className={p}><T>There is no tolerance for objectionable content or abusive people. That means:</T></p>
      <ul className="list-disc pl-5">
        {[
          msg("harassment, threats, bullying or hate speech"),
          msg("sexual content, or unwanted romantic or sexual messages"),
          msg("spam, scams, or selling to people who did not ask"),
          msg("pretending to be someone else"),
          msg("sharing another person’s contacts, photos or location without their permission"),
          msg("anything illegal where you are"),
        ].map((x) => (
          <li key={x} className="mt-1 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300"><T>{x}</T></li>
        ))}
      </ul>

      <h2 className={h2}><T>What happens when someone breaks a rule</T></h2>
      <p className={p}><T>You can report or block anyone from their profile or your chat. We act on reports within 24 hours: we remove the content and suspend the account of the person who posted it.</T></p>

      <h2 className={h2}><T>Your content</T></h2>
      <p className={p}><T values={{ notice: <Link href="/privacy" className="underline"><T>privacy notice</T></Link> }}>{"What you write stays yours. You let BuildNear show it to the people described in the {notice}, and only for that."}</T></p>

      <h2 className={h2}><T>Meeting people</T></h2>
      <p className={p}><T>We do not check who people are. Meet in public places and trust your judgement. BuildNear is provided as it is, without guarantees, as far as the law allows.</T></p>

      <h2 className={h2}><T>Leaving</T></h2>
      <p className={p}><T values={{ help: <Link href="/support" className="underline"><T>Help</T></Link> }}>{"You can delete your account at any time at the bottom of your profile. Questions: see {help}."}</T></p>
    </main>
    </>
  );
}
