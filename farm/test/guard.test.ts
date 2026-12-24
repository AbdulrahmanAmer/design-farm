import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { repo } from "./sandbox.ts";

const GUARD = join(repo, "scripts", "design-guard.mjs");
const base = join(process.env.FARM_TEST_TMP ?? join(repo, "..", ".farm-test"), `guard-${process.pid}-${Date.now()}`);
mkdirSync(join(base, "farm", "lib"), { recursive: true });
cpSync(join(repo, "farm", "lib", "slop.ts"), join(base, "farm", "lib", "slop.ts"));
cpSync(join(repo, "houses", "react-vite", "house", "maker"), join(base, "houses", "react-vite", "house", "maker"), { recursive: true });
after(() => rmSync(base, { recursive: true, force: true }));

const put = (rel: string, text: string) => {
  mkdirSync(dirname(join(base, rel)), { recursive: true });
  writeFileSync(join(base, rel), text);
  return join(base, rel);
};
const hook = (input: unknown, root = base, raw?: string) => {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [GUARD], { input: raw ?? JSON.stringify(input), env: { ...process.env, DESIGN_GUARD_ROOT: root }, encoding: "utf8", timeout: 15000 });
  return { code: r.status, out: r.stdout, ms: Date.now() - t0 };
};

const BAD = [
  ".ds-hero { border-radius: var(--ds-radius-lg); background: linear-gradient(120deg, var(--ds-bg-highlight), color-mix(in srgb, var(--ds-bg-highlight) 45%, var(--ds-bg-surface))); }",
  '.ds-hero::before { content: ""; position: absolute; inset: -12px; border: 1.5px solid var(--ds-border-subtle); border-bottom: 0; }',
  ".ds-hero__photo { border-radius: calc(var(--ds-radius-lg) - 6px); box-shadow: 0 0 0 4px var(--ds-bg-surface), var(--ds-shadow-2); }",
].join("\n");
const CLEAN = ".ds-hero { padding: var(--ds-space-4); border-radius: var(--ds-radius-lg); background: var(--ds-bg-surface); box-shadow: var(--ds-shadow-1); }\n";

