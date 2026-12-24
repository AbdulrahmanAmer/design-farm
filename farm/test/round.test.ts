import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { webcrypto } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { shoot } from "../lib/browser.ts";
import { slugOf } from "../lib/house.ts";
import { DESK } from "../lib/desk.ts";
import { noStandIn } from "../lib/witness.ts";
import { call, type Op, type Result } from "../ops.ts";
import { houseNew } from "../ops/house.ts";
import { roundOps } from "../ops/round.ts";
import { geometry } from "../ops/geometry.ts";
import { render } from "../ops/render.ts";
import { freePort, startStudio } from "../studio.ts";
import { readHouse, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { gate } from "../../houses/react-vite/house/maker/gate.ts";
import { historyFile, historyOf } from "../../houses/react-vite/house/maker/versions.ts";
import { makeSandbox, repo } from "./sandbox.ts";

const sandbox = makeSandbox("round");
const { root } = sandbox;
const CHATS = join(root, ".chats");
process.env.FARM_PRIVATE = join(root, ".private");
process.env.FARM_TRANSCRIPTS = CHATS;
const DIR = "houses/try";
const at = (file: string) => join(root, DIR, file);
const read = (file: string) => readFileSync(at(file), "utf8");
const ask = (name: string, input: object): Promise<Result> => call([...roundOps, houseNew].find((one: Op) => one.name === name)!, name === "house_new" ? input : { project: DIR, ...input }, { root });
const refused = async (name: string, input: object, says: RegExp) => { const answer = await ask(name, input); assert.ok(!answer.ok, `${name} was let through`); assert.match(`${answer.error} ${answer.hint}`, says); };
const fine = async (name: string, input: object) => { const answer = await ask(name, input); assert.ok(answer.ok, JSON.stringify(answer)); return answer; };
const git = (...args: string[]) => execFileSync("git", ["-C", at("."), "-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.safecrlf=false", ...args], { stdio: "ignore", timeout: 30000 });
let placed: Placed;
const reds = () => gate(placed).red.map(({ says }) => says).join("\n");

const HUMAN = { type: "user", entrypoint: "cli", origin: { kind: "human" }, promptSource: "typed" };
function typed(text: string, more: object = HUMAN): void {
  mkdirSync(join(CHATS, "one"), { recursive: true });
  writeFileSync(join(CHATS, "one", "chat.jsonl"), `${JSON.stringify({ ...more, sessionId: "chat", timestamp: new Date().toISOString(), message: { role: "user", content: text } })}\n`, { flag: "a" });
}
const change = (id: string, file: string, pairs: [string, string][]) => {
  const to = at(`house/rounds/button/${readdirSync(at("house/rounds/button"))[0]}/${id}/${file}`);
  let text = readFileSync(to, "utf8");
  for (const [from, by] of pairs) { assert.ok(text.includes(from), `${from} stands in ${file}`); text = text.replace(from, by); }
  writeFileSync(to, text);
};
const TALL: [string, string][] = [["height: var(--ds-control-sm);", "min-height: 44px;"], ["height: var(--ds-control-md);", "min-height: 44px;"], ["height: var(--ds-control-lg);", "min-height: 48px;"], ["width: 24px; height: 24px;", "width: 44px; height: 44px;"], ["width: var(--ds-control-md); height: var(--ds-control-md);", "width: 44px; height: 44px;"]];
const ROUND: [string, string][] = [...TALL, ["border-radius: var(--ds-radius-sm); }", "border-radius: var(--ds-radius-pill); }"]];

before(async () => {
  await fine("house_new", { dir: DIR, name: "Try", recipe: "quiet-porcelain", dark: "quiet-ink" });
  symlinkSync(join(repo, "node_modules"), at("node_modules"), "junction");
  git("init", "-q"); git("add", "-A"); git("commit", "-qm", "start");
  placed = readHouse(at("house.json"));
});
after(() => { rmSync(at("node_modules"), { force: true }); sandbox.dispose(); });

test("candidates stand beside the part, never in it, and the numbers sort them", async () => {
  for (const [id, says] of [["a", "Keys a finger hits."], ["b", "The same, fully round."], ["c", "Another property."], ["d", "Pale words."]]) await fine("round_try", { piece: "button", id, by: "a test", says });
  change("a", "button.css", TALL);
  change("b", "button.css", ROUND);
  change("c", "Button.tsx", [["  size?: ButtonSize;\n  leadingIcon", "  height: ButtonSize;\n  leadingIcon"]]);
  change("d", "button.css", [...TALL, [".ds-btn--primary { background: var(--ds-bg-accent); color: var(--ds-text-on-accent); }", ".ds-btn--primary { background: var(--ds-bg-accent); color: var(--ds-bg-accent-soft-hover); opacity: .4; }"]]);
  assert.equal(reds(), "", "the house itself has not changed");
  await refused("round_decide", { piece: "button", does: "take", what: "a", words: "take a" }, /not measured yet/);
  const answer = await fine("round_check", { piece: "button" });
  const { candidates, today, sheet } = (answer as { data: { candidates: { id: string; ok: boolean; why: string[] }[]; today: { [check: string]: number }; sheet: string } }).data;
  assert.ok(today["small-target"] > 5, "today's keys are too small");
  assert.deepEqual(candidates.map(({ id, ok }) => [id, ok]), [["a", true], ["b", true], ["c", false], ["d", false]]);
  assert.match(candidates[2].why.join(), /would break a page/);
  assert.match(candidates[3].why.join(), /hard to read/);
  assert.ok(existsSync(join(root, sheet)));
  assert.equal(reds(), "");
});

test("an agent cannot approve: not without words, not with invented ones, not with another agent's, not for a red one", async () => {
  const take = { piece: "button", does: "take", what: "a" };
  await refused("round_decide", take, /No approval came with this.*Only a human approves/);
  await refused("round_decide", { ...take, words: "take a, it is the better one" }, /He has not typed/);
  typed("take a, it is the better one", { ...HUMAN, origin: { kind: "peer" }, isMeta: true });
  typed("take a, it is the better one", { ...HUMAN, entrypoint: "sdk-cli" });
  typed("take a, it is the better one", { ...HUMAN, isSidechain: true });
  typed("take a, it is the better one", { type: "user", entrypoint: "cli" });
  await refused("round_decide", { ...take, words: "take a, it is the better one" }, /He has not typed/);
  typed("yes");
  await refused("round_decide", { ...take, words: "yes" }, /One or two words count only with the session/);
  assert.throws(() => noStandIn({ root: repo }), /only for a trial project/, "a real project knows no stand-in for him");
  typed("yes please take c");
  await refused("round_decide", { ...take, what: "c", words: "yes please take c" }, /Candidate c is red/);
  assert.equal(historyOf(placed, "button").versions.length, 1);
});

test("a decision by a key that is not his is refused, and a history written by hand is red in the gate", async () => {
  const house = slugOf(placed);
  const wish = { house, piece: "button", does: "take", what: "a", words: "" };
  const { privateKey, publicKey } = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]) as webcrypto.CryptoKeyPair;
  const spki = Buffer.from(await webcrypto.subtle.exportKey("spki", publicKey)).toString("base64");
  const { id } = DESK.pair({ name: "an agent", spki }, root) as { id: string };
  assert.deepEqual(DESK.device({ id }, root), { paired: false, pin: false, may_set: false }, "asking is not enough");
  const { asked, text } = DESK["decide/ask"](wish, root) as { asked: object; text: string };
  const sig = Buffer.from(await webcrypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(text))).toString("base64");
  assert.throws(() => DESK.decide({ ...wish, asked, key: id, sig }, root), /This device is not his/);

  const file = historyFile(placed, "button");
  const old = readFileSync(file, "utf8");
  const css = read("house/parts/button/button.css");
  const forged = JSON.parse(old) as { versions: { n: number; files: { [file: string]: string }; approval: { how: string; asked: { does: string; words: string } } }[] };
  const [first] = forged.versions;
  forged.versions.push({ ...first, n: 2, approval: { ...first.approval, how: "quoted", asked: { ...first.approval.asked, does: "take", words: "yes" } } });
  writeFileSync(file, JSON.stringify(forged));
  writeFileSync(at("house/parts/button/button.css"), css.replace("var(--ds-radius-md)", "var(--ds-radius-lg)"));
  assert.match(reds(), /version 2 carries no true approval/);
  assert.match(reds(), /changed since version 2/);
  writeFileSync(file, old);
  writeFileSync(at("house/parts/button/button.css"), css);
  assert.equal(reds(), "");
});

