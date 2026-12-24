/**
 * The read, find and check operations (search, component_code, tokens, slop_audit, lint, contrast,
 * measure_image, compare, curve) through call(), on a throwaway copy of the farm. The MCP test calls each one with
 * its example; this file tests behaviour: the happy path, every refusal with its hint, the repeat.
 */
import { strict as assert } from "node:assert";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { call, type Op } from "../ops.ts";
import { checkOps } from "../ops/check.ts";
import { componentCode, search } from "../ops/find.ts";
import { get, list } from "../ops/read.ts";
import { tokenOps } from "../ops/tokens.ts";
import { auditText, RULES, SIGNS, verdictOf } from "../lib/slop.ts";
import { lintClassSelectors, lintTsx } from "../lib/lint.ts";
import { facetBlocks } from "../lib/tokens.ts";
import { searchIndex, type Item } from "../lib/search.ts";
import { makeSandbox, repo } from "./sandbox.ts";

const sandbox = makeSandbox("check");
after(() => sandbox.dispose());
const root = sandbox.root;

const by = (name: string): Op => [...checkOps, ...tokenOps, search, componentCode].find((o) => o.name === name)!;
const run = (name: string, input: unknown) => call(by(name), input, { root });
type Data = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ok = async (name: string, input: unknown): Promise<{ summary: string; data: Data; changed: string[] }> => {
  const r = await run(name, input);
  assert.ok(r.ok, `${name} failed: ${JSON.stringify(r)}`);
  return r as never;
};
const refused = async (name: string, input: unknown, error: RegExp, hint: RegExp) => {
  const r = await run(name, input);
  assert.equal(r.ok, false, `${name} should refuse`);
  if (!r.ok) {
    assert.match(r.error, error);
    assert.match(r.hint, hint);
  }
};
const write = (path: string, text: string) => {
  mkdirSync(join(root, path, ".."), { recursive: true });
  writeFileSync(join(root, path), text);
};
const fixture = (name: string) => join(repo, "farm", "test", "fixtures", "slop", name);
const PNG_A = "remix/001-farm-home/directions/ledger/shot-1360.png";
const PNG_B = "remix/001-farm-home/directions/marquee/shot-1360.png";

// ---- search ---------------------------------------------------------------------------------------------------

test("search finds a facet by its id, and the id works in farm_get", async () => {
  const { data } = await ok("search", { query: "ink", kinds: ["facet"] });
  const hit = data.hits.find((h: Data) => h.id === "palette/ink");
  assert.ok(hit, "palette/ink is among the hits");
  assert.equal(hit.kind, "facet");
  assert.ok(hit.why.length <= 160);
  const got = await call(get, { kind: hit.kind, id: hit.id }, { root });
  assert.ok(got.ok);
});

test("search ranks an id or title match above a body match, and lists every kind it finds", async () => {
  const { data } = await ok("search", { query: "Button", limit: 50 });
  assert.equal(data.hits[0].id, "Button", "the component named Button comes first");
  assert.ok(data.hits.some((h: Data) => h.kind !== "component"), "other kinds mention it too");
});

test("search scores a word in the id or title 3, in the tags 2, in the body 1, and needs one word to match", () => {
  const item = (id: string, over: Partial<Item>): Item => ({ kind: "component", id, title: id, tags: [], body: "", path: "p", ...over });
  const items = [
    item("in-body", { body: "a calm surface" }),
    item("in-tags", { tags: ["calm"] }),
    item("calm", {}),
    item("nothing", { body: "loud" }),
    item("two-words", { title: "calm surface", body: "calm" }),
  ];
  assert.deepEqual(searchIndex(items, "calm").map((h) => h.id), ["two-words", "calm", "in-tags", "in-body"]);
  assert.deepEqual(searchIndex(items, "calm surface").map((h) => h.id), ["two-words", "calm", "in-body", "in-tags"]);
  assert.equal(searchIndex(items, "calm", ["facet"]).length, 0, "the kinds filter");
  const why = searchIndex([item("x", { body: `first line\n${"calm ".repeat(60)}` })], "calm")[0].why;
  assert.ok(why.length <= 160 && why.startsWith("calm calm"));
});

test("search ids are the ids the farm takes: references, recipes, components, languages, remix, principles, guides", async () => {
  const kinds = ["reference", "recipe", "component", "language", "remix", "principle", "guide"];
  for (const kind of kinds) {
    const { data } = await ok("search", { query: kind === "guide" ? "slop" : kind === "principle" ? "keep" : kind === "language" ? "kit" : "a e i o", kinds: [kind], limit: 50 });
    if (!data.hits.length) continue;
    for (const h of data.hits.slice(0, 3)) {
      assert.equal(h.kind, kind);
      if (["reference", "recipe", "component", "language", "remix"].includes(kind)) assert.ok((await call(get, { kind: kind as never, id: h.id }, { root })).ok, `${kind} ${h.id}`);
    }
  }
  const seen = new Set<string>();
  for (const kind of ["reference", "facet", "recipe", "component", "language", "remix", "principle", "guide"]) {
    const { data } = await ok("search", { query: "a e i o u", kinds: [kind], limit: 1 });
    if (data.total) seen.add(kind);
  }
  assert.ok(seen.size >= 7, `hits of ${seen.size} kinds: ${[...seen]}`);
});

