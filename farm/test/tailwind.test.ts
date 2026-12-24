import { strict as assert } from "node:assert";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { call, type Op } from "../ops.ts";
import { details } from "../ops/details.ts";
import { geometry } from "../ops/geometry.ts";
import { houseOps } from "../ops/house.ts";
import { lookText } from "../lib/house.ts";
import { loadRegistry } from "../lib/registry.ts";
import { classMoves, habitsWorn, blindIn } from "../lib/worn.ts";
import { alikeIn, comparedIn, countsOf, differenceOf, looksOf, type Alike } from "../../houses/react-vite/house/maker/alike.ts";
import { apartIn, colourOf } from "../../houses/react-vite/house/maker/colour.ts";
import { readHouse, shapeFaults } from "../../houses/react-vite/house/maker/config.ts";
import { dressOf } from "../../houses/react-vite/house/maker/dress.ts";
import { bookOf } from "../../houses/react-vite/house/maker/finished.ts";
import { gate } from "../../houses/react-vite/house/maker/gate.ts";
import { seenIn, themesOf } from "../../houses/react-vite/house/maker/seen.ts";
import { mediaStates, meet } from "../../houses/react-vite/house/maker/selector.ts";
import { treeOf } from "../../houses/react-vite/house/maker/tree.ts";
import { nearTokens, themesIn, unreadColours, workedOut } from "../../houses/react-vite/house/maker/values.ts";
import { repo } from "./sandbox.ts";

const FIXTURE = join(repo, "farm", "test", "fixtures", "tailwind");
const BASE = join(process.env.FARM_TEST_TMP ?? join(repo, "..", ".farm-test"), `tailwind-${process.pid}-${Date.now()}`);
process.env.FARM_PRIVATE = join(BASE, ".private");
after(() => rmSync(BASE, { recursive: true, force: true }));

let made = 0;
const HOUSE = { shape: 1, name: "Example shop", house: "house", parts: ["house/parts"], tokens: [] as string[], pages: ["src"], take: {}, themes: ["light", "dark"], classes: "app.css" };
function project(files: { readonly [file: string]: string }, more: object = {}): string {
  const root = join(BASE, String(made += 1));
  for (const [file, text] of Object.entries({ "house.json": JSON.stringify({ ...HOUSE, ...more }), ...files })) { mkdirSync(dirname(join(root, file)), { recursive: true }); writeFileSync(join(root, file), text); }
  return root;
}
function copyOfFixture(change: (house: Record<string, unknown>) => void = () => undefined): string {
  const root = join(BASE, String(made += 1));
  cpSync(FIXTURE, root, { recursive: true });
  const house = JSON.parse(readFileSync(join(root, "house.json"), "utf8")) as Record<string, unknown>;
  change(house);
  writeFileSync(join(root, "house.json"), JSON.stringify(house));
  return root;
}
function read(root: string) {
  const placed = readHouse(join(root, "house.json"));
  const tree = treeOf(placed);
  const looks = looksOf(tree, themesOf(tree, placed.house.themes));
  const alike = alikeIn(looks);
  return { placed, tree, looks, alike, counts: countsOf(looks, alike), blind: seenIn(tree).blind };
}
const op = (name: string): Op => houseOps.find((one) => one.name === name)!;
async function report(root: string): Promise<{ summary: string; text: string; next: string[]; not_seen: string[] }> {
  const out = join(BASE, `${made += 1}.md`);
  const answer = await call(op("house_report"), { project: root, measure: false, out }, { root: repo });
  assert.ok(answer.ok, JSON.stringify(answer));
  return { summary: answer.summary, text: readFileSync(out, "utf8"), next: answer.next, not_seen: (answer.data as { not_seen: string[] }).not_seen };
}
const said = (pairs: readonly Alike[]): string[] => pairs.map((pair) => `${pair.one.of} | ${pair.two.of} | ${differenceOf(pair)}`);
const button = (name: string, classes: string): [string, string] => [`house/parts/${name.toLowerCase()}/${name}.tsx`, `export const ${name} = () => <button type="button" className=${classes}>x</button>;\n`];
const wear = (sheet: string, classes: string, isMerged = false, values = "") => {
  const { wornIn, states } = dressOf(classes.split(" ").map((name, at) => ({ name, key: name, index: isMerged ? at + 1 : 0 })), bookOf([sheet], []), themesIn([values], ["light", "dark"], [sheet]));
  return { rest: wornIn(null), in: Object.fromEntries(states.map((state) => [state.label, wornIn(state)])) };
};

const FINISHED = readFileSync(join(FIXTURE, "styles", "finished", "app.css"), "utf8");
const SMALL = readFileSync(join(FIXTURE, "styles", "small", "app.css"), "utf8");