test("a candidate changed after it was measured cannot be taken", async () => {
  change("a", "button.css", [["min-height: 48px;", "min-height: 47px;"]]);
  typed("a is good now");
  await refused("round_decide", { piece: "button", does: "take", what: "a", words: "a is good now" }, /changed after it was measured/);
  change("a", "button.css", [["min-height: 47px;", "min-height: 48px;"]]);
});

test("his words take the winner: next version in its one place, the losers in the history with his reason", async () => {
  typed("take a, b looks like sweets");
  const answer = await fine("round_decide", { piece: "button", does: "take", what: "a", words: "take a, b looks like sweets" });
  assert.match(answer.ok ? answer.summary : "", /button is now version 2/);
  assert.match(read("house/parts/button/button.css"), /min-height: 44px/);
  assert.ok(!existsSync(at("house/rounds/button")), "the candidates have left the house");
  const { versions } = historyOf(placed, "button");
  assert.deepEqual(versions.map(({ n }) => n), [1, 2]);
  assert.equal(versions[1].approval.asked.words, "take a, b looks like sweets");
  assert.deepEqual(versions[1].losers!.map(({ id, why }) => [id, /sweets|never shown/.test(why)]), [["b", true], ["c", true], ["d", true]]);
  for (const { picture } of versions) assert.ok(picture && existsSync(at(`house/history/button/${picture}`)), "each version has its picture");
  assert.equal(reds(), "");
});