test("search paginates with total, count, offset, has_more, next_offset and no overlap", async () => {
  const one = (await ok("search", { query: "ink", limit: 2 })).data;
  assert.equal(one.count, 2);
  assert.equal(one.has_more, true);
  assert.equal(one.next_offset, 2);
  const two = (await ok("search", { query: "ink", limit: 2, offset: one.next_offset })).data;
  assert.equal(two.offset, 2);
  assert.equal(two.total, one.total);
  const ids = [...one.hits, ...two.hits].map((h: Data) => `${h.kind}:${h.id}`);
  assert.equal(new Set(ids).size, ids.length);
  const last = (await ok("search", { query: "ink", limit: 50, offset: one.total - 1 })).data;
  assert.equal(last.has_more, false);
  assert.equal(last.next_offset, null);
});

test("search answers no hit with ok and a hint, and refuses an empty query", async () => {
  const none = await ok("search", { query: "zzzxqj" });
  assert.equal(none.data.total, 0);
  assert.match(none.summary, /No hit/);
  const r = await run("search", { query: "" });
  assert.equal(r.ok, false);
  const bad = await run("search", { query: "ink", limit: 500 });
  assert.equal(bad.ok, false);
});

// ---- component_code -------------------------------------------------------------------------------------------

test("component_code returns the files and the Props types of the component", async () => {
  const { data } = await ok("component_code", { name: "button" });
  assert.equal(data.name, "Button");
  assert.equal(data.files.tsx.path, "ui/components/primitives/Button.tsx");
  assert.match(data.files.tsx.text, /export function Button/);
  assert.match(data.files.css.text, /\.ds-btn/);
  assert.equal(data.files.example.path, "ui/components/primitives/Button.example.tsx");
  assert.match(data.files.example.text, /export const examples/);
  assert.match(data.props, /^export interface ButtonProps/);
  assert.ok(!data.props.includes("IconButtonProps") || data.props.includes("ButtonProps"));
});

test("component_code returns only the parts asked for, and refuses an unknown name with the known ones", async () => {
  const { data } = await ok("component_code", { name: "Button", parts: ["css"] });
  assert.deepEqual(Object.keys(data.files), ["css"]);
  await refused("component_code", { name: "Buton" }, /No component "Buton"/, /Known: .*Button/);
});

test("component_code leaves out the text of the largest part past 25,000 characters and says where it is", async () => {
  write("ui/components/primitives/Badge.css", ".ds-badge { color: var(--ds-text-primary); }\n" + "/* padding */\n".repeat(3000));
  const { data } = await ok("component_code", { name: "Badge" });
  assert.equal(data.files.css.text, null);
  assert.match(data.files.css.omitted, /ui\/components\/primitives\/Badge\.css/);
  assert.deepEqual(data.omitted, ["ui/components/primitives/Badge.css"]);
  assert.match(data.files.tsx.text, /Badge/, "the smaller part stays");
});

// ---- tokens ---------------------------------------------------------------------------------------------------

test("tokens: a recipe gives its mix and the roles in cascade order, base first", async () => {
  const { data } = await ok("tokens", { recipe: "quiet-ink" });
  const reg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
  assert.deepEqual(data.mix, reg.recipes["quiet-ink"]);
  const keys = Object.keys(data.roles);
  assert.equal(keys[0], "--ds-text-2xs", "base.css comes first");
  const ink = facetBlocks(root).find((b) => b.axis === "palette" && b.id === "ink")!;
  for (const role of Object.keys(ink.roles)) assert.ok(role in data.roles, role);
  const density = facetBlocks(root).find((b) => b.axis === "density" && b.id === data.mix.density)!;
  assert.equal(data.roles["--ds-density"], density.roles["--ds-density"], "the recipe's density facet overrides base.css");
  assert.ok(keys.indexOf("--ds-text-2xs") < keys.indexOf(Object.keys(ink.roles)[0]));
});

test("tokens: a mix goes on top of the recipe, and missing axes take the first option", async () => {
  const withMix = (await ok("tokens", { recipe: "quiet-ink", mix: { density: "compact" } })).data;
  assert.equal(withMix.mix.density, "compact");
  assert.equal(withMix.roles["--ds-density"], "0.8");
  const bare = (await ok("tokens", { mix: { palette: "ink" } })).data;
  const reg = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
  assert.deepEqual(bare.mix, { palette: "ink", depth: reg.facets.depth[0].id, shape: reg.facets.shape[0].id, type: reg.facets.type[0].id, density: reg.facets.density[0].id });
});

