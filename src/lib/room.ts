import { scorePair, type Person } from "./match.ts";

// Who is in the room for one person, right after check-in: the people who match, best first, and how many others are here.
export function readRoom<P extends Person>(me: Person, here: P[]) {
  const scored = here.map((person) => ({ person, match: scorePair(me, person) }));
  const matches = scored.filter((s) => s.match.matches).sort((a, b) => b.match.score - a.match.score);

  // What comes up most often among the matches. Compared without upper/lower case, like the score.
  const seen = new Map<string, { label: string; n: number }>();
  for (const { match } of matches) {
    for (const label of new Set(match.shared)) {
      const key = label.toLowerCase();
      seen.set(key, { label, n: (seen.get(key)?.n ?? 0) + 1 });
    }
  }
  const shared = [...seen.values()].sort((a, b) => b.n - a.n).map((s) => s.label);

  return { matches: matches.map((m) => m.person), others: here.length - matches.length, shared };
}

export type Spot = { x: number; y: number; r: number; angle: number };

const at = (angle: number, r: number): Spot => ({ x: Math.round(Math.cos(angle) * r), y: Math.round(Math.sin(angle) * r), r, angle });

// Your check mark sits at the lower right of your picture.
const CHECK = at(Math.PI / 4, 44);

// Places around you, in px from the centre. Alternating distances, so the group looks gathered and not like a clock.
// The first and last place leave the widest gap at the check mark, whatever the number of people.
export function matchSpots(n: number): Spot[] {
  return Array.from({ length: n }, (_, i) => at(CHECK.angle + ((2 * i + 1) * Math.PI) / n, i % 2 ? 90 : 102));
}

// Small dots for everyone else. The golden angle spreads any number of them evenly; places under a picture or the check mark are skipped.
export function otherSpots(n: number, taken: Spot[]): Spot[] {
  const spots: Spot[] = [];
  for (let i = 0; spots.length < n && i < 200; i++) {
    const s = at(0.6 + i * 2.39996, 58 + ((i * 29) % 70));
    const free = [CHECK, ...taken].every((t) => Math.hypot(t.x - s.x, t.y - s.y) > 40) && spots.every((o) => Math.hypot(o.x - s.x, o.y - s.y) > 16);
    if (free) spots.push(s);
  }
  return spots;
}