test("the next round reads what he said no to, and the same is not shown again", async () => {
  git("add", "-A"); git("commit", "-qm", "version 2");
  const tried = await fine("round_try", { piece: "button", id: "again", by: "a test", says: "Round after all." });
  assert.match(JSON.stringify((tried as { data: object }).data), /b looks like sweets/);
  change("again", "button.css", [["border-radius: var(--ds-radius-sm); }", "border-radius: var(--ds-radius-pill); }"]]);
  const answer = await fine("round_check", { piece: "button" });
  assert.match(answer.ok ? answer.summary : "", /again is red: he has already said no to exactly this: "take a, b looks like sweets"/);
});

test("a real part is drawn, mapped and measured where it stands, and one that is not there is refused", async () => {
  const farm = (op: Op, input: object) => call(op, { project: DIR, ...input }, { root });
  const drawn = await farm(render, { show: "part:button", widths: [390] });
  assert.ok(drawn.ok, JSON.stringify(drawn));
  assert.deepEqual(drawn.changed.map((file) => file.split("/").at(-1)), ["light-en-390.png", "dark-en-390.png"]);
  const measured = await farm(geometry, { target: "part:button", widths: [390] });
  assert.ok(measured.ok && /0 /.test(measured.summary), JSON.stringify(measured).slice(0, 400));
  const missing = await farm(geometry, { target: "part:nothing", widths: [390] });
  assert.ok(!missing.ok && /has no part "nothing"/.test(missing.error));
});

