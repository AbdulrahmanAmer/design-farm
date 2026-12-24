/** farm_language_build against a throwaway copy of the farm, with one example file made inside the sandbox. */
import { strict as assert } from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { call } from "../ops.ts";
import { languageBuild } from "../ops/language.ts";
import { status } from "../ops/read.ts";
import { sync } from "../ops/write.ts";
import { BUILT, loadRegistry } from "../lib/registry.ts";
import { makeSandbox } from "./sandbox.ts";

const sandbox = makeSandbox("language");
const root = sandbox.root;
const read = (path: string) => readFileSync(join(root, path), "utf8");
const count = (text: string, part: string) => text.split(part).length - 1;
after(() => sandbox.dispose());

before(() => {
  // Card goes without an example here, so the "No example yet" list has an entry.
  rmSync(join(root, "ui/components/primitives/Card.example.tsx"), { force: true });
  // The one example the language test needs: a Badge, written the way farm_component_new writes them.
  writeFileSync(join(root, "ui/components/primitives/Badge.example.tsx"), `import { Badge } from "./Badge";

export const examples = {
  "Tones": () => (<><Badge tone="accent">New</Badge><Badge tone="success">Done</Badge></>),
};
`);
});

test("a fresh copy of the farm has no built language files: status says so, sync builds them, the rules were there all along", async () => {
  const built = loadRegistry(root).kits.filter((k) => k.generated).map((k) => k.id);
  assert.ok(["ledger", "dispatch", "manual"].every((id) => built.includes(id)), "the three languages the checks below read are built ones");
  const before = await call(status, {}, { root });
  assert.ok(before.ok);
  assert.ok(before.summary.endsWith(`registry and files agree; ${built.length} language(s) not built here (${built.join(", ")}): farm_sync builds them.`), before.summary);
  assert.ok(read("kits/manual/RULES.md").startsWith("# Rules of Manual"), "RULES.md is committed");
  assert.equal(read("kits/manual/.gitignore").split("\n").filter((l) => l && !l.startsWith("#")).join(), BUILT.join());
  const would = await call(sync, { check: true }, { root });
  assert.ok(would.ok && would.changed.length === 0);
  assert.deepEqual((would.data as { languages: string[] }).languages, built);
  const done = await call(sync, {}, { root });
  assert.ok(done.ok, JSON.stringify(done));
  for (const id of built) for (const f of BUILT) assert.ok(done.changed.includes(`kits/${id}/${f}`), `${id}/${f} built`);
  assert.ok(read("kits/manual/LANGUAGE.md").includes(read("kits/manual/RULES.md").replace(/^# .*\n+/, "").trim()), "LANGUAGE.md carries the rules of RULES.md");
  assert.ok(read("kits/ledger/tokens.css").includes('[data-theme="dark"]'), "the dark partner comes from the registry entry");
  const after = await call(status, {}, { root });
  assert.match(after.ok ? after.summary : after.error, /registry and files agree\.$/);
  const second = await call(sync, {}, { root });
  assert.deepEqual(second.ok && second.changed, [], "a second sync has nothing to build");
});

test("a language comes out as four built files, linked and not inlined, with its rules file, and is registered", async () => {
  const r = await call(languageBuild, { id: "test-language", recipe: "quiet-ink", dark: "quiet-ember", title: "Test language", components: ["Badge", "Card"] }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(r.changed, ["kits/test-language/tokens.css", "kits/test-language/components.css", "kits/test-language/LANGUAGE.md", "kits/test-language/specimen.html", "kits/test-language/.gitignore", "kits/test-language/RULES.md", "registry.json"]);
  assert.match(read("kits/test-language/RULES.md"), /^# Rules of Test language\n\n<!--/);

  const tokens = read("kits/test-language/tokens.css");
  assert.match(tokens, /^:root \{\n  --ds-/);
  assert.equal(count(tokens, ':root[data-theme="dark"] {'), 1);
  assert.equal(count(tokens, "@media (prefers-color-scheme: dark)"), 1);
  assert.match(tokens, /:root:not\(\[data-theme="light"\]\) \{/);

  const css = read("kits/test-language/components.css");
  assert.equal(count(css, "/* ui/styles/base.css */"), 1);
  assert.equal(count(css, "/* ui/components/primitives/Badge.css */"), 1);
  assert.equal(count(css, "/* ui/components/primitives/Card.css */"), 1);
  assert.ok(!/@import/.test(css), "the relative @import of base.css is gone");

  const html = read("kits/test-language/specimen.html");
  assert.match(html, /<link rel="stylesheet" href="tokens\.css">/);
  assert.match(html, /<link rel="stylesheet" href="components\.css">/);
  assert.ok(!html.includes("--ds-bg-canvas:"), "tokens are linked, never inlined");
  assert.ok(!html.includes(".ds-badge {"), "components are linked, never inlined");
  assert.match(html, /get\('theme'\)\;?if\(t\)document\.documentElement\.setAttribute\('data-theme',t\)/, "a ?theme=dark switch");
  assert.match(html, /class="ds-badge ds-badge--accent/, "the Badge example is rendered as static markup");
  assert.match(html, /No example yet<\/h2><p class="sp-note">Card/, "Card has no example file and is listed by name");

  const md = read("kits/test-language/LANGUAGE.md");
  assert.match(md, /^# Test language/);
  assert.match(md, /\| palette \| ink \| [^|]+\|/);
  assert.match(md, /^## Rules\n\n<!--/m);
  assert.match(md, /^- Badge \(primitive\)$/m);

  const kit = loadRegistry(root).kits.find((k) => k.id === "test-language")!;
  assert.equal(kit.dir, "kits/test-language");
  assert.equal(kit.recipe, "quiet-ink");
  assert.ok(Array.isArray(kit.refs) && kit.refs.length > 0, "refs are the references of the facets");
  assert.ok(typeof kit.note === "string");
  assert.deepEqual([kit.generated, kit.dark, kit.title, kit.components], [true, "quiet-ember", "Test language", ["Badge", "Card"]], "the entry holds what the language is built from");
});

test("the same call again is a no-op", async () => {
  const input = { id: "test-language", recipe: "quiet-ink", dark: "quiet-ember", title: "Test language", components: ["Badge", "Card"] };
  const r = await call(languageBuild, input, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(r.changed, []);
  assert.match(r.summary, /nothing changed/);
});

test("an id is never overwritten: a different recipe on a taken id is refused with the hint", async () => {
  const before = read("kits/test-language/tokens.css");
  const r = await call(languageBuild, { id: "test-language", recipe: "quiet-celadon", components: ["Badge", "Card"] }, { root });
  assert.equal(r.ok, false);
  assert.match((r as { error: string }).error, /already exists/);
  assert.match((r as { hint: string }).hint, /new id/);
  assert.equal(read("kits/test-language/tokens.css"), before);
  const taken = await call(languageBuild, { id: "map-lens", recipe: "quiet-ink" }, { root });
  assert.equal(taken.ok, false, "a kit that was in the farm before is just as protected");
});

test("unknown recipe, dark recipe, component and a bad id are refused with what exists", async () => {
  const bad = async (input: object) => (await call(languageBuild, input, { root })) as { ok: boolean; error: string; hint: string };
  assert.match((await bad({ id: "x-one", recipe: "no-such" })).hint, /Known recipes/);
  assert.match((await bad({ id: "x-two", recipe: "quiet-ink", dark: "no-such" })).error, /dark recipe/);
  assert.match((await bad({ id: "x-three", recipe: "quiet-ink", components: ["NoSuch"] })).hint, /Registered components/);
  assert.equal((await bad({ id: "Bad Id", recipe: "quiet-ink" })).ok, false);
  assert.equal(loadRegistry(root).kits.some((k) => k.id.startsWith("x-")), false, "a refusal writes nothing");
});

test("the same call builds again what is stale: rules written in RULES.md, a facet that changed; nothing else is touched", async () => {
  const input = { id: "test-language", recipe: "quiet-ink", dark: "quiet-ember", title: "Test language", components: ["Badge", "Card"] };
  writeFileSync(join(root, "kits/test-language/RULES.md"), "# Rules of Test language\n\nOne accent on a screen, never two.\n");
  const rules = await call(languageBuild, input, { root });
  assert.ok(rules.ok, JSON.stringify(rules));
  assert.deepEqual(rules.changed, ["kits/test-language/LANGUAGE.md"]);
  assert.ok(read("kits/test-language/LANGUAGE.md").endsWith("## Rules\n\nOne accent on a screen, never two.\n"));

  const facet = "tokens/facets/palette/ink.css";
  const value = /--ds-bg-accent:\s*([^;]+);/.exec(read(facet))![1];
  writeFileSync(join(root, facet), read(facet).replace(`--ds-bg-accent: ${value};`, "--ds-bg-accent: #123456;"));
  const r = await call(languageBuild, input, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.match(r.summary, /^Rebuilt language test-language from recipe quiet-ink and dark quiet-ember/);
  assert.ok(r.changed.includes("kits/test-language/tokens.css") && !r.changed.includes("registry.json") && !r.changed.includes("kits/test-language/RULES.md"));
  assert.ok(read("kits/test-language/tokens.css").includes("#123456"));
  assert.ok(read("kits/test-language/LANGUAGE.md").endsWith("## Rules\n\nOne accent on a screen, never two.\n"), "the rules are still there");

  rmSync(join(root, "kits/test-language/specimen.html"));
  const viaSync = await call(sync, {}, { root });
  assert.ok(viaSync.ok && viaSync.changed.includes("kits/test-language/specimen.html"), "sync writes a built file that went missing");
});

test("refresh changes what a language is built from and keeps the rest; another recipe and a kit made by hand are refused", async () => {
  const renamed = await call(languageBuild, { id: "test-language", recipe: "quiet-ink", title: "Renamed" }, { root });
  assert.equal(renamed.ok, false, "another title without refresh is refused");
  assert.match((renamed as { hint: string }).hint, /refresh true/);
  const r = await call(languageBuild, { id: "test-language", recipe: "quiet-ink", title: "Renamed", refresh: true }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(r.changed.includes("registry.json") && r.changed.includes("kits/test-language/LANGUAGE.md"));
  const kit = loadRegistry(root).kits.filter((k) => k.id === "test-language");
  assert.equal(kit.length, 1);
  assert.deepEqual([kit[0].title, kit[0].dark, kit[0].components], ["Renamed", "quiet-ember", ["Badge", "Card"]], "what was left out stays as it was");
  assert.ok(read("kits/test-language/tokens.css").includes('[data-theme="dark"]'), "the dark partner is still there");
  assert.match(read("kits/test-language/LANGUAGE.md"), /^# Renamed/);
  assert.ok(read("kits/test-language/LANGUAGE.md").endsWith("One accent on a screen, never two.\n"));

  const other = await call(languageBuild, { id: "test-language", recipe: "quiet-celadon", refresh: true }, { root });
  assert.equal(other.ok, false, "refresh is for the same recipe only");
  const hand = loadRegistry(root).kits.find((k) => k.id === "map-lens")!;
  const before = read("kits/map-lens/tokens.css");
  const made = await call(languageBuild, { id: "map-lens", recipe: hand.recipe, refresh: true }, { root });
  assert.equal(made.ok, false);
  assert.match((made as { error: string }).error, /made by hand/);
  assert.equal(read("kits/map-lens/tokens.css"), before);
});