test("tokens: css is one standalone :root block with the same roles", async () => {
  const json = (await ok("tokens", { recipe: "quiet-ink" })).data;
  const css = (await ok("tokens", { recipe: "quiet-ink", format: "css" })).data.css as string;
  assert.ok(css.startsWith(":root {\n"));
  assert.equal(css.match(/^ {2}--ds-/gm)!.length, Object.keys(json.roles).length);
  assert.ok(!css.includes("[data-"));
});

test("tokens: an unknown recipe or facet is refused with the known ones", async () => {
  await refused("tokens", { recipe: "nope" }, /No recipe "nope"/, /Known recipes: .*quiet-ink/);
  await refused("tokens", { mix: { palette: "nope" } }, /No palette facet "nope"/, /Known palette facets: .*ink/);
  assert.equal((await run("tokens", { format: "xml" })).ok, false);
});

// ---- slop_audit -----------------------------------------------------------------------------------------------

test("the rules are data: at least 25, every sign covered, each with a fix", () => {
  assert.ok(RULES.length >= 25, `${RULES.length} rules`);
  for (const s of SIGNS) assert.ok(RULES.some((r) => r.sign === s), `sign ${s} has a rule`);
  assert.equal(new Set(RULES.map((r) => r.id)).size, RULES.length);
  for (const r of RULES) assert.ok(r.fix.length > 20 && (r.test || r.scan), r.id);
});

// One line that shows each sign, and one that looks close and must stay clean.
const SAMPLES: Record<string, [string, string]> = {
  "gradient-hue": ["a { background: linear-gradient(90deg, #8b5cf6, #3b82f6); }", "a { background: linear-gradient(#ffffff, #f0f0f0); }"],
  "gradient-text": ["h1 { -webkit-background-clip: text; }", "h1 { color: var(--text); }"],
  "coloured-glow": ["a { box-shadow: 0 0 24px rgba(139, 92, 246, 0.8); }", "a { box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); border: 1px solid #8b5cf6; }"],
  emoji: ["<p>Ship it 🚀</p>", "<p>Ship it</p>"],
  "hype-words": ["<p>Unlock seamless collaboration</p>", "<p>Plan the week with your team</p>"],
  exclamation: ["<h2>Welcome aboard!</h2>", "a { color: red !important; } if (a !== b) {}"],
  "greeting-headline": ["<h1>Good morning, Sam</h1>", "<h1>Today</h1>"],
  "new-badge": ['<span class="b">New</span>', "<span>Newest first</span>"],
  "fake-claims": ["<p>Loved by 10,000+ teams</p>", "<p>Used by 14 teams</p>"],
  "placeholder-search": ['<input placeholder="Search anything...">', '<input placeholder="Search projects">'],
  "heavy-weight": ["h1 { font-weight: 800; }", "h1 { font-weight: 500; }"],
  "negative-tracking": ["h1 { letter-spacing: -0.03em; }", "h1 { letter-spacing: 0; }"],
  "italic-emphasis": ["em { font-style: italic; }", "em { font-style: normal; }"],
  "off-grid-spacing": [".a { padding: 13px 16px; }", ".a { padding: 12px 16px; margin: 2px; }"],
  "off-grid-tailwind": ['<div class="mt-[13px] p-1.5">', '<div class="mt-[12px] p-2 p-0.5">'],
  "equal-card-row": [".g { grid-template-columns: repeat(3, 1fr); }", ".g { grid-template-columns: 1.6fr 1fr 1fr; }"],
  glass: [".a { backdrop-filter: blur(12px); }", ".a { background: var(--surface); }"],
  blob: [".a { filter: blur(120px); }", ".a { filter: blur(2px); }"],
  pulse: ['<i class="animate-pulse">', '<i class="live">'],
  ping: ['<i class="animate-ping">', '<i class="live">'],
  bounce: ['<i class="animate-bounce">', '<i class="live">'],
  shimmer: [".a { animation: shimmer 2s; }", ".a { opacity: 1; }"],
  "transition-all": [".a { transition: all 0.3s ease; }", ".a { transition: background-color 120ms ease; }"],
  "layout-animation": [".a { transition: width 0.4s ease; }", ".a { transition: opacity 120ms ease; }"],
  "infinite-animation": [".a { animation: spin 1s linear infinite; }", ".a { animation: fade 200ms ease 1; }"],
  "bouncy-easing": [".a { transition: opacity 1s cubic-bezier(0.34, 1.56, 0.64, 1); }", ".a { transition: opacity 1s cubic-bezier(0.2, 0, 0, 1); }"],
  parallax: ['<div data-parallax="0.4">', "<div>"],
  "sticker-ring": [
    ".a img { box-shadow: 0 0 0 4px var(--ds-bg-surface), var(--ds-shadow-2); }",
    ".a:focus-visible { box-shadow: 0 0 0 3px var(--ds-focus-ring); } .dot { box-shadow: 0 0 0 2px var(--ds-bg-surface); }",
  ],
  "diagonal-wash": [
    ".h { background: linear-gradient(120deg, var(--ds-bg-highlight) 0%, color-mix(in srgb, var(--ds-bg-highlight) 45%, var(--ds-bg-surface)) 100%); }",
    ".f { background: linear-gradient(to top, var(--ds-bg-app) 48%, color-mix(in srgb, var(--ds-bg-app) 0%, transparent)); } .g { background: linear-gradient(180deg, var(--ds-bg-app), var(--ds-bg-sunken)); }",
  ],
};
for (const [id, [bad, clean]] of Object.entries(SAMPLES)) {
  test(`slop rule ${id} flags its sign and leaves the near miss alone`, () => {
    const rule = RULES.filter((r) => r.id === id);
    assert.equal(auditText(bad, "x", rule).length, 1, `${id} on: ${bad}`);
    assert.equal(auditText(clean, "x", rule).length, 0, `${id} on: ${clean}`);
  });
}

