import { msg } from "../i18n/msg.ts";

// One-off badges for moments, next to the leveled field badges in badge-levels.ts.
// Nothing is stored: each badge is worked out from data the app already has, so people keep what they did before this existed.
// Art lives in public/badges/special/<key>.svg.
export type BadgeFacts = {
  // Events the person really checked in to.
  events: number;
  // Different badge fields among those events.
  fields: number;
  // Different people they share an accepted introduction with.
  connections: number;
  // They picked a proudest project on their profile.
  proudest: boolean;
};

export const SPECIAL_BADGES: {
  key: string;
  name: string;
  // Shown once earned.
  story: string;
  // Shown while locked.
  how: string;
  // Seen only by its owner: these say something about who a person has been talking to.
  ownerOnly?: boolean;
  earned: (f: BadgeFacts) => boolean;
}[] = [
  { key: "first-chapter", name: msg("First chapter"), story: msg("You walked into the room."), how: msg("Check in at your first event"), earned: (f) => f.events >= 1 },
  { key: "first-hello", name: msg("First hello"), story: msg("One of you said hi. The other said yes."), how: msg("Share an accepted introduction"), ownerOnly: true, earned: (f) => f.connections >= 1 },
  { key: "proudest-work", name: msg("Proudest work"), story: msg("You showed what you care about."), how: msg("Add your proudest project"), earned: (f) => f.proudest },
  { key: "all-rounder", name: msg("All-rounder"), story: msg("Curiosity took you to three fields."), how: msg("Check in at events in 3 fields"), earned: (f) => f.fields >= 3 },
  { key: "connector", name: msg("Connector"), story: msg("Five people you can call on."), how: msg("Connect with 5 builders"), ownerOnly: true, earned: (f) => f.connections >= 5 },
];

export const specialSrc = (key: string) => `/badges/special/${key}.svg`;
