import Link from "next/link";
import { T } from "@/i18n/client";

// Explicit permission before anything is sent to the Living Brain (a third-party AI). Always optional, never ticked for you.
export function AiConsent({ checked = false, className = "" }: { checked?: boolean; className?: string }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-[16px] border border-line bg-card p-4 ${className}`}>
      <input type="checkbox" name="aiConsent" defaultChecked={checked} className="mt-[2px] size-6 shrink-0 accent-purple" />
      <span className="text-[13px] leading-[19px] text-muted">
        <span className="font-semibold text-ink"><T>Use AI to find better matches (optional).</T></span>{" "}
        <T>
          Sends your name, username, stack, interests, project, event check-ins and the note from accepted
          introductions to Living Brain, an outside AI service. Never your contacts, chats or location.
        </T>{" "}
        <Link href="/privacy" className="underline"><T>Details</T></Link>
      </span>
    </label>
  );
}