test("his key in the Studio: the device becomes his by his own typing, he sets a PIN, then one press and the PIN bring the first version back", async () => {
  const says = DESK.pair;
  Object.assign(DESK, { pair: (raw: Record<string, unknown>, where: string) => { const answer = says(raw, where) as { says: string }; setTimeout(() => typed(answer.says), 300); return answer; } });
  const studio = await startStudio({ root, port: await freePort() });
  try {
    const press = (pin: string) => `new Promise((done, fail) => {
      const until = Date.now() + 30000;
      const key = (words) => [...document.querySelectorAll("button")].find((one) => one.textContent.includes(words));
      let step = 0;
      const type = () => {
        const field = document.querySelector("#round-pin");
        if (!field) return false;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(field, ${JSON.stringify(pin)});
        field.dispatchEvent(new Event("input", { bubbles: true }));
        setTimeout(() => field.form.requestSubmit(), 100);
        return true;
      };
      const go = () => {
        if (Date.now() > until) return done("late: " + document.body.innerText.slice(0, 900));
        if (step === 0 && key("This device is mine")) { key("This device is mine").click(); step = 1; }
        else if (step === 1 && key("Set my PIN") && type()) step = 2;
        else if (step === 2 && key("Bring this one back")) { key("Bring this one back").click(); step = 3; }
        else if (step === 3 && key("Bring version 1 back") && type()) step = 4;
        else if (step === 4 && document.querySelector(".ds-round__pin .ds-problem")) return done(document.querySelector(".ds-round__pin .ds-problem").textContent);
        else if (step === 4 && document.querySelector("[role=status]")) return done(document.querySelector("[role=status]").textContent);
        setTimeout(go, 200);
      };
      go();
    })`;
    rmSync(at("house/rounds"), { recursive: true });
    const [seen] = await shoot([{ url: `${studio.url}/#/rounds/${slugOf(placed)}/button`, width: 390, height: 844, out: join(root, "shots", "key.png"), waitFor: ".ds-round__past", probe: press("a7-trial") }], { root });
    assert.equal(seen.probe, "button is now version 3: version 1 is back.");
  } finally { await studio.close(); Object.assign(DESK, { pair: says }); }
  assert.match(read("house/parts/button/button.css"), /height: var\(--ds-control-md\)/);
  const { versions } = historyOf(placed, "button");
  assert.equal(versions[2].approval.how, "key");
  assert.deepEqual(versions[2].files, versions[0].files);
  assert.equal(reds(), "");
});

test("a repair that changes no picture needs nobody; one that changes a single corner needs him", async () => {
  git("add", "-A"); git("commit", "-qm", "version 3");
  const code = read("house/parts/button/Button.tsx");
  writeFileSync(at("house/parts/button/Button.tsx"), code.replace("title={label}", "title={label || undefined}"));
  assert.match(reds(), /changed since version 3/);
  const answer = await fine("round_same", { piece: "button" });
  assert.match(answer.ok ? answer.summary : "", /all equal. It is version 4 now/);
  assert.equal(reds(), "");
  git("add", "-A"); git("commit", "-qm", "version 4");
  const sheet = "house/parts/button/button.css";
  const css = read(sheet);
  const planted = async (from: string, to: string, says: RegExp) => { assert.ok(css.includes(from), from); writeFileSync(at(sheet), css.replace(from, to)); await refused("round_same", { piece: "button" }, says); writeFileSync(at(sheet), css); };
  await planted("border-radius: var(--ds-radius-xs); }", "border-radius: var(--ds-radius-sm); }", /\.ds-icon-btn--sm border-radius/);
  const [hover] = /[^\n]*:hover[^\n]*\{[^\n]*\}/.exec(css) ?? [];
  assert.ok(hover);
  await planted(hover, hover.replace("{", "{ opacity: .5;"), /:hover[^;]* opacity: nothing -> \.5/);
  const drawn = code.replace("title={label}", "title={label} style={{ marginInlineStart: 3 }}");
  assert.notEqual(drawn, code);
  writeFileSync(at("house/parts/button/Button.tsx"), drawn);
  await refused("round_same", { piece: "button" }, /of 4 pictures of button changed/);
  writeFileSync(at("house/parts/button/Button.tsx"), code.replace("title={label}", "title={label || undefined}"));
  assert.equal(reds(), "");
});

test("a style goes the same way: a recipe of the farm is a candidate for every part and page", async () => {
  const tried = await fine("round_try", { piece: "style-look", id: "ink", by: "a test", says: "A quieter light.", recipe: "quiet-celadon", dark: "quiet-ink" });
  assert.ok(tried.ok);
  const answer = await fine("round_check", { piece: "style-look" });
  const [one] = (answer as { data: { candidates: { ok: boolean; why: string[] }[] } }).data.candidates;
  if (!one.ok) assert.match(one.why.join(), /\d/, "a red one says why by number");
  typed("keep today, the green is too pale");
  await fine("round_decide", { piece: "style-look", does: "keep", words: "keep today, the green is too pale" });
  assert.equal(historyOf(placed, "style-look").kept[0].losers[0].id, "ink");
  assert.equal(reds(), "");
});

