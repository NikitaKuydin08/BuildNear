// npm run i18n         collects every translatable text of the app into src/i18n/messages/en.json, then checks the languages.
// npm run i18n:check   only checks: nothing is written, and it fails when something is wrong.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";
import { LANGUAGES, type Dictionary } from "../src/i18n/core";

const SRC = "src/";
const DIR = "src/i18n/messages/";
const checkOnly = process.argv.includes("--check");

// Screens that are English on purpose for now: organizer-only pages, the badge and wallet screens that are being replaced,
// and the privacy notice, which is translated once its new text is final.
const ENGLISH_ONLY = /^(app\/admin|app\/badges|app\/privacy|components\/BadgeShelf|components\/AutoCheckIn|components\/FeedFilters)/;
// Names that are the same in every language.
const NAMES = /^(buildnear|WhatsApp|Telegram|LinkedIn|HH|MM|you@example\.com|@username|Python, React, Figma)$/;

const found: Dictionary = {};
const hardCoded: string[] = [];

const literal = (n: ts.Node | undefined): string | undefined =>
  n && ts.isParenthesizedExpression(n) ? literal(n.expression) : n && ts.isStringLiteralLike(n) ? n.text : undefined;

// <T>…</T>: the text exactly as React receives it (JSX joins lines with one space and reads entities such as &amp;).
function childText(el: ts.JsxElement) {
  const js = ts.transpileModule(`x(${el.getText()})`, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ESNext } }).outputText;
  const call = (ts.createSourceFile("t.js", js, ts.ScriptTarget.ESNext, true).statements[0] as ts.ExpressionStatement).expression as ts.CallExpression;
  const children = (call.arguments[0] as ts.CallExpression).arguments.slice(2);
  return children.length === 1 ? literal(children[0]) : undefined;
}

function visit(node: ts.Node, file: string) {
  const at = () => `${SRC}${file}:${node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  if (ts.isJsxElement(node) && node.openingElement.tagName.getText() === "T") {
    const text = childText(node);
    if (text) found[text] = text;
    // Values may contain more <T>; the text itself is done.
    node.openingElement.attributes.forEachChild((c) => visit(c, file));
    if (!text) node.children.forEach((c) => visit(c, file));
    return;
  }
  if (ts.isCallExpression(node)) {
    const name = node.expression.getText();
    if (name === "t" || name === "msg") {
      const text = literal(node.arguments[0]);
      if (text) found[text] = text;
    } else if (name === "t.n") {
      const [one, other] = [literal(node.arguments[1]), literal(node.arguments[2])];
      if (one && other) found[other] = { one, other };
    }
  }
  if (!ENGLISH_ONLY.test(file)) {
    const text = ts.isJsxText(node)
      ? node.text.trim()
      : ts.isJsxAttribute(node) && /^(placeholder|aria-label|alt|title|sub|body)$/.test(node.name.getText()) && node.initializer && ts.isStringLiteral(node.initializer)
        ? node.initializer.text
        : "";
    if (/\p{L}{2}/u.test(text) && !NAMES.test(text)) hardCoded.push(`${at()}  ${text.replace(/\s+/g, " ").slice(0, 80)}`);
  }
  node.forEachChild((c) => visit(c, file));
}

for (const file of readdirSync(SRC, { recursive: true }).map(String).sort()) {
  if (!/\.tsx?$/.test(file) || file.startsWith("i18n/")) continue;
  visit(ts.createSourceFile(file, readFileSync(SRC + file, "utf8"), ts.ScriptTarget.ESNext, true), file);
}

const problems: string[] = [];
const english = JSON.stringify(Object.fromEntries(Object.entries(found).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2) + "\n";
if (!checkOnly) writeFileSync(DIR + "en.json", english);
else if (readFileSync(DIR + "en.json", "utf8") !== english) problems.push("en.json is out of date: run npm run i18n");

const holes = (s: string) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort().join(" ");
console.log(`${Object.keys(found).length} texts in the app`);
for (const { code, name } of LANGUAGES) {
  if (code === "en") continue;
  const dict = JSON.parse(readFileSync(`${DIR}${code}.json`, "utf8")) as Dictionary;
  const missing = Object.keys(found).filter((k) => !(k in dict));
  const unused = Object.keys(dict).filter((k) => !(k in found));
  // The plural forms this language uses for everyday numbers, e.g. one/few/many in Russian.
  const rules = new Intl.PluralRules(code);
  const needed = new Set(Array.from({ length: 201 }, (_, n) => rules.select(n)));
  for (const [key, source] of Object.entries(found)) {
    const value = dict[key];
    if (value === undefined) continue;
    const forms = typeof value === "string" ? [value] : Object.values(value);
    for (const form of forms) if (holes(form) !== holes(key)) problems.push(`${code}: {placeholders} differ in "${key}" -> "${form}"`);
    if (typeof source === "string" ? typeof value !== "string" : typeof value === "string" ? needed.size > 1 : [...needed].some((c) => !value[c]))
      problems.push(`${code}: "${key}" needs these forms: ${typeof source === "string" ? "one text" : [...needed].join(", ")}`);
  }
  console.log(`${code} ${name}: ${missing.length} missing, ${unused.length} no longer used`);
  for (const k of missing) console.log(`   missing: ${JSON.stringify(k)}`);
  for (const k of unused) console.log(`   unused:  ${JSON.stringify(k)}`);
}
if (hardCoded.length) console.log(`\nText that is not translatable yet (wrap it in <T>…</T> or t("…")):\n   ${hardCoded.join("\n   ")}`);
if (problems.length) console.error(`\nProblems:\n   ${problems.join("\n   ")}`);
process.exitCode = problems.length ? 1 : 0;
