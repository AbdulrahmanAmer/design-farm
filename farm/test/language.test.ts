/** farm_language_build against a throwaway copy of the farm, with one example file made inside the sandbox. */
import { strict as assert } from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { call } from "../ops.ts";
import { languageBuild } from "../ops/language.ts";
import { loadRegistry } from "../lib/registry.ts";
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

test("a language comes out as four files, linked and not inlined, and is registered", async () => {
  const r = await call(languageBuild, { id: "test-language", recipe: "quiet-ink", dark: "quiet-ember", title: "Test language", components: ["Badge", "Card"] }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(r.changed, ["kits/test-language/tokens.css", "kits/test-language/components.css", "kits/test-language/specimen.html", "kits/test-language/LANGUAGE.md", "registry.json"]);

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

test("refresh true rebuilds the same language after a facet changed, keeps the Rules and the dark partner", async () => {
  const md = "kits/test-language/LANGUAGE.md";
  writeFileSync(join(root, md), read(md).replace(/\n## Rules\n[\s\S]*$/, "\n## Rules\n\nOne accent on a screen, never two.\n"));
  const facet = "tokens/facets/palette/ink.css";
  const value = /--ds-bg-accent:\s*([^;]+);/.exec(read(facet))![1];
  writeFileSync(join(root, facet), read(facet).replace(`--ds-bg-accent: ${value};`, "--ds-bg-accent: #123456;"));
  const again = await call(languageBuild, { id: "test-language", recipe: "quiet-ink", dark: "quiet-ember", title: "Test language", components: ["Badge", "Card"] }, { root });
  assert.equal(again.ok, false, "without refresh a changed language is still refused");
  const r = await call(languageBuild, { id: "test-language", recipe: "quiet-ink", components: ["Badge", "Card"], refresh: true }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.match(r.summary, /^Rebuilt language test-language from recipe quiet-ink and dark quiet-ember/);
  assert.ok(r.changed.includes("kits/test-language/tokens.css") && !r.changed.includes("registry.json"));
  assert.ok(read("kits/test-language/tokens.css").includes("#123456"));
  assert.ok(read("kits/test-language/tokens.css").includes('[data-theme="dark"]'), "the dark partner is still there");
  assert.ok(read(md).endsWith("## Rules\n\nOne accent on a screen, never two.\n"));
  assert.equal(loadRegistry(root).kits.filter((k) => k.id === "test-language").length, 1);
  const other = await call(languageBuild, { id: "test-language", recipe: "quiet-celadon", refresh: true }, { root });
  assert.equal(other.ok, false, "refresh is for the same recipe only");
  const hand = loadRegistry(root).kits.find((k) => k.id === "map-lens")!;
  const made = await call(languageBuild, { id: "map-lens", recipe: hand.recipe, refresh: true }, { root });
  assert.equal(made.ok, false);
  assert.match((made as { error: string }).error, /made by hand/);
});