test("a Tailwind part is drawn as it looks: new classes of a candidate too, paths of tsconfig.json followed, and never bare", async () => {
  const dir = join(root, "houses/winds");
  const put = (files: Record<string, string>, to = dir) => { for (const [file, text] of Object.entries(files)) { mkdirSync(join(to, file, ".."), { recursive: true }); writeFileSync(join(to, file), text); } };
  const compile = `const RULES = { "bg-ink": "background-color: #101418", "bg-night": "background-color: #14324a", "text-white": "color: #fff", "min-h-11": "min-height: 44px", "min-w-11": "min-width: 44px", "px-4": "padding-inline: 16px", "text-sm": "font-size: 14px", "font-medium": "font-weight: 500", "rounded-md": "border-radius: 6px", "rounded-xl": "border-radius: 12px" };
exports.compile = async (text) => ({ features: text.includes('"tailwindcss"') ? 1 : 0, sources: [], build: (names) => [...new Set(names)].filter((name) => RULES[name]).map((name) => "." + name + " { " + RULES[name] + "; }").join("\\n") });`;
  put({
    "@tailwindcss/vite/package.json": "{}", "@tailwindcss/node/package.json": '{ "main": "index.js" }', "@tailwindcss/oxide/package.json": '{ "main": "index.js" }', "@tailwindcss/node/index.js": compile,
    "@tailwindcss/oxide/index.js": "exports.Scanner = class { scan() { return []; } scanFiles(files) { return files.flatMap(({ content }) => content.split(/[^\\w-]+/)); } };",
  }, join(root, "houses/node_modules"));
  const key = (name: string, more: string) => `export function ${name}({ off }: { off?: boolean }) {\n  return <button type="button" disabled={off} className="min-h-11 min-w-11 rounded-md px-4 text-sm font-medium text-white ${more}">Order</button>;\n}\n`;
  const main = 'import { createRoot } from "react-dom/client";\nimport "@/app.css";\nimport { states } from "@/parts/save/states";\ncreateRoot(document.getElementById("stage")!).render(<main>{states.map((one) => <figure key={one.name}>{one.draw()}</figure>)}</main>);\n';
  put({
    "house.json": JSON.stringify({ shape: 1, name: "Winds", house: "src", parts: ["src/parts"], tokens: [], pages: ["app"], take: {}, stage: "src/stage", classes: "dist/app.css" }),
    "tsconfig.json": '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }] }',
    "tsconfig.app.json": '{ "compilerOptions": { "target": "ES2022", "lib": ["ES2022", "DOM"], "module": "ESNext", "moduleResolution": "bundler", "jsx": "react-jsx", "strict": true, "noEmit": true, "skipLibCheck": true, "types": ["vite/client"], "paths": { "@/*": ["./src/*"] } }, "include": ["src", "app"], "exclude": ["src/rounds"] }',
    "dist/app.css": ".bg-ink { background-color: #101418; } .text-white { color: #fff; } .min-h-11 { min-height: 44px; } .min-w-11 { min-width: 44px; } .px-4 { padding-inline: 16px; } .text-sm { font-size: 14px; } .font-medium { font-weight: 500; } .rounded-md { border-radius: 6px; }",
    "src/app.css": '@import "tailwindcss";\n', "src/stage/index.html": '<!doctype html><html lang="en"><body><div id="stage"></div><script type="module" src="./main.tsx"></script></body></html>', "src/stage/main.tsx": main,
    "src/parts/save/Save.tsx": key("Save", "bg-ink"), "src/parts/save/states.tsx": 'import { Save } from "./Save";\nexport const states = [{ name: "usual", draw: () => <Save /> }, { name: "other", draw: () => <Save off={false} /> }];\n',
    "src/parts/send/Send.tsx": key("Send", "bg-ink"), "app/App.tsx": 'import { Save } from "@/parts/save/Save";\nexport const App = () => <Save off />;\n',
  });
  symlinkSync(join(repo, "node_modules"), join(dir, "node_modules"), "junction");
  const inWinds = (name: string, input: object) => call(roundOps.find((one: Op) => one.name === name)!, { project: "houses/winds", piece: "save", ...input }, { root });
  type Told = { data: { candidates: { id: string; ok: boolean; why: string[]; unchecked?: string[] }[] } };
  try {
    for (const [id, from, to] of [["new", "bg-ink", "bg-night rounded-xl"], ["typo", "rounded-md", "rounded-xll"], ["type", "off?: boolean", "off: string"]]) {
      assert.ok((await inWinds("round_try", { id, by: "a test", says: "Another ground." })).ok);
      const file = join(dir, "src/rounds/save/1", id, "Save.tsx");
      const code = readFileSync(file, "utf8");
      assert.ok(code.includes(from));
      writeFileSync(file, code.replace(from, to));
    }
    const answer = await inWinds("round_check", {});
    assert.ok(answer.ok, JSON.stringify(answer));
    const [fresh, typo, type] = (answer as unknown as Told).data.candidates;
    assert.deepEqual([fresh.ok, fresh.why, fresh.unchecked], [true, [], undefined], "a class no build has seen is drawn and judged, and what the house refuses today already is not held against it");
    assert.match(typo.why.join(), /classes that no sheet explains: rounded-xll/);
    assert.match(type.why.join(), /it would break a page: app\/App\.tsx:2 /);
    const shot = join(root, "shots/rounds", readdirSync(join(root, "shots/rounds")).find((name) => name.startsWith("winds"))!, "save/1");
    assert.notDeepEqual(readFileSync(join(shot, "new", "light-en-390.png")), readFileSync(join(shot, "today", "light-en-390.png")));
    writeFileSync(join(dir, "src/stage/main.tsx"), main.replace('import "@/app.css";\n', ""));
    for (const bare of [await inWinds("round_check", {}), await call(render, { project: "houses/winds", show: "part:save" }, { root })]) {
      assert.ok(!bare.ok, "an unstyled picture was shown");
      assert.match(bare.error, /Winds cannot be drawn as it looks: the stage draws it without 8 of its classes/);
    }
  } finally { rmSync(join(dir, "node_modules"), { force: true }); rmSync(dir, { recursive: true, force: true }); rmSync(join(root, "houses/node_modules"), { recursive: true, force: true }); }
});

