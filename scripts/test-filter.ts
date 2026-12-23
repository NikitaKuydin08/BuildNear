import assert from "node:assert/strict";
import { isObjectionable } from "../src/lib/objectionable.ts";

const refused = ["you are a FAGGOT", "send nudes", "Send   nude", "n1gger", "kill yourself", "I'll kill you", "f\u200baggot", "шлюха", "Убью тебя", "ไปเย็ดกัน", "dick-pic"];
const allowed = [
  "Hey Ann! I'm building with C++. Want to compare notes?", "This damn compiler", "Scunthorpe classifier", "I will kill the process", "kill -9",
  "grape juice startup", "5 apps, 100% Rust", "assassin's creed fan", "Привет! Делаю компилятор", "สวัสดีครับ ผมทำแอป", "", "tracking drapes",
];
for (const t of refused) assert.equal(isObjectionable(t), true, `should refuse: ${t}`);
for (const t of allowed) assert.equal(isObjectionable(t), false, `should allow: ${t}`);
console.log(`filter ok (${refused.length} refused, ${allowed.length} allowed)`);