const FILE_SAMPLES: Record<string, [string, string]> = {
  "tracked-uppercase": [".l { text-transform: uppercase;\n  letter-spacing: 0.14em; }", ".l { text-transform: uppercase; }\n.m { letter-spacing: 0.14em; }"],
  "hover-scale": [".c:hover {\n  transform: scale(1.04);\n}", ".c:hover { background: var(--hover); }\n.c { transform: scale(1.04); }"],
  "narrow-centred-column": [".w { max-width: 520px;\n  margin: 0 auto; }", ".w { max-width: 1200px; margin: 0 auto; }"],
  "pill-everything": [".a,.b{border-radius:999px}\n.c{border-radius:999px}\n.d{border-radius:999px}\n.e{border-radius:999px}\n.f{border-radius:999px}", ".a{border-radius:999px}\n.b{border-radius:999px}"],
  "centred-everything": [".a{text-align:center}\n.b{text-align:center}\n.c{text-align:center}\n.d{text-align:center}", ".a{text-align:center}"],
  "mixed-icon-sets": ['import { A } from "lucide-react";\nimport { B } from "@heroicons/react";', 'import { A } from "lucide-react";'],
  "decorative-outline": [
    '.p::after { content: "";\n  position: absolute; inset: -24px -28px -8px; border: 1.5px solid var(--ds-border-subtle); border-bottom: 0; }',
    '.t::before { content: ""; width: 16px; height: 16px; border: 1px solid var(--ds-border-subtle); background: var(--ds-bg-app); }\n.u::after { content: ""; border-bottom: 1px solid var(--ds-border-subtle); }',
  ],
  "double-edge": [
    ".a { border: 1px solid var(--ds-border-subtle);\n  box-shadow: var(--ds-shadow-1); }\n.b { border: 1px solid var(--ds-border-subtle); box-shadow: var(--ds-shadow-1); }\n.c { border: 1px solid var(--ds-border-subtle); box-shadow: var(--ds-shadow-1); }",
    ".a { border: 1px solid var(--ds-border-subtle); box-shadow: var(--ds-shadow-1); }\n.b { border: 1px solid var(--ds-border-subtle); box-shadow: var(--ds-shadow-1); }\n.c { border: 1px solid var(--ds-border-subtle); box-shadow: none; }\n.d { box-shadow: var(--ds-shadow-1); }",
  ],
  "radius-off-ladder": [
    ".a { border-radius: var(--ds-radius-md); }\n.b { border-radius: calc(var(--ds-radius-lg) - 6px); }",
    ".a { border-radius: var(--ds-radius-md); }\n.b { border-radius: calc(var(--ds-radius-lg) - var(--ds-space-2)); }\n.c { border-radius: 50%; }\n.d { border-radius: 0; }",
  ],
};
for (const [id, [bad, clean]] of Object.entries(FILE_SAMPLES)) {
  test(`slop rule ${id} (whole file) flags its sign and leaves the near miss alone`, () => {
    const rule = RULES.filter((r) => r.id === id);
    assert.equal(auditText(bad, "x", rule).length, 1, id);
    assert.equal(auditText(clean, "x", rule).length, 0, id);
  });
}

test("radius-off-ladder: raw px beside the ladder's roles is a fudge; raw px in a page that has no ladder is left alone", () => {
  const rule = RULES.filter((r) => r.id === "radius-off-ladder");
  assert.equal(auditText(".a { border-radius: var(--ds-radius-md); }\n.b { border-radius: 74px 74px 0 0; }", "x", rule).length, 1);
  assert.equal(auditText(".a { border-radius: 8px; }\n.b { border-radius: 12px; }", "x", rule).length, 0);
});

