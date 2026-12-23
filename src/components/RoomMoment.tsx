import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/ui";
import { matchSpots, otherSpots, type Spot } from "@/lib/room";
import "./room.css";

type Face = { id: string; name: string; photoAt: Date | null };

const MAX_FACES = 5;
const MAX_DOTS = 14;
// The wave leaves you at 200 ms and moves outwards at this speed; everything it reaches wakes up then.
const reachedAt = (r: number) => 200 + r * 4;

const place = (s: Spot, delay: number) => ({ left: `calc(50% + ${s.x}px)`, top: `calc(50% + ${s.y}px)`, "--delay": `${delay}ms` }) as React.CSSProperties;

// The moment after check-in: a wave goes from you through the room, and the people who match you light up.
// Each picture is a real person here and each dot is one of the others. Moved only by CSS (room.css),
// so it stays smooth on a slow phone, and with reduced motion the finished picture is simply there.
export function RoomMoment({ me, matches, others }: { me: Face; matches: Face[]; others: number }) {
  const faces = matches.slice(0, MAX_FACES);
  const more = matches.length - faces.length;
  const spots = matchSpots(faces.length + (more > 0 ? 1 : 0));
  const dots = otherSpots(Math.min(others, MAX_DOTS), spots);
  const wakes = (i: number) => reachedAt(spots[i].r) + i * 90;
  // A new key when the first match walks in, so the wave goes out again for them.
  const wave = matches.length > 0 ? "found" : "listening";

  return (
    <div className="relative h-[268px] w-full">
      {[0, 1, 2].map((i) => (
        <span key={`${wave}-${i}`} aria-hidden className={`room-wave ${wave === "listening" ? "room-wave-slow" : ""}`} style={{ "--i": i } as React.CSSProperties} />
      ))}
      {dots.map((s, i) => (
        <span key={i} aria-hidden className="room-dot" style={place(s, reachedAt(s.r))} />
      ))}
      {spots.map((s, i) => (
        <span key={faces[i]?.id ?? "more"} aria-hidden className="room-line" style={{ width: s.r, rotate: `${s.angle}rad`, "--delay": `${wakes(i) - 200}ms` } as React.CSSProperties} />
      ))}

      <div className="room-you">
        <Avatar userId={me.id} name={me.name} photoAt={me.photoAt} size={76} round />
        <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-yellow text-[#202127] ring-3 ring-bg">
          <Icon name="check" size={16} />
        </span>
      </div>

      {faces.map((p, i) => (
        <Link key={p.id} href={`/people/${p.id}`} className="room-face rounded-full" style={place(spots[i], wakes(i))}>
          <Avatar userId={p.id} name={p.name} photoAt={p.photoAt} size={56} round />
          <span className="sr-only">{p.name}</span>
        </Link>
      ))}
      {more > 0 && (
        <span className="room-face" style={place(spots[faces.length], wakes(faces.length))}>
          <span className="flex size-14 items-center justify-center rounded-full bg-lavender text-[15px] font-semibold text-purple">+{more}</span>
        </span>
      )}
    </div>
  );
}