test("a CSS write under remix/ that shows the defaults is blocked, with every finding, the stop line and the fix", () => {
  const file = put("remix/999-x/self/page.css", BAD);
  const r = hook({ hook_event_name: "PostToolUse", tool_name: "Write", tool_input: { file_path: file, content: BAD }, tool_response: {} });
  assert.equal(r.code, 0);
  const out = JSON.parse(r.out);
  assert.equal(out.decision, "block");
  assert.match(out.reason, /stop: this is a default; redirect to the reference's measured geometry \(guides\/standards\.md\)/);
  for (const id of ["diagonal-wash", "decorative-outline", "radius-off-ladder", "sticker-ring"]) assert.match(out.reason, new RegExp(`defaults/${id}`), id);
  assert.match(out.reason, /remix\/999-x\/self\/page\.css:3/);
  assert.ok(r.ms < 5000, `${r.ms} ms`);
});

test("a clean write is silent; a file outside remix/ ui/ studio/ kits/ or not CSS/HTML is not looked at", () => {
  const clean = put("ui/components/x/Hero.css", CLEAN);
  assert.deepEqual([hook({ tool_name: "Write", tool_input: { file_path: clean } }).out], [""]);
  const outside = put("refs/999-x/rebuild/screen.css", BAD);
  assert.equal(hook({ tool_name: "Write", tool_input: { file_path: outside } }).out, "");
  const notCss = put("remix/999-x/notes.md", BAD);
  assert.equal(hook({ tool_name: "Write", tool_input: { file_path: notCss } }).out, "");
  const read = put("studio/x.css", BAD);
  assert.equal(hook({ tool_name: "Read", tool_input: { file_path: read } }).out, "");
});

test("an Edit is judged on what it introduced: old findings elsewhere in the file do not block, a new default does", () => {
  const old = BAD + "\n.ds-row { padding: var(--ds-space-3); }\n";
  const after1 = old.replace("padding: var(--ds-space-3)", "padding: var(--ds-space-4)");
  const file = put("kits/x/components.css", after1);
  const quiet = hook({ tool_name: "Edit", tool_input: { file_path: file, old_string: "padding: var(--ds-space-3)", new_string: "padding: var(--ds-space-4)" } });
  assert.equal(quiet.out, "", "the edit added nothing");
  const added = "padding: var(--ds-space-4); box-shadow: 0 0 0 6px #fff";
  put("kits/x/components.css", after1.replace("padding: var(--ds-space-4)", added));
  const loud = hook({ tool_name: "MultiEdit", tool_input: { file_path: file, edits: [{ old_string: "padding: var(--ds-space-4)", new_string: added }] } });
  const out = JSON.parse(loud.out);
  assert.equal(out.decision, "block");
  assert.match(out.reason, /1 finding\(s\) this write introduced, 1 of them/);
  assert.match(out.reason, /sticker-ring/);
  const viaOriginal = hook({ tool_name: "Write", tool_input: { file_path: file }, tool_response: { originalFile: after1 } });
  assert.match(JSON.parse(viaOriginal.out).reason, /sticker-ring/);
});

test("it fails open: bad JSON, no stdin, a root without the rules, a missing file all end with exit 0 and no output", () => {
  const file = put("remix/999-x/self/fail.css", BAD);
  for (const r of [
    hook(null, base, "{not json"),
    hook(null, base, ""),
    hook({ tool_name: "Write", tool_input: { file_path: file } }, join(base, "no-such-root")),
    hook({ tool_name: "Write", tool_input: { file_path: join(base, "remix/999-x/gone.css") } }),
    hook({ tool_name: "Write", tool_input: {} }),
  ]) {
    assert.equal(r.code, 0);
    assert.equal(r.out, "");
  }
  const broken = join(base, "broken");
  put("broken/farm/lib/slop.ts", "throw new Error('boom');\n");
  put("broken/remix/a.css", BAD);
  const r = hook({ tool_name: "Write", tool_input: { file_path: join(broken, "remix/a.css") } }, broken);
  assert.deepEqual([r.code, r.out], [0, ""]);
});

test(".claude/settings.json is valid JSON and runs the guard after Write, Edit and MultiEdit, failing open", () => {
  const s = JSON.parse(readFileSync(join(repo, ".claude", "settings.json"), "utf8"));
  const entry = s.hooks.PostToolUse.find((e: { matcher: string }) => /Write/.test(e.matcher));
  assert.deepEqual(entry.matcher.split("|").sort(), ["Edit", "MultiEdit", "Write"]);
  const h = entry.hooks[0];
  assert.equal(h.command, "node");
  assert.match(h.args[0], /scripts\/design-guard\.mjs$/);
  assert.ok(h.timeout <= 5);
  assert.equal(h.onFailure, "continue");
});

const app = `${base}-app`;
after(() => rmSync(app, { recursive: true, force: true }));
const HOUSE = { shape: 1, name: "App", house: "house", parts: ["house/parts"], tokens: ["house/tokens"], pages: ["src"], take: { "@house": "house/made/index.ts" }, themes: ["light"], langs: ["en"], guard: "block" };
const lay = (rel: string, text: string) => { mkdirSync(dirname(join(app, rel)), { recursive: true }); writeFileSync(join(app, rel), text); return join(app, rel); };
const wrote = (rel: string, text: string, more: object = {}) => hook({ tool_name: "Write", tool_input: { file_path: lay(rel, text), content: text }, ...more }).out;
const reason = (out: string): string => { assert.ok(out, "the guard said nothing"); const { decision, reason: why } = JSON.parse(out); assert.equal(decision, "block"); return why; };
lay("house.json", JSON.stringify(HOUSE));
for (const name of ["postcss", "typescript", "nanoid", "picocolors", "source-map-js"]) { mkdirSync(join(base, "node_modules"), { recursive: true }); symlinkSync(join(repo, "node_modules", name), join(base, "node_modules", name), "junction"); }
lay("house/tokens/look.css", ":root { --size: 16px; }\n");
lay("house/parts/key/Key.tsx", 'export const Key = () => <button type="button" className="ds-key" />;\n');
lay("house/parts/key/key.css", ".ds-key { font-size: var(--size); }\n");

test("in a project with a house: a look outside it, a page that styles itself, a drawn page and a second copy are refused", () => {
  assert.match(reason(wrote("src/x.css", ".x { gap: 0; }")), /src\/x\.css: a look outside the house/);
  assert.match(reason(wrote("src/Page.tsx", 'export const Page = () => <Key className="x" />;')), /className on a page/);
  assert.match(reason(wrote("src/Page.tsx", "export const Key = () => null;")), /a second Key, the house has one/);
  assert.match(reason(wrote("draft/new.html", "<style>p { color: red }</style>")), /a drawn page with its own style/);
  assert.match(reason(wrote("house/parts/knob/Knob.tsx", "export const Key = () => null;")), /a second Key, key has one/);
  assert.match(reason(wrote("house/parts/key/key.css", ".ds-key { font-size: 13px; }")), /bare, no token: font-size: 13px/);
  rmSync(join(app, "house/parts/knob"), { recursive: true });
});

test("in a project with a house: an ordinary page, a marked trial, a document and a broken house.json are left alone", () => {
  assert.equal(wrote("src/Page.tsx", 'import { Key } from "@house";\nexport const Page = () => <Key />;'), "");
  assert.equal(wrote("draft/new.html", "<!-- house: trial --><style>p { color: red }</style>"), "");
  assert.equal(wrote("docs/x.md", "className"), "");
  lay("house.json", "{");
  assert.equal(wrote("src/x.css", ".x { gap: 0; }"), "");
  lay("house.json", JSON.stringify({ ...HOUSE, guard: undefined }));
  const said = JSON.parse(wrote("src/x.css", ".x { gap: 0; }"));
  assert.equal(said.decision, undefined, "without guard: block it only says so");
  assert.match(said.hookSpecificOutput.additionalContext, /a look outside the house/);
  lay("house.json", JSON.stringify(HOUSE));
});

test("in a project without a house: one hint in a session, never a stop", () => {
  process.env.DESIGN_GUARD_STATE = join(base, "state");
  rmSync(join(app, "house.json"));
  lay("package.json", "{}");
  const said = JSON.parse(wrote("src/x.css", BAD, { session_id: "s1" }));
  assert.equal(said.decision, undefined);
  assert.match(said.hookSpecificOutput.additionalContext, /has no house/);
  assert.equal(wrote("src/y.css", BAD, { session_id: "s1" }), "");
});

test("a run whose choice is made is closed, and a page of a new run says that it is a trial", () => {
  put("remix/998-x/contract.json", JSON.stringify({ trial: true }));
  const page = put("remix/998-x/self/page.html", "<p>x</p>");
  assert.match(reason(hook({ tool_name: "Write", tool_input: { file_path: page } }).out), /house: trial/);
  put("remix/998-x/self/page.html", "<!-- house: trial --><p>x</p>");
  assert.equal(hook({ tool_name: "Write", tool_input: { file_path: page } }).out, "");
  put("remix/998-x/contract.json", JSON.stringify({ trial: true, banked: "self" }));
  assert.match(reason(hook({ tool_name: "Write", tool_input: { file_path: page } }).out), /Into the house now: farm_round_try/);
});