test("the defaults sign: a page full of design defaults shows all five habits, and each fix says stop and redirect", async () => {
  const { data } = await ok("slop_audit", { path: fixture("defaults.css"), limit: 200 });
  const ids = new Set((data.findings as Data[]).filter((f) => f.sign === "defaults").map((f) => f.rule));
  assert.deepEqual([...ids].sort(), ["decorative-outline", "diagonal-wash", "double-edge", "radius-off-ladder", "sticker-ring"]);
  assert.ok(data.by_sign.defaults >= 12, `${data.by_sign.defaults} defaults findings`);
  for (const r of RULES.filter((x) => x.sign === "defaults")) assert.match(r.fix, /^Stop: this is a default/, r.id);
});

test("every rule has a sample, so none is untested", () => {
  const sampled = new Set([...Object.keys(SAMPLES), ...Object.keys(FILE_SAMPLES)]);
  assert.deepEqual(RULES.map((r) => r.id).filter((id) => !sampled.has(id)), []);
});

test("verdict thresholds: none at 0, light up to 8, heavy above", () => {
  assert.deepEqual([0, 1, 8, 9].map(verdictOf), ["none", "light", "light", "heavy"]);
});

test("slop_audit on the AI-looking page finds many signs; the designed page finds none", async () => {
  const before = await ok("slop_audit", { path: fixture("before.html"), limit: 200 });
  assert.equal(before.data.verdict, "heavy");
  assert.ok(before.data.total >= 15, `${before.data.total} findings`);
  const signs = Object.entries(before.data.by_sign as Record<string, number>).filter(([, n]) => n > 0);
  assert.ok(signs.length >= 6, `${signs.length} signs`);
  assert.equal(Object.keys(before.data.by_sign).length, SIGNS.length);
  for (const f of before.data.findings) {
    assert.ok(f.line > 0 && f.found.length <= 120 && f.fix && f.rule && f.sign && f.file.endsWith("before.html"));
  }
  const after = await ok("slop_audit", { path: fixture("after.html") });
  assert.equal(after.data.total, 0);
  assert.equal(after.data.verdict, "none");
  assert.equal(after.data.files_scanned, 1);
});

test("slop_audit: allow skips a rule, a folder skips node_modules, results paginate", async () => {
  const all = await ok("slop_audit", { path: fixture("before.html"), limit: 200 });
  const noGlass = await ok("slop_audit", { path: fixture("before.html"), allow: ["glass"], limit: 200 });
  assert.equal(noGlass.data.total, all.data.total - all.data.findings.filter((f: Data) => f.rule === "glass").length);
  assert.ok(!noGlass.data.findings.some((f: Data) => f.rule === "glass"));
  write("site/index.html", "<p>Plain page</p>\n");
  write("site/node_modules/pkg/bad.html", "<p>Unlock the magic!</p>\n");
  write("site/vendor/bad.css", "a { transition: all 1s; }\n");
  write("site/dist/bad.js", "const s = 'Supercharge';\n");
  const folder = await ok("slop_audit", { path: "site" });
  assert.equal(folder.data.files_scanned, 1);
  assert.equal(folder.data.total, 0);
  const page1 = await ok("slop_audit", { path: fixture("before.html"), limit: 5 });
  assert.equal(page1.data.count, 5);
  assert.equal(page1.data.has_more, true);
  assert.equal(page1.data.next_offset, 5);
  const text = JSON.stringify(await ok("slop_audit", { path: fixture("before.html"), limit: 200 }));
  assert.ok(text.length < 25000, `${text.length} characters`);
});

test("slop_audit refuses an unknown rule id, a missing path, a wrong file type and an empty folder", async () => {
  await refused("slop_audit", { path: fixture("before.html"), allow: ["blur"] }, /Unknown rule id\(s\): blur/, /Rule ids: .*glass/);
  await refused("slop_audit", { path: "no/such/place" }, /does not exist/, /relative to the farm root/);
  write("notes/readme.md", "# hi\n");
  await refused("slop_audit", { path: "notes/readme.md" }, /not a file type the audit reads/, /\.html/);
  mkdirSync(join(root, "empty-dir"), { recursive: true });
  await refused("slop_audit", { path: "empty-dir" }, /No \.html/, /page or source folder/);
});

// ---- lint -----------------------------------------------------------------------------------------------------

test("lint finds raw colours, [data-] selectors and non-BEM classes in CSS, with lines and fixes", async () => {
  write("work/bad.css", [".ds-card { color: var(--ds-text-primary); }", ".ds-card__title--big { color: #fff; }", ".is-active { opacity: 1; }", ".Card { margin: 0; }", ".ds-card [data-palette] { margin: 0; }", "@media (min-width: 600px) { .ds-card { gap: 8px; } }", "/* .legacy { color: red } */"].join("\n"));
  const { data } = await ok("lint", { files: ["work/bad.css"] });
  const rules = data.findings.map((f: Data) => `${f.line}:${f.rule}`);
  assert.deepEqual(rules, ["2:roles-only", "4:ds-bem", "5:no-facet-selector"]);
  assert.equal(data.total, 3);
  for (const f of data.findings) assert.ok(f.fix.length > 20 && f.file === "work/bad.css");
  assert.equal(data.findings[1].found, ".Card");
});

