import Image from "next/image";
import { Icon } from "@/components/ui";
import { T } from "@/i18n/client";
import { msg } from "@/i18n/msg";
import { SPECIAL_BADGES, specialSrc, type BadgeFacts } from "@/lib/special-badges";

// The special badges. Your own shelf also shows the locked ones and how to earn them;
// on someone else's profile only earned, public ones appear.
export function SpecialBadges({ facts, own = false }: { facts: BadgeFacts; own?: boolean }) {
  const items = SPECIAL_BADGES.map((b) => ({ b, got: b.earned(facts) })).filter((x) => own || (x.got && !x.b.ownerOnly));
  if (items.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3">
      {items.map(({ b, got }) => (
        <li key={b.key} className={`flex flex-col items-center rounded-[18px] p-4 text-center ${got ? "bg-card" : "border border-dashed border-line"}`}>
          <Image src={specialSrc(b.key)} alt="" width={120} height={100} unoptimized className={`h-auto w-full max-w-[120px] ${got ? "" : "opacity-35 grayscale"}`} />
          <p className="mt-2 flex items-center gap-1 text-[14px] font-semibold">
            {!got && <Icon name="lock" size={13} />}
            <T>{b.name}</T>
            {!got && <span className="sr-only"><T>(locked)</T></span>}
          </p>
          <p className="mt-0.5 text-[12px] leading-[16px] text-muted"><T>{got ? (own ? b.story : msg("Earned")) : b.how}</T></p>
        </li>
      ))}
    </ul>
  );
}
