// Checks the badge rules: npm run test:badges
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { BADGE_FIELDS, BADGE_LEVELS, badgeSrc, levelIndex } from "../src/lib/badge-levels.ts";
import { SPECIAL_BADGES, specialSrc } from "../src/lib/special-badges.ts";

const level = (n: number) => BADGE_LEVELS[levelIndex(n)]?.name ?? null;
assert.deepEqual([0, 1, 2, 3, 4, 6, 7, 11, 12, 50].map(level), [null, "Newbie", "Explorer", "Explorer", "Researcher", "Researcher", "Veteran", "Veteran", "Legend", "Legend"]);

const none = { events: 0, fields: 0, connections: 0, proudest: false };
const got = (f: Partial<typeof none>) => SPECIAL_BADGES.filter((b) => b.earned({ ...none, ...f })).map((b) => b.key);
assert.deepEqual(got({}), []);
assert.deepEqual(got({ events: 1 }), ["first-chapter"]);
assert.deepEqual(got({ events: 3, fields: 2 }), ["first-chapter"]);
assert.deepEqual(got({ events: 3, fields: 3 }), ["first-chapter", "all-rounder"]);
assert.deepEqual(got({ connections: 4 }), ["first-hello"]);
assert.deepEqual(got({ connections: 5 }), ["first-hello", "connector"]);
assert.deepEqual(got({ proudest: true }), ["proudest-work"]);

// Every badge has its picture.
const art = [...BADGE_FIELDS.flatMap((f) => BADGE_LEVELS.map((l) => badgeSrc(f.folder, l.file))), ...SPECIAL_BADGES.map((b) => specialSrc(b.key))];
for (const src of art) assert.ok(existsSync(`public${src}`), `missing ${src}`);

console.log(`ok: badge rules and ${art.length} pictures`);