test("lint finds TSX class names, raw inline colours and an unlabelled IconButton", async () => {
  write("work/Bad.tsx", [
    'export const A = () => (',
    '  <div className="ds-ok flex p-4" style={{ color: "#ff0000" }}>',
    '    <IconButton icon="x" onClick={() => close()} />',
    '    <IconButton icon="y" label="Close" />',
    '    <IconButton icon="z" aria-label="Zoom" />',
    '    <span className={cx("ds-a", active && "is-active", kind === "end" && "ds-a--end", `ds-a--${kind}`, "mt-2")} />',
    '  </div>',
    ');',
  ].join("\n"));
  const { data } = await ok("lint", { files: ["work/Bad.tsx"] });
  assert.deepEqual(data.findings.map((f: Data) => `${f.line}:${f.rule}:${f.found}`), ["2:ds-classes:flex", "2:ds-classes:p-4", "2:inline-raw-colour:#ff0000", "3:icon-button-label:<IconButton", "6:ds-classes:mt-2"]);
});

test("lint passes a clean pair of files and walks a folder", async () => {
  write("clean/Ok.tsx", 'export const A = () => <div className="ds-a is-open" style={{ color: "var(--ds-text-primary)" }}><IconButton label="Close" icon="x" {...rest} /></div>;\n');
  write("clean/Ok.css", ".ds-a { color: var(--ds-text-primary); }\n.ds-a__b:hover { opacity: 0.9; }\n");
  const r = await ok("lint", { files: ["clean"] });
  assert.equal(r.data.total, 0);
  assert.deepEqual(r.data.files, ["clean/Ok.css", "clean/Ok.tsx"]);
  assert.match(r.summary, /lint clean/);
});

test("lint pure functions agree on the class rules", () => {
  assert.deepEqual(lintClassSelectors(".ds-a__b--c:hover .is-x > .ds-y {}").map((f) => f.found), []);
  assert.deepEqual(lintClassSelectors(".ds-a {} .ds_a {} .DS-a {} .ds-a___b {}").map((f) => f.found), [".ds_a", ".DS-a", ".ds-a___b"]);
  assert.equal(lintTsx('<IconButton\n  icon="x"\n  onClick={() => go()}\n/>').length, 1);
});