for (const [size, classes] of [["written out", "styles/finished"], ["minified", "styles/small/app.css"]]) test(`the example shop, sheet ${size}: the right number of keys, the handmade button beside its variant, the hover difference by name, the near tokens`, async () => {
  const { counts, alike, blind } = read(copyOfFixture((house) => { house.classes = classes; }));
  assert.deepEqual(counts.find(({ sort }) => sort === "key"), { sort: "key", parts: 4, looks: 6, alike: 2, places: 6 });
  assert.deepEqual(counts.map(({ sort, looks }) => [sort, looks]), [["key", 6], ["field", 0], ["title", 1], ["sheet", 2], ["chip", 2]]);
  assert.deepEqual(said(alike), [
    "SaveButton <button> | SendButton <button> | hover: background color-mix(in oklab, #101418 90%, transparent) / color-mix(in oklab, #101418 80%, transparent)",
    "Button <button> variant=outline | OrderButton <button> | border-radius 6px / 8px",
  ]);
  assert.equal(blind.unexplained, 0);
  assert.deepEqual(blind.unread.map(({ file, line, says }) => `${file}:${line} ${says}`), ["house/parts/tag/Tag.tsx:6 built at run time: w-${size}"]);
  const { text, summary } = await report(copyOfFixture((house) => { house.classes = classes; }));
  assert.match(text, /\| keys \| 4 \| 6 \| 2 \|/);
  assert.match(text, /`Button <button> variant=outline` \(button:19\) and `OrderButton <button>` \(order:2\): border-radius 6px \/ 8px/);
  assert.match(text, /\| text sizes \| 8 \| 4 \| 1 \|/, "text-[13px] is bare, text-sm is a token");
  assert.match(text, /--color-brand beside --color-brand-strong: 0\.1 apart/);
  assert.match(text, /## What this report could not see\s+- 1 class list not readable, put together at run time: house\/parts\/tag\/Tag\.tsx:6 built at run time/);
  assert.match(summary, /6 parts, 0 without style.*\(0 without any difference\).*1 class list not readable/);
});

test("without the finished sheet the report counts the class lists it could not read and says what to do; the same when the sheet is missing", async () => {
  const none = await report(copyOfFixture((house) => { delete house.classes; }));
  assert.match(none.summary, /8 class lists that no named sheet explains/);
  assert.match(none.summary, /build the project once and name its finished style sheet as "classes" in house\.json/);
  assert.match(none.next[0], /name its finished style sheet as classes/);
  assert.match(none.text, /--color-brand beside --color-brand-strong/, "the tokens of @theme are read without a build");
  const missing = await report(copyOfFixture((house) => { house.classes = "styles/later.css"; }));
  assert.match(missing.summary, /8 class lists that no named sheet explains.*house\.json names styles\/later\.css, and there is no sheet: build the project once/);
  const old = read(project({ "app.css": ".px-4 { padding-inline: 16px; }", ...Object.fromEntries([button("Fresh", '"bg-new px-4"')]) }));
  assert.deepEqual([old.blind.unexplained, old.blind.names], [1, [{ name: "bg-new", times: 1 }]], "one strange class is enough to be counted");
});

test("the gate says what it could not see, and a part that wears explained classes is not without style", () => {
  const seen = gate(readHouse(join(copyOfFixture(), "house.json")));
  assert.doesNotMatch(seen.red.map(({ says }) => says).join("\n"), /no style/);
  assert.match(seen.red.map(({ says }) => says).join("\n"), /SendButton <button> is nearly SaveButton <button> of save \(key\): hover: background/);
  const blind = gate(readHouse(join(copyOfFixture((house) => { delete house.classes; }), "house.json")));
  assert.match(blind.red.map(({ says }) => says).join("\n"), /naked: no style/);
  assert.match(blind.blind.join("\n"), /8 class lists in 6 parts wear classes that no named sheet explains/);
});

test("farm house --part names the states in which two look-alikes differ", async () => {
  const answer = await call(op("house"), { project: copyOfFixture(), part: "SendButton" }, { root: repo });
  assert.ok(answer.ok);
  const [pair] = (answer.data as { look_alikes: { states: { state: string; differ: string[] }[] }[] }).look_alikes;
  assert.deepEqual(pair.states.map(({ state }) => state), ["hover"]);
});

test("house.json: classes is one path", () => {
  assert.deepEqual(shapeFaults({ ...HOUSE, classes: "../out.css" }), ["classes is not what docs/house.md asks for"]);
  assert.deepEqual(shapeFaults(HOUSE), []);
});

test("escaped names are read back as they are written in the code", () => {
  for (const [selector, name] of [[".hover\\:bg-ink\\/90:hover", "hover:bg-ink/90"], [".text-\\[13px\\]", "text-[13px]"], [".h-1\\.5", "h-1.5"], [".\\32 xl\\:p-2", "2xl:p-2"], [".\\!px-5", "!px-5"], [".\\@container", "@container"], [".shadow-\\[0_1px_2px_\\#000\\]", "shadow-[0_1px_2px_#000]"]]) assert.deepEqual(meet(selector)[0].classes, [name]);
});

test("selectors: what a rule dresses, and when", () => {
  const short = (selector: string) => { const [{ classes, states, isOwn }] = meet(selector); return [classes, states, isOwn]; };
  assert.deepEqual(short(".dark\\:x:is(.dark *):hover"), [["dark:x"], ["dark", "hover"], true]);
  assert.deepEqual(short(".x:where(.dark, .dark *)"), [["x"], ["dark"], true]);
  assert.deepEqual(short('[data-theme="dark"] .x'), [["x"], ["dark"], true]);
  assert.deepEqual(short(":is(:where(.group):hover .y)"), [["y"], ["group hover"], true]);
  assert.deepEqual(short('.x[data-state="open"]'), [["x"], ["data-state=open"], true]);
  assert.deepEqual(short(":where(.space-y-2 > :not(:last-child))"), [[], ["space-y-2", "not last-child"], false]);
  assert.deepEqual(short(".\\[\\&_svg\\]\\:size-4 svg"), [[], ["[&_svg]:size-4"], false]);
  assert.equal(short(".x::before")[2], false);
  assert.deepEqual(short(".x:not(:disabled):hover"), [["x"], ["hover"], true]);
  assert.deepEqual([mediaStates("(hover: hover)"), mediaStates("(width >= 48rem)"), mediaStates("(min-width: 768px)"), mediaStates("(prefers-color-scheme: dark)"), mediaStates("not (hover: hover)")], [[], ["from 768px"], ["from 768px"], ["dark"], null]);
});

test("a class that counts on a link only is no look of another element", () => {
  const { rest, in: when } = wear(String.raw`.bg-ink { background-color: #101418; } .\[a\]\:hover\:bg-red:is(a):hover { background-color: #b91c1c; }`, "bg-ink [a]:hover:bg-red");
  assert.equal(rest.background, "#101418");
  assert.deepEqual(Object.keys(when), ["<a> + hover"]);
});

test("a nested &:hover, a media around it and a flat rule say the same", () => {
  const nested = ".hover\\:bg-a { &:hover { @media (hover: hover) { background-color: #aa0000; } } }";
  const flat = "@media (hover: hover) { .hover\\:bg-a:hover { background-color: #aa0000; } }";
  for (const sheet of [nested, flat]) assert.deepEqual(wear(sheet, "hover:bg-a").in, { hover: { background: "#aa0000" } });
});

test("a colour repeated in @supports counts, nested in the rule and around it", () => {
  const values = ":root { --color-ink: #101418; }";
  const nested = `.bg-ink\\/50 { background-color: #10141880; @supports (color: color-mix(in lab, red, red)) { background-color: color-mix(in oklab, var(--color-ink) 50%, transparent); } }`;
  const flat = `.bg-ink\\/50 { background-color: #10141880; } @supports (color: color-mix(in lab, red, red)) { .bg-ink\\/50 { background-color: color-mix(in oklab, var(--color-ink) 50%, transparent); } }`;
  for (const sheet of [nested, flat]) assert.deepEqual(wear(sheet, "bg-ink/50", false, values).rest, { background: "color-mix(in oklab, #101418 50%, transparent)" });
});

test("a helper value set by one class is used by another, and @property gives its start", () => {
  const sheet = `
@layer utilities {
  .border { border-style: var(--tw-border-style); border-width: 1px; }
  .border-dashed { --tw-border-style: dashed; border-style: dashed; }
  .text-sm { font-size: var(--text-sm); line-height: var(--tw-leading, var(--text-sm--line-height)); }
  .leading-6 { --tw-leading: calc(var(--spacing) * 6); line-height: calc(var(--spacing) * 6); }
  .shadow-xs { --tw-shadow: 0 1px 2px 0 var(--tw-shadow-color, rgb(0 0 0 / 0.05)); box-shadow: var(--tw-inset-shadow), var(--tw-ring-shadow), var(--tw-shadow); }
  .ring-2 { --tw-ring-shadow: var(--tw-ring-inset, ) 0 0 0 calc(2px + var(--tw-ring-offset-width)) var(--tw-ring-color, currentcolor); box-shadow: var(--tw-inset-shadow), var(--tw-ring-shadow), var(--tw-shadow); }
  .ring-ink { --tw-ring-color: #101418; }
}
@property --tw-border-style { syntax: "*"; inherits: false; initial-value: solid; }
@property --tw-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-inset-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-ring-shadow { syntax: "*"; inherits: false; initial-value: 0 0 #0000; }
@property --tw-ring-offset-width { syntax: "<length>"; inherits: false; initial-value: 0px; }`;
  const values = ":root { --spacing: 0.25rem; --text-sm: 0.875rem; --text-sm--line-height: calc(1.25 / 0.875); }";
  const rest = (classes: string, isMerged = false) => wear(sheet, classes, isMerged, values).rest;
  assert.deepEqual(rest("border"), { "border-width": "1px", "border-color": "currentcolor" });
  assert.equal(rest("border border-dashed")["border-style"], "dashed");
  assert.deepEqual(rest("text-sm"), { "font-size": "14px", "line-height": "20px" });
  assert.equal(rest("text-sm leading-6")["line-height"], "24px");
  assert.equal(rest("shadow-xs")["box-shadow"], "0 1px 2px 0 rgb(0 0 0 / 0.05)");
  assert.equal(rest("shadow-xs ring-2 ring-ink", true)["box-shadow"], "0 0 0 calc(2px + 0px) #101418, 0 1px 2px 0 rgb(0 0 0 / 0.05)");
  assert.equal(rest("text-sm leading-6", true)["line-height"], "24px");
  assert.equal(rest("leading-6 text-sm", true)["line-height"], "20px", "in a merged list a later text size takes the line height with it");
});

test("a rule that dresses a child is not the element's own look", () => {
  const sheet = ":where(.space-y-2 > :not(:last-child)) { margin-block-end: 8px; } .\\[\\&_svg\\]\\:h-4 svg { height: 16px; } :is(.\\*\\:p-2 > *) { padding: 8px; } .before\\:bg-a::before { background-color: #a00000; } .h-9 { height: 36px; }";
  assert.deepEqual(wear(sheet, "space-y-2 [&_svg]:h-4 *:p-2 before:bg-a h-9"), { rest: { height: "36px" }, in: {} });
  assert.ok(["space-y-2", "[&_svg]:h-4", "*:p-2", "before:bg-a"].every((name) => bookOf([sheet], []).named.has(name)), "yet the sheet explains the class");
});

test("two classes that set the same: the later one in a merged list, the order in the sheet otherwise; a layer below never wins", () => {
  const sheet = "@layer components, utilities; @layer utilities { .p-4 { padding: 16px; } .p-6 { padding: 24px; } .px-2 { padding-inline: 8px; } } @layer components { .panel { padding: 12px; } }";
  const inline = (classes: string, isMerged: boolean) => wear(sheet, classes, isMerged).rest["padding-inline"];
  assert.deepEqual([inline("p-6 p-4", false), inline("p-6 p-4", true)], ["24px", "16px"]);
  assert.deepEqual([inline("px-2 p-4", true), inline("p-4 px-2", true), inline("p-4 panel", true)], ["16px", "8px", "16px"]);
});

const SHEET = `
:root { --color-ink: #101418; --color-ground: #fafafa; --color-night: #101418; }
.dark { --color-ink: #f3f4f6; --color-ground: #101418; }
.rounded-md { border-radius: 6px; } .rounded-xl { border-radius: 12px; }
.bg-ink { background-color: var(--color-ink); } .bg-night { background-color: var(--color-night); } .bg-red { background-color: #b91c1c; } .bg-ground { background-color: var(--color-ground); }
.px-4 { padding-inline: 16px; } .py-2 { padding-block: 8px; } .px-9 { padding-inline: 36px; }
.text-sm { font-size: 14px; line-height: 20px; } .text-lg { font-size: 18px; line-height: 28px; }
.font-medium { font-weight: 500; } .text-white { color: #fff; }
.w-full { width: 100%; } .underline { text-decoration-line: underline; }
.hover\\:bg-red:hover { background-color: #b91c1c; } .focus-visible\\:bg-red:focus-visible { background-color: #b91c1c; } .active\\:bg-red:active { background-color: #b91c1c; } .disabled\\:bg-red:disabled { background-color: #b91c1c; }
.dark\\:bg-red:is(.dark *) { background-color: #b91c1c; }
@media (width >= 48rem) { .md\\:px-9 { padding-inline: 36px; } }
@media (width >= 64rem) { .lg\\:px-9 { padding-inline: 36px; } }
`;
const KEY = "rounded-md px-4 py-2 text-sm font-medium text-white";
const pairOf = (one: string, two: string) => said(read(project({ "app.css": SHEET, ...Object.fromEntries([button("One", JSON.stringify(one)), button("Two", JSON.stringify(two))]) })).alike);

for (const [state, more, says] of [
  ["hover", "hover:bg-red", "hover: background #101418 / #b91c1c"], ["focus", "focus-visible:bg-red", "focus-visible: background #101418 / #b91c1c"],
  ["active", "active:bg-red", "active: background #101418 / #b91c1c"], ["disabled", "disabled:bg-red", "disabled: background #101418 / #b91c1c"],
  ["dark", "dark:bg-red", "dark: background #f3f4f6 / #b91c1c"], ["a width", "md:px-9", "from 768px: padding-inline 16px / 36px"], ["an underline at rest", "underline", "text-decoration-line none / underline"],
]) test(`two buttons that are the same but for ${state} are never without a difference`, () => {
  assert.deepEqual(pairOf(`${KEY} bg-ink`, `${KEY} bg-ink ${more}`), [`One <button> | Two <button> | ${says}`]);
});

test("what a class draws beside or inside an element, and how fast it moves, is a difference too", () => {
  const more = " .before\\:bg-red::before { background-color: #b91c1c; } .\\[\\&_svg\\]\\:h-4 svg { height: 16px; } .duration-200 { transition-duration: 200ms; }";
  const pair = (classes: string) => said(read(project({ "app.css": SHEET + more, ...Object.fromEntries([button("One", `"${KEY} bg-ink"`), button("Two", `"${KEY} bg-ink ${classes}"`)]) })).alike)[0];
  assert.match(pair("before:bg-red [&_svg]:h-4"), /inside or beside it: none \/ \[&_svg\]:h-4 before:bg-red$/);
  assert.match(pair("duration-200"), /transition-duration none \/ 200ms$/);
});

test("two colours that are one in light and two in dark differ in dark", () => {
  assert.deepEqual(pairOf(`${KEY} bg-ink`, `${KEY} bg-night`), ["One <button> | Two <button> | dark: background #f3f4f6 / #101418"]);
});

test("a dark set of tokens counts also when house.json does not name the theme", () => {
  const { tree } = read(project({ "app.css": SHEET, ...Object.fromEntries([button("One", `"${KEY} bg-ink"`), button("Two", `"${KEY} bg-night"`)]) }, { themes: ["light"] }));
  assert.deepEqual(said(comparedIn(tree).pairs), ["One <button> | Two <button> | dark: background #f3f4f6 / #101418"]);
});

test("a wider screen holds what a narrower one set: the same width twice is no difference", () => {
  assert.deepEqual(pairOf(`${KEY} bg-ink md:px-9`, `${KEY} bg-ink md:px-9 lg:px-9`), ["One <button> | Two <button> | no difference"]);
});

test("plain sheets: a difference in a state, in dark or at a width is named, and the share at rest stays", () => {
  const css = (name: string, more: string) => `.${name} { background: #101418; color: #ffffff; padding: 8px 16px; border-radius: 8px; font-size: 14px; }\n${more}`;
  const pair = (one: string, two: string) => {
    const { alike } = read(project({ ...Object.fromEntries([button("One", '"one"'), button("Two", '"two"')]), "house/parts/one/one.css": css("one", one), "house/parts/two/two.css": css("two", two) }, { classes: undefined }));
    assert.deepEqual(alike.map(({ share, differ }) => [share, differ]), [[0, []]]);
    return said(alike)[0];
  };
  assert.equal(pair("", ""), ".one | .two | no difference");
  assert.equal(pair(".one:hover { background: #b91c1c; }", ".two:hover { background: #15803d; }"), ".one | .two | hover: background #b91c1c / #15803d");
  assert.equal(pair("", ".two:not(:disabled):hover { opacity: 0.8; }"), ".one | .two | hover: opacity none / 0.8");
  assert.equal(pair("", "@media (max-width: 40rem) { .two { padding: 4px; } }"), ".one | .two | up to 640px: padding 8px 16px / 4px");
  assert.equal(pair("", ".dark .two { color: #101418; }"), ".one | .two | dark: color #ffffff / #101418");
  assert.equal(pair("", ".two.is-active { color: #101418; }"), ".one | .two | is-active: color #ffffff / #101418");
  assert.equal(pair("", ".two { &:focus-visible { outline: 2px solid; } }"), ".one | .two | focus-visible: outline none / 2px solid");
});

test("two equal things inside one part are a finding of the report and no fault of the gate; the kinds of one thing are neither", async () => {
  const look = "{ background: #101418; color: #ffffff; padding: 8px 16px; border-radius: 8px; font-size: 14px; }";
  const root = project({
    "house/parts/bar/Bar.tsx": 'export const Bar = () => <div><button type="button" className="send">a</button><button type="button" className="save save--loud save--calm">b</button></div>;\n',
    "house/parts/bar/bar.css": `.send ${look}\n.save ${look}\n.save--loud { color: #fffffe; }\n.save--calm { color: #fffffd; }\n`,
  }, { classes: undefined });
  const { alike, placed } = read(root);
  assert.ok(alike.length > 0 && alike.every(({ isWithin }) => isWithin));
  assert.ok(alike.some((pair) => differenceOf(pair) === "no difference" && pair.one.of === ".send" && pair.two.of === ".save"));
  assert.ok(alike.every(({ one, two }) => [one.of, two.of].includes(".send")), "save and its kinds are one thing");
  assert.doesNotMatch(gate(placed).red.map(({ says }) => says).join("\n"), /is nearly/);
  const { text, summary } = await report(root);
  assert.match(text, /## Nearly the same inside one part[\s\S]*`\.send` \(bar\) and `\.save` \(bar\): no difference/);
  assert.match(summary, /0 look-alike pairs/);
});

test("the kinds of one cva are not compared with each other, two buttons of one file are", () => {
  const { alike, looks } = read(project({ "app.css": SHEET, "house/parts/bar/Bar.tsx": `
import { cva } from "class-variance-authority";
const looks = cva("${KEY}", { variants: { tone: { ink: "bg-ink", night: "bg-night" } } });
export const Bar = ({ tone }: { tone: "ink" | "night" }) => <div><button type="button" className={looks({ tone })} /><button type="button" className="${KEY} bg-red" /><a className="${KEY} bg-red w-full" /></div>;
` }));
  assert.equal(looks.length, 3);
  assert.deepEqual(alike.map(({ one, two, isWithin }) => [one.of, two.of, isWithin]).filter(([one, two]) => String(one).includes("tone") && String(two).includes("tone")), []);
  assert.ok(alike.some((pair) => pair.isWithin && differenceOf(pair) === "no difference" && pair.two.of === "Bar <a>"));
});

test("class lists are read where people write them", () => {
  const lists = 'export const looks = { card: "rounded-xl bg-ground", row: { className: "rounded-md bg-ink" } } as const;\nexport const tones = { ink: "bg-ink", red: "bg-red" };\nexport const BASE = "px-4 py-2";\n';
  const of = (code: string) => {
    const { tree } = read(project({ "app.css": SHEET, "lib/looks.ts": lists, "tsconfig.json": '{ "compilerOptions": { "paths": { "@/*": ["./*"] } } }', "house/parts/one/One.tsx": `import { looks, tones, BASE } from "@/lib/looks";\nimport { cn } from "@/lib/cn";\n${code}\n` }));
    const { wearers, blind } = seenIn(tree);
    return [wearers.map(({ names }) => [...names].join(" ")).join(" / "), blind.unread.map(({ says }) => says).join(" / ")];
  };
  const one = (attribute: string, before = "", props = "{ kind, on, className, ...rest }: any") => of(`${before}export const One = (${props}) => <i ${attribute} />;`);
  assert.deepEqual(one('className="px-4 py-2"'), ["px-4 py-2", ""]);
  assert.deepEqual(one("className={`px-4 ${on ? \"bg-ink\" : \"bg-red\"} py-2`}"), ["px-4 bg-ink bg-red py-2", ""]);
  assert.deepEqual(one('className={cn("px-4", on && "bg-ink", ["py-2"], { "bg-red": on }, className)}'), ["px-4 bg-ink py-2 bg-red", ""]);
  assert.deepEqual(one('className={clsx("px-4", twMerge("py-2", BASE))}'), ["px-4 py-2", ""]);
  assert.deepEqual(one("className={looks.card}"), ["rounded-xl bg-ground", ""]);
  assert.deepEqual(one("{...looks.row}"), ["rounded-md bg-ink", ""]);
  assert.deepEqual(one("className={tones[kind]}"), ["bg-ink bg-red", ""]);
  assert.deepEqual(one('className={tones["red"]}'), ["bg-red", ""]);
  assert.deepEqual(one('className={["px-4", on && "bg-ink"].filter(Boolean).join(" ")}'), ["px-4 bg-ink", ""]);
  assert.deepEqual(one("className={toneOf(kind)}", 'const toneOf = (kind: string) => { if (kind === "a") return "bg-red"; return tones.ink; };\n'), ["bg-red bg-ink", ""]);
  assert.deepEqual(one("className={`bg-${on ? \"ink\" : \"red\"}`}"), ["bg-ink bg-red", ""]);
  assert.deepEqual(one('className={"px-4 " + BASE}'), ["px-4 py-2", ""]);
  assert.deepEqual(one("className={({ isActive }) => cn(\"px-4\", isActive && \"bg-ink\")}"), ["px-4 bg-ink", ""]);
  assert.deepEqual(one("className={`px-4 bg-${kind}`}"), ["px-4", "built at run time: bg-${kind}"]);
  assert.match(one("className={cn(\"px-4\", rest.tone)}")[1], /rest/, "a value of the props is not dropped");
  assert.match(one("className={gone.card}", 'import { gone } from "elsewhere";\n')[1], /gone comes from elsewhere, which was not found in the project/);
  assert.match(one("className={styles.card}", 'import styles from "./one.module.css";\n')[1], /styles comes from \.\/one\.module\.css, whose names a build makes up/);
  assert.deepEqual(one('overlayClassName="bg-ink"'), ["bg-ink", ""], "a list handed to a part under another name counts where it is written");
  assert.match(one("className={worked()}")[1], /worked\(\) is worked out at run time/);
  assert.deepEqual(one("className={className}"), ["", ""], "what the user of a part hands in is read where he writes it");
});

test("cva: the base with each variant, the default in the others, a compound, and only what a call asks for", () => {
  const { looks } = read(project({ "app.css": SHEET, "house/parts/bar/Bar.tsx": `
import { cva } from "class-variance-authority";
const looks = cva(["${KEY}"], {
  variants: { tone: { ink: "bg-ink", red: "bg-red" }, size: { small: "text-sm", large: "text-lg px-9" }, wide: { true: "underline" } },
  compoundVariants: [{ tone: "red", size: "large", className: "rounded-xl" }],
  defaultVariants: { tone: "ink", size: "small" },
});
export const Bar = ({ tone, size, wide }: any) => <button type="button" className={looks({ tone, size, wide })} />;
export const Foot = () => <a className={looks({ tone: "red" })} />;
` }));
  assert.deepEqual(looks.map(({ places, values }) => [places.map(({ of }) => of), values.background, values["font-size"], values["border-radius"]]), [
    [["Bar <button> tone=ink size=small wide=false"], "#101418", "14px", "6px"],
    [["Bar <button> tone=red", "Foot <a> tone=red size=small"], "#b91c1c", "14px", "6px"],
    [["Bar <button> size=large"], "#101418", "18px", "6px"],
    [["Bar <button> wide=true"], "#101418", "14px", "6px"],
    [["Bar <button> tone=red size=large"], "#b91c1c", "18px", "12px"],
  ]);
});

test("a part made of a library's parts is sorted by what that library draws, and a badge made by mergeProps is read", () => {
  const sheet = `${SHEET} .border { border-width: 1px; }`;
  const { looks, blind } = read(project({ "app.css": sheet, "house/parts/bar/Bar.tsx": `
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { Dialog as DialogPrimitive, Select as SelectPrimitive, Tabs as TabsPrimitive } from "radix-ui";
export const Key = () => <ButtonPrimitive className="${KEY} bg-ink h-8" />;
export const Tab = () => <TabsPrimitive.Trigger className="${KEY} bg-red" />;
export const Field = () => <InputPrimitive className="${KEY} border" />;
export const Choice = () => <SelectPrimitive.Trigger className="${KEY} border bg-ink" />;
export const Title = () => <DialogPrimitive.Title className="text-lg" />;
export const Panel = () => <DialogPrimitive.Content className="rounded-xl bg-ground px-4 py-2" />;
export const Badge = ({ className, render, ...props }: any) => useRender({ defaultTagName: "a", props: mergeProps<"a">({ className: cn("${KEY} bg-ground", className) }, props), render });
` }));
  assert.deepEqual(looks.map(({ sort, places: [{ of }] }) => `${sort} ${of}`), [
    "key Key <ButtonPrimitive>", "key Tab <TabsPrimitive.Trigger>", "field Field <InputPrimitive>", "field Choice <SelectPrimitive.Trigger>", "title Title <DialogPrimitive.Title>", "sheet Panel <DialogPrimitive.Content>", "key Badge <a>",
  ]);
  assert.deepEqual(blind.unread, []);
});

test("group and peer only mark an element for others: they are not classes a sheet has to explain", () => {
  const { blind } = read(project({ "app.css": SHEET, ...Object.fromEntries([button("One", `"group/one peer group peer/two tw:group/three ${KEY}"`), button("Two", `"grouped ${KEY}"`)]) }));
  assert.deepEqual(blind.names, [{ name: "grouped", times: 1 }]);
});

test("a later text size in a merged list takes the line height of the earlier one with it", () => {
  const sheet = ".text-sm { font-size: 14px; line-height: 20px; } .text-tiny { font-size: 12.8px; } .leading-6 { line-height: 24px; }";
  assert.deepEqual(wear(sheet, "text-sm text-tiny", true).rest, { "font-size": "12.8px" });
  assert.deepEqual(wear(sheet, "text-sm text-tiny leading-6", true).rest, { "font-size": "12.8px", "line-height": "24px" });
  assert.deepEqual(wear(sheet, "text-sm text-tiny").rest, { "font-size": "12.8px", "line-height": "20px" });
});

test("one look written in many places is one look with its number of places; taken from one list it is no look-alike", async () => {
  const names = Array.from({ length: 30 }, (_, at) => `Same${at}`);
  const written = project({ "app.css": SHEET, ...Object.fromEntries(names.map((name) => button(name, `"${KEY} bg-ink"`))) });
  const { looks, alike } = read(written);
  assert.deepEqual([looks.length, looks[0].places.length, alike.length, alike[0].places], [1, 30, 1, 30]);
  assert.match((await report(written)).text, /no difference, 30 places/);
  const taken = read(project({ "app.css": SHEET, "house/lib/looks.ts": `export const looks = { key: "${KEY} bg-ink" };\n`, ...Object.fromEntries(names.map((name) => { const [file, code] = button(name, "{cn(looks.key, className)}"); return [file, `import { looks } from "../../lib/looks";\n${code}`]; })) }));
  assert.deepEqual([taken.looks.length, taken.looks[0].places.length, taken.alike.length], [1, 30, 0]);
});

test("what cannot be read keeps a pair from being called equal", () => {
  const { alike } = read(project({ "app.css": SHEET, ...Object.fromEntries([button("One", `{cn("${KEY} bg-ink", extra())}`), button("Two", `"${KEY} bg-ink"`)]) }));
  assert.match(said(alike)[0], /not read: extra\(\) is worked out at run time/);
});

test("two weights that are strong are found in class lists too", () => {
  const sheet = `${SHEET} .font-semibold { font-weight: 600; } .font-bold { font-weight: 700; }`;
  const { placed } = read(project({ "app.css": sheet, ...Object.fromEntries([button("One", '"font-semibold"'), button("Two", '"font-bold"')]) }));
  assert.match(gate(placed).red.map(({ says }) => says).join("\n"), /weight 700 in house\/parts\/two\/Two\.tsx beside 600/);
});

test("colours: oklch, oklab, a mix in oklab, transparency as its own number", () => {
  const near = (value: string, rgb: number[], alpha: number) => { const read0 = colourOf(value)!; assert.ok(read0, value); read0.rgb.forEach((one, at) => assert.ok(Math.abs(one - rgb[at]) < 1, `${value}: ${read0.rgb.join()}`)); assert.ok(Math.abs(read0.alpha - alpha) < 0.005, `${value}: ${read0.alpha}`); };
  near("oklch(1 0 0)", [255, 255, 255], 1);
  near("oklch(62.7966% 0.257704 29.2346)", [255, 0, 0], 1);
  near("oklch(.519752 .176858 142.495)", [0, 128, 0], 1);
  near("oklab(0.452014 -0.032457 -0.311528 / 50%)", [0, 0, 255], 0.5);
  near("color-mix(in oklab, #ffffff 50%, #000000)", [99, 99, 99], 1);
  near("color-mix(in oklab, #101418 90%, transparent)", [16, 20, 24], 0.9);
  near("rgba(16, 20, 24, 0.9)", [16, 20, 24], 0.9);
  near("rgb(16 20 24 / 90%)", [16, 20, 24], 0.9);
  near("#101418e6", [16, 20, 24], 0.9);
  near("hsl(210 20% 8% / .5)", [16, 20, 24], 0.5);
  assert.deepEqual([colourOf("currentcolor"), colourOf("lab(50% 40 59.5)"), colourOf("16px")], [null, null, null]);
  assert.equal(apartIn(colourOf("rgb(0 0 0 / 10%)")!, colourOf("rgb(0 0 0 / 20%)")!), Infinity);
  const says = (sheet: string) => nearTokens(themesIn([sheet], ["light"]), []).map(({ one, two }) => `${one} ${two}`);
  assert.deepEqual(says(":root { --a: oklch(0.55 0.2 260); --b: oklch(0.551 0.2 260); }"), ["--a --b"]);
  assert.deepEqual(says(":root { --a: #fff; --b: oklch(1 0 0 / 10%); --c: rgb(255 255 255 / 9%); }"), []);
  assert.deepEqual(unreadColours(themesIn([":root { --a: lab(50% 40 59.5); --b: #fff; --c: 4px; --d: var(--a); }"], ["light"])), ["--a", "--d"]);
});

test("no recipe of the farm gets a new fault from transparency that is read now", () => {
  const { recipes } = loadRegistry(repo);
  assert.ok(Object.keys(recipes).length > 20);
  const near = Object.keys(recipes).flatMap((recipe) => {
    const themes = themesIn([lookText(repo, { recipe })], ["light"]);
    const isClear = (token: string) => (colourOf(workedOut(themes.light.get(token)!, themes.light))?.alpha ?? 1) < 1;
    return nearTokens(themes, []).filter(({ one, two }) => isClear(one) || isClear(two)).map(({ says }) => `${recipe}: ${says}`);
  });
  assert.deepEqual(near, []);
});

test("a colour token that cannot be read is counted in the report", async () => {
  const { summary } = await report(project({ "app.css": `${SHEET} :root { --odd: lab(50% 40 59.5); }`, ...Object.fromEntries([button("One", '"px-4"')]) }));
  assert.match(summary, /1 colour token\(s\) not readable, so not compared: --odd/);
});

test("a token that @theme only passes on is not compared beside the one it stands for", () => {
  const sheet = ":root { --brand: oklch(0.55 0.2 260); --primary: oklch(0.551 0.2 260); } @theme inline { --color-brand: var(--brand); --color-primary: var(--primary); }";
  assert.deepEqual(gate(read(project({ "app.css": "", "theme.css": sheet }, { tokens: ["theme.css"] })).placed).red.filter(({ kind }) => kind === "alike").map(({ says }) => says), ["--brand beside --primary: 0.1 apart, nobody sees two colours"]);
});

test("a part given out by name at the end of its file is a part", () => {
  const { tree } = read(project({ "app.css": SHEET, "house/parts/one.tsx": `const One = () => <button className="${KEY} bg-ink" />;\nfunction Two() { return null; }\nconst looks = {};\ntype Three = string;\nexport { One, Two as Second, looks, type Three };\n`, "house/parts/last.tsx": "const Last = () => null;\nexport default Last;\n", "house/parts/index.tsx": 'export { One } from "./one";\n' }));
  assert.deepEqual(tree.parts.map((part) => [part.name, part.exports]), [["last", ["Last"]], ["one", ["One", "Second"]]]);
});

test("@theme and @theme inline give base values, a :root beside them wins, and a finished sheet's own dark scheme counts", () => {
  const light = (sheets: string[], finished: string[] = []) => Object.fromEntries(themesIn(sheets, ["light", "dark"], finished).light);
  assert.deepEqual(light(["@theme { --color-brand: #112233; --color-*: initial; @keyframes spin { to { rotate: 360deg; } } }"]), { "--color-brand": "#112233" });
  assert.deepEqual(light(["@theme inline { --color-brand: var(--brand); }", ":root { --brand: #112233; }"]), { "--color-brand": "var(--brand)", "--brand": "#112233" });
  assert.deepEqual(light([":root { --x: 1px; }", "@theme { --x: 2px; }"]), { "--x": "1px" });
  assert.deepEqual(light(["@theme { --x: 1px; }"], ["@layer theme { :root, :host { --x: 2px; } }"]), { "--x": "2px" });
  assert.equal(themesIn([], ["light", "dark"], [":root { --x: 1px; } @media (prefers-color-scheme: dark) { :root { --x: 2px; } }"]).dark.get("--x"), "2px");
});

test("a round looks at class lists through the finished sheet, and says so when it cannot", () => {
  const sheet = `${SHEET} .shadow-glow { box-shadow: 0 0 24px oklch(0.6 0.25 260 / 50%); }`;
  const files = Object.fromEntries([button("One", `"${KEY} shadow-glow"`)]);
  const seen = read(project({ "app.css": sheet, ...files })).tree;
  assert.deepEqual([habitsWorn(seen, ["one"]).map(({ rule }) => rule), blindIn(seen, ["one"])], [["coloured-glow"], []]);
  const kinds = read(project({ "app.css": sheet, ...Object.fromEntries([button("One", `{cn("${KEY} shadow-glow", on ? "bg-ink" : "bg-red", wide && "px-9")}`)]) })).tree;
  assert.equal(habitsWorn(kinds, ["one"]).length, 1, "one element with three looks has one habit");
  const both = read(project({ "app.css": sheet, ...Object.fromEntries([button("One", '"own shadow-glow"')]), "house/parts/one/one.css": ".own { box-shadow: 0 0 9px #3355ff; letter-spacing: -0.04em; }\n" })).tree;
  assert.deepEqual(habitsWorn(both, ["one"]).map(({ rule }) => rule), ["coloured-glow"], "what the part's own sheet brings is counted there, once");
  const blind = read(project(files, { classes: undefined })).tree;
  assert.deepEqual(habitsWorn(blind, ["one"]), []);
  assert.match(blindIn(blind, ["one"]).join(), /1 class list in 1 part wears classes that no named sheet explains/);
});

test("a class that only shows under a finger is a change no picture shows", () => {
  const { tree } = read(project({ "app.css": SHEET, ...Object.fromEntries([button("One", `"${KEY} bg-ink"`)]) }));
  const code = (classes: string) => [`export const One = () => <button className="${classes}" />;`];
  assert.deepEqual(classMoves(tree, "one", code("px-4 hover:bg-red"), code("px-9 dark:bg-red")), ["class hover:bg-red: gone (hover)", "class dark:bg-red: new (dark)"]);
  assert.deepEqual(classMoves(tree, "one", code("px-4"), code("px-9")), []);
});

test("200 parts with long class lists are read in seconds", (t) => {
  const steps = Array.from({ length: 60 }, (_, at) => `.px-s${at} { padding-inline: ${at}px; } .hover\\:px-s${at}:hover { padding-inline: ${at}px; }`).join("\n");
  const long = (at: number) => `${KEY} bg-ink w-full underline hover:bg-red focus-visible:bg-red active:bg-red disabled:bg-red dark:bg-red md:px-9 lg:px-9 px-s${at % 60} hover:px-s${(at * 7) % 60}`;
  const files = Object.fromEntries(Array.from({ length: 200 }, (_, part) => [`house/parts/p${part}/Part${part}.tsx`, `export const Part${part} = () => <div>${Array.from({ length: 12 }, (_, at) => `<button type="button" className="${long(part * 12 + at)}" />`).join("")}</div>;\n`]));
  const root = project({ "app.css": `${SHEET}${steps}`, ...files });
  const from = performance.now();
  const { looks, alike } = read(root);
  const took = performance.now() - from;
  assert.equal(looks.reduce((sum, { places }) => sum + places.length, 0), 2400);
  assert.ok(looks.length <= 60 && alike.length < 60 * 60, `${looks.length} looks, ${alike.length} pairs`);
  t.diagnostic(`${looks.length} looks, ${alike.length} pairs, ${Math.round(took)} ms`);
  assert.ok(took < 10000, `took ${Math.round(took)} ms`);
});

const isWithoutBrowser = process.env.FARM_TEST_NO_BROWSER === "1" ? "FARM_TEST_NO_BROWSER=1: the browser is not started" : false;
test("details writes its result into the project, cut-outs and all, and counts the same small targets as geometry", { skip: isWithoutBrowser }, async () => {
  const root = copyOfFixture();
  const target = join(root, "page.html");
  const out = join(root, "proof", "details");
  const seen = await call(details, { target, widths: [390], out }, { root: repo });
  assert.ok("data" in seen && seen.data, JSON.stringify(seen));
  const { counts, zoom_error } = seen.data as { counts: Record<string, number>; zoom_error?: string };
  assert.equal(zoom_error, undefined);
  assert.ok(readdirSync(join(out, "zoom")).some((file) => file.endsWith(".png")), "the cut-outs lie in the project");
  assert.ok(existsSync(join(out, "report.md")));
  const measured = await call(geometry, { target, widths: [390] }, { root: repo });
  assert.deepEqual([counts["small-target"], (measured.data as { by_check: Record<string, number> }).by_check["small-target"]], [2, 2]);
});

test("the version is one, wherever it is named, and the README and docs/house.md tell what is new", () => {
  const text = (file: string) => readFileSync(join(repo, file), "utf8");
  const { version } = JSON.parse(text("package.json")) as { version: string };
  const lock = JSON.parse(text("package-lock.json")) as { version: string; packages: Record<string, { version: string }> };
  assert.deepEqual([lock.version, lock.packages[""].version], [version, version]);
  assert.match(text("README.md"), new RegExp(`Version ${version.replaceAll(".", "\\.")}\\. Today`));
  assert.match(text("README.md"), new RegExp(`## New in ${version.replaceAll(".", "\\.")}\n`));
  assert.match(text("docs/house.md"), /^\| `classes` \| no \|/m);
});

test("the example's sheets are the ones the official command makes", () => {
  assert.ok(existsSync(join(FIXTURE, "styles", "app.css")));
  for (const sheet of [FINISHED, SMALL]) assert.match(sheet, /^\/\*! tailwindcss v4\.\d+\.\d+ \| MIT License/);
});
