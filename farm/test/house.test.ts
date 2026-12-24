import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { call, type Op } from "../ops.ts";
import { houseOps } from "../ops/house.ts";
import { roundPick } from "../ops/round.ts";
import { readHouse, shapeFaults, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { gate } from "../../houses/react-vite/house/maker/gate.ts";
import { make, wordsOf } from "../../houses/react-vite/house/maker/make.ts";
import { nearTokens, pxOf, themesIn } from "../../houses/react-vite/house/maker/values.ts";
import { makeSandbox } from "./sandbox.ts";

const sandbox = makeSandbox("house");
const { root } = sandbox;
process.env.FARM_PRIVATE = join(root, ".private");
const DIR = "houses/try";
const at = (file: string) => join(root, DIR, file);
const read = (file: string) => readFileSync(at(file), "utf8");
const op = (name: string): Op => [...houseOps, roundPick].find((one) => one.name === name)!;
const ask = (name: string, input: object) => call(op(name), input, { root });
let placed: Placed;

before(async () => {
  const made = await ask("house_new", { dir: DIR, name: "Try", recipe: "quiet-porcelain", dark: "quiet-ink", parts: ["TextField"] });
  assert.ok(made.ok, JSON.stringify(made));
  placed = readHouse(at("house.json"));
});
after(() => sandbox.dispose());

const reds = () => gate(placed).red.map(({ at: file, says }) => `${file}: ${says}`).join("\n");
function planted(file: string, change: (text: string) => string, says: RegExp): void {
  const old = existsSync(at(file)) ? read(file) : null;
  const text = change(old ?? "");
  assert.notEqual(text, old, `the fault was never planted in ${file}`);
  mkdirSync(dirname(at(file)), { recursive: true });
  writeFileSync(at(file), text);
  try { make(placed); assert.match(reds(), says); } finally {
    if (old === null) rmSync(at(file)); else writeFileSync(at(file), old);
    make(placed);
  }
  assert.equal(reds(), "", "the house is green again");
}
const swap = (from: string, to: string) => (text: string) => text.replace(from, () => to);
const add = (more: string) => (text: string) => `${text}\n${more}\n`;

test("a new house starts with a guard that only warns", () => {
  assert.equal((JSON.parse(read("house.json")) as { guard?: string }).guard, "warn");
});

test("a new house is green, holds the first parts with their states, and each part knows its pages", async () => {
  assert.equal(reds(), "");
  const seen = await ask("house", { project: DIR });
  assert.ok(seen.ok);
  const { parts, red, drift } = seen.data as { parts: { name: string; states: boolean; pages: number; naked: number; version: number }[]; red: unknown[]; drift: unknown[] };
  assert.deepEqual(parts.map(({ name }) => name), ["badge", "button", "card", "icon", "inputs", "page"]);
  assert.ok(parts.every(({ states, naked, version }) => states && naked === 0 && version === 1));
  assert.equal(parts.find(({ name }) => name === "button")!.pages, 2);
  assert.equal(parts.find(({ name }) => name === "icon")!.pages, 2, "a part inside a part stands on the same pages");
  assert.deepEqual([red, drift], [[], []]);
});

const PAGE = "src/places/start/Start.tsx";
for (const [what, file, change, says] of [
  ["a class on a page", PAGE, swap("<Card>", '<Card className="x">'), /className on a page/],
  ["a style on a page", PAGE, swap("<Card>", "<Card style={{ margin: 4 }}>"), /style on a page/],
  ["a colour on a page", PAGE, swap('t("start.why")', '"#1B3229"'), /a colour: #1B3229/],
  ["a size on a page", PAGE, swap('t("start.why")', '"12px"'), /a size: 12px/],
  ["a raw element", PAGE, swap('{t("start.why")}', '<div>{t("start.why")}</div>'), /raw element <div>/],
  ["an own drawing", PAGE, swap('{t("start.why")}', '<svg viewBox="0 0 1 1" />'), /draws its own <svg>/],
  ["words on a page", PAGE, swap('{t("start.why")}', "Change a part"), /words on a page: Change a part/],
  ["a second copy on a page", PAGE, add("export const Button = () => null;"), /a second Button, the house has one/],
  ["a side door into the house", PAGE, add('import { Icon } from "../../../house/parts/icon/Icon";\nexport const x = Icon;'), /by a side door/],
  ["a note on a page", PAGE, add("// why"), /a note in the code/],
  ["a sheet outside the house", "src/places/start/start.css", () => ".x { gap: 0; }\n", /a style sheet outside the house/],
  ["a candidate taken by the app", PAGE, add('import { Button as Later } from "../../../house/rounds/button/1/a/Button";\nexport const y = Later;'), /takes a candidate that nobody has approved/],
  ["a candidate taken by a sheet", "house/lib/base.css", add('@import "../rounds/button/1/a/button.css";'), /takes a candidate that nobody has approved/],
  ["a second part of the same name", "house/parts/knob/Knob.tsx", () => 'export const Button = () => <button type="button" className="ds-knob" />;\n', /a second Button, button has one/],
  ["a part without style", "house/parts/knob/Knob.tsx", () => 'export const Knob = () => <button type="button" />;\n', /naked: no style/],
  ["a part without a drawn state", "house/parts/knob/Knob.tsx", () => 'export const Knob = () => <button type="button" />;\n', /naked: Knob has no drawn state/],
  ["what the maker did not make", "house/made/index.ts", add("export {};"), /^$/],
] as const) test(`${what} is red`, () => {
  if (what !== "what the maker did not make") return planted(file, change, says);
  const old = read(file);
  writeFileSync(at(file), change(old));
  assert.match(reds(), /is not what the maker makes/);
  make(placed);
  assert.equal(read(file), old);
});

test("a change of a part is red until somebody has approved it, whatever it is", () => {
  planted("house/parts/card/card.css", swap("padding: var(--ds-space-6)", "padding: var(--ds-space-5)"), /card: changed since version 1 and no human has approved it/);
  planted("house/tokens/look.css", swap("--ds-text-xl: 1.25rem", "--ds-text-xl: 1.375rem"), /style-look: changed since version 1/);
});

const BUTTON = "house/parts/button/button.css";
for (const [what, file, change, says] of [
  ["a colour that is no token", BUTTON, add(".ds-btn--x { color: #fff; }"), /a colour that is no token: color: #fff/],
  ["a bare text size", BUTTON, add(".ds-btn--x { font-size: 13px; }"), /bare, no token: font-size: 13px/],
  ["a bare radius", BUTTON, add(".ds-btn--x { border-radius: 9px; }"), /bare, no token: border-radius: 9px/],
  ["a bare weight", BUTTON, add(".ds-btn--x { font-weight: 700; }"), /bare, no token: font-weight: 700/],
  ["a bare time", BUTTON, add(".ds-btn--x { transition: color 200ms; }"), /bare, no token: transition/],
  ["a second strong weight", BUTTON, add(".ds-btn--x { font-weight: var(--ds-weight-bold); }"), /weight 700 in .*button\.css beside 600/],
  ["another part's class", BUTTON, add(".ds-btn .ds-badge { gap: 0; }"), /dresses \.ds-badge, which badge wears/],
  ["a step between two steps", "house/tokens/look.css", swap("  --ds-text-xl:", "  --ds-text-17: 17px;\n  --ds-text-xl:"), /--ds-text-lg 16px beside --ds-text-17 17px: one step drawn twice/],
  ["a yes/no look beside a kind", "house/parts/button/Button.tsx", (text: string) => text.replace("  size?: ButtonSize;", "  loud?: boolean;\n  size?: ButtonSize;").replace('  size = "md",', '  loud,\n  size = "md",').replace('cx("ds-btn",', 'cx("ds-btn", loud && "ds-btn--x",'), /loud is a yes\/no look beside the kind variant, size, width: make it a kind/],
] as const) test(`${what} is red`, () => planted(file, change, says));

test("two parts that are nearly the same are found by number, and two that are not are left alone", () => {
  const twin = (radius: string) => `.ds-tag { display: inline-flex; min-height: 44px; padding: 0 var(--ds-space-4); border-radius: var(${radius}); font-size: var(--ds-text-sm); background: var(--ds-bg-accent); color: var(--ds-text-on-accent); }\n`;
  const part = (name: string, css: string) => {
    mkdirSync(at(`house/parts/${name.toLowerCase()}`), { recursive: true });
    writeFileSync(at(`house/parts/${name.toLowerCase()}/${name}.tsx`), `export const ${name} = () => <button type="button" className="ds-${name.toLowerCase()}" />;\n`);
    writeFileSync(at(`house/parts/${name.toLowerCase()}/${name.toLowerCase()}.css`), css.replace("ds-tag", `ds-${name.toLowerCase()}`));
    writeFileSync(at(`house/parts/${name.toLowerCase()}/states.tsx`), `import type { Drawn } from "../../stage/state";\nimport { ${name} } from "./${name}";\nexport const states: readonly Drawn[] = [{ name: "one", draw: () => <${name} /> }];\n`);
  };
  part("Tag", twin("--ds-radius-md"));
  part("Chit", twin("--ds-radius-lg"));
  make(placed);
  assert.match(reds(), /\.ds-tag is nearly \.ds-chit of chit \(key\): border-radius/);
  part("Chit", ".ds-tag { min-height: 60px; padding: 0 40px; border-radius: 0; font-size: var(--ds-text-xl); background: transparent; color: inherit; }\n");
  assert.doesNotMatch(reds(), /is nearly/);
  for (const name of ["tag", "chit"]) rmSync(at(`house/parts/${name}`), { recursive: true });
  make(placed);
});

test("steps and colours: 18 beside 17 is one step drawn twice, 13 beside 12 is not; a hair's difference in colour is seen in every theme", () => {
  const near = (sheet: string) => nearTokens(themesIn([sheet], ["light", "dark"]), [".x { font-size: var(--t1); }"]).map(({ says }) => says);
  assert.deepEqual(near(":root { --t0: 12px; --t1: 13px; --t2: 15px; --t3: 17px; --t4: 20px; }"), []);
  assert.match(near(":root { --t0: 12px; --t1: 13px; --t3: 17px; --t35: 18px; --t4: 20px; }").join(), /--t3 17px beside --t35 18px/);
  assert.match(near(":root { --ink: #1B3229; --line: #1C332A; }").join(), /nobody sees two colours/);
  assert.deepEqual(near(":root { --ink: #1B3229; --line: #1C332A; } .dark { --line: #FFFFFF; }"), []);
  assert.deepEqual(near(":root { --ink: #1B3229; --line: var(--ink); }"), []);
  assert.deepEqual([pxOf("calc(8px * 1.2)"), pxOf("1.25rem"), pxOf("calc((4px + 2px) * 2)"), pxOf("auto"), pxOf("4px 8px")], [9.6, 20, 12, null, null]);
});

test("house_part brings a component with what it holds, and refuses a second one", async () => {
  const again = await ask("house_part", { project: DIR, component: "Button" });
  assert.ok(!again.ok && /The house has button already/.test(again.error));
  const fresh = await ask("house_part", { project: DIR, component: "ProgressBar" });
  assert.ok(fresh.ok, JSON.stringify(fresh));
  assert.ok(existsSync(at("house/parts/progress/progress.css")));
  assert.doesNotMatch(read("house/parts/progress/Progress.tsx"), /\/\*|import ".*css"/);
  assert.ok(gate(placed).unseen.includes("progress"), "a part nobody has seen is named");
  rmSync(at("house/parts/progress"), { recursive: true });
  make(placed);
});

test("drift: the farm moved, the house moved, and a sync renews only what the house left alone", async () => {
  const drift = async () => ((await ask("house_sync", { project: DIR, check: true })) as { data: { drift: { file: string; says: string }[] } }).data.drift.map(({ file, says }) => `${file} ${says}`).join("\n");
  assert.equal(await drift(), "");
  const record = JSON.parse(read("house/farm.json")) as { files: { [file: string]: string } };
  const gateFile = read("house/maker/plugin.ts");
  writeFileSync(at("house/maker/plugin.ts"), `${gateFile}\n`);
  assert.match(await drift(), /house\/maker\/plugin\.ts was changed in the house/);
  record.files["house/maker/plugin.ts"] = "0";
  writeFileSync(at("house/farm.json"), JSON.stringify(record));
  assert.match(await drift(), /changed in the house and in the farm/);
  writeFileSync(at("house/maker/plugin.ts"), gateFile);
  const palette = join(root, "tokens", "facets", "palette");
  const file = join(palette, "porcelain.css");
  const name = existsSync(file) ? file : join(root, "tokens", "base.css");
  const old = readFileSync(name, "utf8");
  writeFileSync(name, name.endsWith("base.css") ? old.replace("--ds-text-xl: 1.25rem", "--ds-text-xl: 1.375rem") : old.replace(/#[0-9a-f]{6}/i, "#123456"));
  assert.match(await drift(), /look\.css is the look of farm \S+; the farm's quiet-porcelain has moved on/);
  const synced = await ask("house_sync", { project: DIR });
  assert.ok(synced.ok && !synced.changed.some((one) => one.endsWith("look.css")), "a look is never overwritten");
  assert.match(synced.ok ? synced.next.join() : "", /farm_round_try: piece style-look/);
  writeFileSync(name, old);
});

test("words: a sentence may have forms for one and many; an empty form is no word", () => {
  const file = "house/words/start.json";
  const old = read(file);
  const late = (one: string) => writeFileSync(at(file), JSON.stringify({ ...JSON.parse(old) as object, late: { en: { one, other: "{{count}} are late" } } }));
  try {
    late("One is late");
    assert.equal(wordsOf(placed).en["start.late.one"], "One is late");
    late(" ");
    assert.throws(() => wordsOf(placed), /start\.late has no word in en/);
  } finally { writeFileSync(at(file), old); }
});

test("the report: numbers a person reads in a minute, written beside the project and never into it", async () => {
  const told = await ask("house_report", { project: DIR, measure: false, out: "shots/one.md" });
  assert.ok(told.ok, JSON.stringify(told));
  const text = readFileSync(join(root, "shots", "one.md"), "utf8");
  assert.match(text, /\*\*6 parts, 0 without style, 0 without a drawn state, 0 look-alike pairs \(0 without any difference\), 0 of \d+ page files with a look of their own\.\*\* Gate by the farm's rules: green/);
  const rows = [...text.matchAll(/^\| (keys|fields|titles|sheets|chips|text sizes|weights|corners|colours|shadows|times) \| (.*) \|$/gm)].map(([, what, numbers]) => `${what} ${numbers.replaceAll(" | ", " ")}`);
  assert.deepEqual(rows, ["keys 1 20 0", "fields 0 0 0", "titles 1 1 0", "sheets 1 2 0", "chips 2 5 0", "text sizes 13 6 0", "weights 5 2 0", "corners 16 8 1", "colours 77 23 0", "shadows 19 9 0", "times 4 4 0"], "a plain house keeps the numbers of 0.3.0");
  assert.doesNotMatch(text, /could not see|not readable|inside one part/);
  const count = (what: string) => Number(new RegExp(`\\| ${what} \\| \\d+ \\| (\\d+) \\| (\\d+)`).exec(text)![1]);
  const sizes = count("text sizes");
  const css = read(BUTTON);
  writeFileSync(at(BUTTON), `${css}\n.ds-btn--x { font-size: 13.5px; }\n`);
  assert.ok((await ask("house_report", { project: DIR, measure: false, out: "shots/two.md" })).ok);
  writeFileSync(at(BUTTON), css);
  const second = readFileSync(join(root, "shots", "two.md"), "utf8");
  assert.match(second, new RegExp(`\\| text sizes \\| \\d+ \\| ${sizes + 1} \\| 1 \\|`));
  const into = await ask("house_report", { project: DIR, measure: false, out: `${DIR}/x.md` });
  assert.ok(!into.ok && /does not belong into the project/.test(into.error));
});

test("house.json: what is missing, wrong or unknown is said; a project without one is told what to do", async () => {
  assert.deepEqual(shapeFaults({ shape: 1, name: "x", house: "house", parts: ["../out"], tokens: [], pages: ["src"], take: {}, colour: 1 }), ["parts is not what docs/house.md asks for", "colour is not a field"]);
  assert.deepEqual(shapeFaults({}).length, 7);
  const none = await ask("house", { project: "ui" });
  assert.ok(!none.ok && /has no house/.test(none.error) && /farm_house_new/.test(none.hint));
  const full = await ask("house_new", { dir: "ui", name: "x", recipe: "quiet-ink" });
  assert.ok(!full.ok && /not empty/.test(full.error));
});