test("lint refuses files under tokens/ with a hint, a missing path, other file types and an empty folder", async () => {
  await refused("lint", { files: ["tokens/facets/palette/ink.css"] }, /under tokens\//, /farm_contrast/);
  await refused("lint", { files: ["tokens"] }, /under tokens\//, /ui|farm_contrast/);
  await refused("lint", { files: ["work/missing.css"] }, /does not exist/, /relative to the farm root/);
  await refused("lint", { files: ["site/index.html"] }, /not a \.css or \.tsx file/, /farm_slop_audit/);
  mkdirSync(join(root, "bare"), { recursive: true });
  await refused("lint", { files: ["bare"] }, /No \.css or \.tsx files/, /ui\/components/);
  assert.equal((await run("lint", { files: [] })).ok, false);
});

// ---- contrast -------------------------------------------------------------------------------------------------

test("contrast of a palette facet: eight pairs, worst, and ok", async () => {
  const { data, summary } = await ok("contrast", { facet: "palette/ink" });
  assert.equal(data.pairs.length, 8);
  assert.ok(data.ok === true || data.ok === false);
  assert.ok(data.worst.ratio > 1 && data.worst.ratio < 22);
  assert.equal(data.unmeasured, data.pairs.filter((p: Data) => p.ratio === null).length);
  assert.match(summary, /palette\/ink/);
  const measured = data.pairs.filter((p: Data) => p.ratio !== null);
  assert.ok(measured.length >= 4);
  for (const p of measured) assert.equal(p.ok, p.ratio >= p.min);
});

test("contrast of a recipe uses the depth and the palette; a failing must pair gives ok false and names the worst", async () => {
  const rec = await ok("contrast", { recipe: "quiet-ink" });
  assert.deepEqual(rec.data.source, ["tokens/facets/depth/glass-still.css", "tokens/facets/palette/ink.css", "tokens/base.css"]);
  write("work/poor.css", ":root { --ds-text-primary: #777777; --ds-bg-app: #888888; --ds-bg-surface: rgba(0, 0, 0, 0.5); --ds-text-secondary: #333333; }\n");
  const poor = await ok("contrast", { file: "work/poor.css" });
  assert.equal(poor.data.ok, false);
  assert.equal(poor.data.worst.text, "--ds-text-primary");
  assert.ok(poor.data.worst.ratio < 1.5);
  assert.ok(poor.data.unmeasured >= 2, "roles that are not plain hex have no ratio");
  assert.match(poor.summary, /FAILS/);
  assert.match(poor.summary, /no ratio because a role is not a plain hex colour/);
});

test("contrast refuses zero or several sources, unknown names and a missing file", async () => {
  await refused("contrast", {}, /exactly one of facet, recipe, file or project/, /"facet": "palette\/ink"/);
  await refused("contrast", { facet: "palette/ink", recipe: "quiet-ink" }, /exactly one/, /for example|For example/);
  await refused("contrast", { facet: "palette/nope" }, /No palette facet "nope"/, /Known palette facets/);
  await refused("contrast", { facet: "ink" }, /not axis\/id/, /palette\/ink/);
  await refused("contrast", { recipe: "nope" }, /No recipe "nope"/, /Known recipes/);
  await refused("contrast", { file: "work/none.css" }, /does not exist/, /CSS file/);
});

// ---- measure_image and compare --------------------------------------------------------------------------------

test("measure_image: palette and character of a tracked screenshot, small and unchanged by the speed work", async () => {
  const { data } = await ok("measure_image", { image: PNG_A });
  assert.deepEqual(data.size, [1360, 900]);
  // pinned from the run before palette.py and remix.py were made faster: the printed values must not move
  assert.equal(data.character.tone, 0.919);
  assert.equal(data.character.accent_share, 0.028);
  assert.equal(data.character.accent_hues, 1);
  assert.equal(data.character.quiet, 0.43);
  assert.deepEqual(data.palette.colors[0], { hex: "#f3ecdf", share: 0.6992, hue: 39, sat: 0.45, lum: 0.844 });
  assert.deepEqual(data.palette.fills[0], { hex: "#c4381c", share: 0.0247, hue: 10, sat: 0.75, lum: 0.146 });
  assert.ok(data.palette.colors.length <= 10 && data.palette.fills.length <= 6 && data.character.surface.length <= 6);
  assert.ok(!("rgb" in data.palette.colors[0]));
  assert.ok(JSON.stringify(data).length < 6000);
});

test("measure_image: colors and crop change the answer; bad input is refused", async () => {
  const few = (await ok("measure_image", { image: PNG_A, colors: 3 })).data;
  assert.ok(few.palette.colors.length <= 3);
  const crop = (await ok("measure_image", { image: PNG_A, crop: "0,0,200,100" })).data;
  assert.notDeepEqual(crop.palette.colors, (await ok("measure_image", { image: PNG_A })).data.palette.colors);
  await refused("measure_image", { image: "refs/001-planify-dashboard/reference.webp" }, /does not exist/, /local only/);
  assert.equal((await run("measure_image", { image: PNG_A, crop: "1,2,3" })).ok, false);
  assert.equal((await run("measure_image", { image: PNG_A, colors: 1 })).ok, false);
});

test("compare: two different pages give a verdict with the thresholds; an image against itself is a COPY", async () => {
  const { data } = await ok("compare", { a: PNG_A, b: PNG_B });
  // pinned from the run before the speed work
  assert.equal(data.verdict, "NEW");
  assert.equal(data.structure, 0.686);
  assert.equal(data.palette.accent, 0.261);
  assert.equal(data.palette.hue_gap, 51);
  assert.equal(data.palette.surface, 0.232);
  assert.deepEqual(data.thresholds, { structure: 0.6, accent: 0.12, hue_gap: 30, surface: 0.08 });
  assert.match(data.reading, /new design/);
  const same = (await ok("compare", { a: PNG_A, b: PNG_A })).data;
  assert.equal(same.verdict, "COPY");
  assert.equal(same.structure, 0);
  assert.match(same.reading, /copy/);
  await refused("compare", { a: PNG_A, b: "remix/none.png" }, /does not exist/, /image file/);
});

// ---- curve ----------------------------------------------------------------------------------------------------

test("curve: rail gives the numbers the old tool printed; at-x and at-y solve a path", async () => {
  const rail = (await ok("curve", { command: "rail" })).data;
  assert.equal(rail.need_x_units, 76.92);
  assert.equal(rail.y_units, 86.32);
  assert.equal(rail.inset_percent, 57.55);
  assert.equal(rail.inset_px, 89.77);
  assert.equal(rail.cap_px, 156);
  assert.equal(rail.css, "--ds-rail-inset: calc(var(--ds-rail-cap) * 0.58);");
  assert.deepEqual((await ok("curve", { command: "at-x", path: "M0 0 L100 100", value: 50 })).data, { x: 50, y: 50 });
  assert.deepEqual((await ok("curve", { command: "at-y", path: "M0 0 C0 50 26 62 56 74", value: 62 })).data.y, 62);
  assert.deepEqual((await ok("curve", { command: "at-x", path: "M0 0 L100 100", value: 500 })).data, { x: null, y: null });
});

test("curve refuses at-x without a path or value, and a rail the item is too wide for", async () => {
  await refused("curve", { command: "at-x", value: 3 }, /needs path and value/, /"path"/);
  await refused("curve", { command: "at-y", path: "M0 0 L1 1" }, /needs path and value/, /"value"/);
  await refused("curve", { command: "rail", item: 140 }, /never reaches/, /narrower item/);
  assert.equal((await run("curve", { command: "spin" })).ok, false);
});

// ---- all of them ----------------------------------------------------------------------------------------------

test("read and check operations write nothing inside the farm", async () => {
  const snapshot = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = join(dir, e.name);
      return e.isDirectory() ? snapshot(p) : [`${p}:${statSync(p).size}:${statSync(p).mtimeMs}`];
    });
  const before = snapshot(root);
  for (const op of [search, componentCode, ...checkOps, ...tokenOps.filter((o) => o.kind !== "write")]) {
    const r = await call(op, op.example, { root });
    assert.ok(r.ok, `${op.name}: ${JSON.stringify(r)}`);
    assert.deepEqual(r.ok && r.changed, [], op.name);
  }
  assert.deepEqual(snapshot(root), before);
});