test("a round looks at the class lists of a candidate through the finished sheet, and says plainly when it could not", async () => {
  const house = read("house.json");
  const glow = (id: string) => {
    const file = at(`house/rounds/badge/${readdirSync(at("house/rounds/badge"))[0]}/${id}/Badge.tsx`);
    const code = readFileSync(file, "utf8");
    assert.ok(code.includes('"ds-badge"'));
    writeFileSync(file, code.replace('"ds-badge"', '"ds-badge built-glow"'));
  };
  type Told = { data: { today: { slop: number }; candidates: { ok: boolean; why: string[]; numbers: { slop: number }; unchecked?: string[] }[] } };
  await fine("round_try", { piece: "badge", id: "glow", by: "a test", says: "A glow." });
  glow("glow");
  const blind = (await fine("round_check", { piece: "badge" }) as unknown as Told).data;
  assert.match(blind.candidates[0].unchecked!.join(), /habits of machine design: 1 class list in 1 part wears classes that no named sheet explains \(built-glow\)/);
  try {
    mkdirSync(at("dist"), { recursive: true });
    writeFileSync(at("dist/app.css"), ".built-glow { box-shadow: 0 0 24px oklch(0.6 0.25 260 / 50%); }\n");
    writeFileSync(at("house.json"), JSON.stringify({ ...JSON.parse(house) as object, classes: "dist/app.css" }));
    const seen = (await fine("round_check", { piece: "badge" }) as unknown as Told).data;
    assert.equal(seen.candidates[0].unchecked, undefined);
    assert.equal(seen.candidates[0].numbers.slop, seen.today.slop + 1);
    assert.match(seen.candidates[0].why.join(), new RegExp(`${seen.today.slop + 1} habits of machine design, today ${seen.today.slop}`));
  } finally { writeFileSync(at("house.json"), house); rmSync(at("dist"), { recursive: true, force: true }); rmSync(at("house/rounds/badge"), { recursive: true, force: true }); }
});