test("every operation of this file is described well enough to choose from, with a valid example", () => {
  for (const op of [search, componentCode, ...checkOps, ...tokenOps]) {
    assert.ok(op.description.length >= 80, op.name);
    assert.ok(op.input.safeParse(op.example).success, `${op.name}: its example is valid input`);
    assert.ok(op.jobs.length > 0);
  }
  assert.deepEqual([...checkOps, ...tokenOps, search, componentCode].map((o) => o.name).sort(), ["compare", "component_code", "contrast", "curve", "lint", "measure_image", "search", "slop_audit", "tokens"]);
});

test("get and list name the reference of a remix run, whichever way the contract wrote it", async () => {
  const one = await call(get, { kind: "remix", id: "001-farm-home" }, { root: repo });
  assert.equal(one.ok && (one.data as { reference: string }).reference, "001-planify-dashboard");
  const all = await call(list, { kind: "remix" }, { root: repo });
  assert.equal(all.ok && (all.data as { items: { reference: string }[] }).items[0].reference, "001-planify-dashboard");
});

test("get returns a notes file whole, and says so when it has to stop", async () => {
  const lang = await call(get, { kind: "language", id: "map-lens" }, { root: repo }); // a kit made by hand: its LANGUAGE.md is committed
  assert.ok(lang.ok);
  const d = lang.data as { language: string; language_cut: number };
  assert.equal(d.language, readFileSync(join(repo, "kits/map-lens/LANGUAGE.md"), "utf8"));
  assert.equal(d.language_cut, 0);
  const s = makeSandbox("longnotes");
  try {
    const path = join(s.root, "refs/004-quiet-glass/notes.md");
    writeFileSync(path, readFileSync(path, "utf8") + "\n" + "A line of measured values that goes on.\n".repeat(1200));
    const ref = await call(get, { kind: "reference", id: "004-quiet-glass" }, { root: s.root });
    assert.ok(ref.ok);
    const r = ref.data as { notes: string; notes_cut: number };
    assert.ok(r.notes.length <= 40000 && r.notes.endsWith("\n"), "stops at the end of a line");
    assert.equal(r.notes.length + r.notes_cut, readFileSync(path, "utf8").length);
    assert.match(ref.summary, /stops \d+ characters before its end; the rest is in refs\/004-quiet-glass\/notes\.md/);
  } finally {
    s.dispose();
  }
});

test("lint: a class a prop completes passes; a bare prefix and a utility class do not", () => {
  const found = (code: string) => lintTsx(code).map((x) => x.found);
  assert.deepEqual(found('<i className={cx("ds-spark", "ds-spark--" + variant, "ds-spark__dot--" + tone)} />'), []);
  assert.deepEqual(found('<i className={cx("ds-spark", "ds-spark--")} />'), ["ds-spark--"]);
  assert.deepEqual(found('<i className={cx("flex", "ds-spark--" + variant)} />'), ["flex"]);
});

test("search: every hit says how much of the query it holds, and the summary says when the best is weak", async () => {
  const r = await call(search, { query: "button zzznoword", kinds: ["component"] }, { root: repo });
  assert.ok(r.ok);
  const hits = (r.data as { hits: { id: string; match: number }[] }).hits;
  assert.equal(hits.find((h) => h.id === "Button")?.match, 0.5);
  assert.ok(hits.every((h) => h.match > 0 && h.match <= 1));
  assert.match(r.summary, /holding 50% of the words\.$/);
  const weak = await call(search, { query: "button zzza zzzb zzzc", kinds: ["component"] }, { root: repo });
  assert.ok(weak.ok);
  assert.match(weak.summary, /holding 25% of the words \(weak: probably nothing fits\)/);
});
