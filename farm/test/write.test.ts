/**
 * The write operations, through call() against throwaway copies of the farm: the happy path, each refusal with
 * its hint, and the no-op on a repeat. The farm itself is never written.
 */
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { call, type Op, type Result } from "../ops.ts";
import { contrastOf, lintCss } from "../lib/lint.ts";
import { AXES } from "../lib/registry.ts";
import { syncFiles } from "../lib/sync.ts";
import { drift, get } from "../ops/read.ts";
import { compareSheet } from "../ops/check.ts";
import { componentDone, componentNew, componentVariant } from "../ops/component.ts";
import { registryMerge } from "../ops/merge.ts";
import { remixBank, remixCheck, remixStart } from "../ops/remix.ts";
import { facetAdd, recipeAdd, refAdd, sync } from "../ops/write.ts";
import { makeSandbox, repo } from "./sandbox.ts";

type Sandbox = ReturnType<typeof makeSandbox>;
const run = (op: Op, input: unknown, s: Sandbox) => call(op, input, { root: s.root });
const read = (s: Sandbox, p: string) => readFileSync(join(s.root, p), "utf8");
const write = (s: Sandbox, p: string, text: string) => {
  mkdirSync(dirname(join(s.root, p)), { recursive: true });
  writeFileSync(join(s.root, p), text);
};
const registry = (s: Sandbox) => JSON.parse(read(s, "registry.json"));
function good(r: Result): Extract<Result, { ok: true }> {
  assert.equal(r.ok, true, JSON.stringify(r));
  return r as Extract<Result, { ok: true }>;
}
function refused(r: Result, error: RegExp, hint: RegExp): void {
  assert.equal(r.ok, false, "expected a refusal");
  assert.match((r as { error: string }).error, error);
  assert.match((r as { hint: string }).hint, hint);
}
/**
 * Takes back, in a sandbox, everything the farm has banked from one remix run (facets, recipes, roles, the
 * languages built on them), so the banking tests start from before it whatever the farm holds today.
 */
function unbank(s: Sandbox, runId: string): void {
  const reg = registry(s);
  for (const axis of AXES) {
    for (const f of reg.facets[axis].filter((x: { remix?: string }) => x.remix === runId)) rmSync(join(s.root, `tokens/facets/${axis}/${f.id}.css`), { force: true });
    reg.facets[axis] = reg.facets[axis].filter((x: { remix?: string }) => x.remix !== runId);
  }
  for (const [name, note] of Object.entries((reg.recipeNotes ?? {}) as Record<string, { remix?: string }>)) {
    if (note.remix !== runId) continue;
    delete reg.recipes[name];
    delete reg.recipeNotes[name];
    delete reg.recipeRefs[name];
  }
  for (const kit of reg.kits.filter((k: { recipe: string }) => !reg.recipes[k.recipe])) rmSync(join(s.root, kit.dir), { recursive: true, force: true });
  reg.kits = reg.kits.filter((k: { recipe: string }) => reg.recipes[k.recipe]);
  reg.roles = reg.roles.filter((r: { remix?: string }) => r.remix !== runId);
  write(s, "registry.json", JSON.stringify(reg, null, 2) + "\n");
  write(s, "tokens/base.css", read(s, "tokens/base.css").replace(new RegExp(`\\n\\s*/\\* ---- Roles banked from remix ${runId} [^\\n]*\\n(\\s*--ds-[^\\n]*\\n)*`), "\n"));
  syncFiles(s.root);
}

const PAGES = ["studio/index.html", "studio/stage.html"];
const STAND_IN = "remix/001-farm-home/directions/ledger/shot-390.png";

describe("sync", () => {
  const s = makeSandbox("sync");
  test("with no fonts field, tokens/index.css is byte-identical and the font markers are empty; a repeat is a no-op", async () => {
    const index = read(s, "tokens/index.css");
    const reg = registry(s);
    for (const f of reg.facets.type) delete f.fonts;
    write(s, "registry.json", JSON.stringify(reg, null, 2) + "\n");
    good(await run(sync, {}, s));
    assert.equal(read(s, "tokens/index.css"), index);
    for (const page of PAGES) assert.match(read(s, page), /<!-- farm:fonts[^>]*-->\s*<!-- \/farm:fonts -->/, page + ": nothing between the markers");
    assert.deepEqual(good(await run(sync, {}, s)).changed, []);
  });
  test("check reports what would change and writes nothing; sync then restores the exact bytes", async () => {
    const index = read(s, "tokens/index.css");
    write(s, "tokens/index.css", index.replace('@import "./facets/depth/glass.css";\n', ""));
    const c = good(await run(sync, { check: true }, s));
    assert.deepEqual((c.data as { regenerated: string[] }).regenerated, ["tokens/index.css"]);
    assert.deepEqual(c.changed, []);
    assert.ok(!read(s, "tokens/index.css").includes("depth/glass.css"), "check wrote nothing");
    const w = good(await run(sync, {}, s));
    const d = w.data as { drift_before: string[]; drift_after: string[] };
    assert.ok(d.drift_before.some((f) => f.includes("depth/glass.css")));
    assert.deepEqual(d.drift_after, []);
    assert.equal(read(s, "tokens/index.css"), index);
  });
  test("the fonts link is built from the fonts field of the type facets, in both pages, once, idempotently", async () => {
    const reg = registry(s);
    for (const f of reg.facets.type) delete f.fonts;
    reg.facets.type[0].fonts = "family=Manrope:wght@400;500";
    reg.facets.type[1].fonts = "family=Manrope:wght@400;500&family=Urbanist:wght@600";
    write(s, "registry.json", JSON.stringify(reg, null, 2) + "\n");
    const r = good(await run(sync, {}, s));
    assert.deepEqual(r.changed, PAGES);
    for (const page of PAGES) {
      const html = read(s, page);
      assert.match(html, /<!-- farm:fonts[^>]*-->\n\s*<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com" \/>\n\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin \/>\n\s*<link rel="stylesheet" href="[^"]*css2\?family=Manrope:wght@400;500&family=Urbanist:wght@600&display=swap" \/>\n\s*<!-- \/farm:fonts -->/);
      assert.equal((html.match(/fonts\.googleapis\.com\/css2/g) ?? []).length, 1, page);
    }
    assert.deepEqual(good(await run(sync, {}, s)).changed, []);
  });
  after(() => s.dispose());
});

describe("recipe_add, facet_add, ref_add", () => {
  const s = makeSandbox("grow");
  const mix = { palette: "ink", depth: "flat", shape: "crisp", type: "urbanist", density: "comfortable" };

  test("recipe_add writes the recipe, its ref and its notes; a repeat is a no-op", async () => {
    const input = { name: "new-mix", ...mix, ref: "001-planify-dashboard", remix: "001-farm-home", note: "n", status: "candidate" };
    const r = good(await run(recipeAdd, input, s));
    assert.deepEqual(r.changed, ["registry.json"]);
    const reg = registry(s);
    assert.deepEqual(reg.recipes["new-mix"], mix);
    assert.equal(reg.recipeRefs["new-mix"], "001-planify-dashboard");
    assert.deepEqual(reg.recipeNotes["new-mix"], { remix: "001-farm-home", note: "n", status: "candidate" });
    const keys = Object.keys(reg);
    assert.equal(keys.indexOf("recipeNotes"), keys.indexOf("recipeRefs") + 1);
    assert.deepEqual(good(await run(recipeAdd, input, s)).changed, []);
  });
  test("recipe_add refuses an unknown facet (hint lists the valid ids), a taken name and an unknown ref", async () => {
    refused(await run(recipeAdd, { name: "bad", ...mix, palette: "nope" }, s), /palette "nope" is not a facet/, /Valid palette ids: .*violet/);
    refused(await run(recipeAdd, { name: "new-mix", ...mix, shape: "soft" }, s), /already exists with other facets/, /new name/);
    refused(await run(recipeAdd, { name: "bad2", ...mix, ref: "999-none" }, s), /No reference "999-none"/, /farm_ref_add/);
    assert.ok(!registry(s).recipes.bad);
  });

  const violet = () => read(s, "tokens/facets/palette/ink.css");
  const asNew = (css: string, axis: string, from: string, to: string) => css.replaceAll(`[data-${axis}="${from}"]`, `[data-${axis}="${to}"]`);
  test("facet_add copies a palette, registers it, regenerates the index and reports the contrast pairs", async () => {
    write(s, "scratch/p.css", asNew(violet(), "palette", "ink", "test-violet"));
    const r = good(await run(facetAdd, { axis: "palette", id: "test-violet", file: "scratch/p.css", ref: "001-planify-dashboard", note: "copy" }, s));
    const data = r.data as { contrast: { must: boolean; ok: boolean }[]; new_roles: string[] };
    assert.ok(data.contrast.some((p) => p.must && p.ok), "the contrast pairs are in the answer");
    assert.deepEqual(data.new_roles, []);
    assert.deepEqual(r.changed.slice(0, 3), ["tokens/facets/palette/test-violet.css", "registry.json", "tokens/index.css"]);
    assert.ok(read(s, "tokens/index.css").includes('@import "./facets/palette/test-violet.css";'));
    assert.deepEqual(registry(s).facets.palette.at(-1), { id: "test-violet", ref: "001-planify-dashboard", note: "copy" });
    assert.deepEqual(drift(s.root), []);
    assert.deepEqual(good(await run(facetAdd, { axis: "palette", id: "test-violet", file: "scratch/p.css" }, s)).changed, [], "a repeat is a no-op");
  });
  test("facet_add refuses: an id with other content, a missing block, missing roles, failing contrast", async () => {
    write(s, "scratch/p2.css", asNew(violet(), "palette", "ink", "test-violet").replace(/--ds-bg-accent: [^;]+;/, "--ds-bg-accent: #123456;"));
    refused(await run(facetAdd, { axis: "palette", id: "test-violet", file: "scratch/p2.css" }, s), /already exists with other content/, /never overwritten/);
    refused(await run(facetAdd, { axis: "palette", id: "other", file: "scratch/p2.css" }, s), /has no block \[data-palette="other"\]/, /holds: palette\/test-violet/);
    write(s, "scratch/p3.css", asNew(violet(), "palette", "ink", "short").replace(/\s*--ds-bg-hover: [^;]+;/, ""));
    refused(await run(facetAdd, { axis: "palette", id: "short", file: "scratch/p3.css" }, s), /does not set 1 role\(s\) that violet sets: --ds-bg-hover/, /same roles as violet/);
    write(s, "scratch/d.css", asNew(read(s, "tokens/facets/depth/lifted.css"), "depth", "lifted", "short-lift").replace(/\s*--ds-shadow-frame: [^;]+;/, ""));
    refused(await run(facetAdd, { axis: "depth", id: "short-lift", file: "scratch/d.css" }, s), /does not set 1 role\(s\) that lifted sets: --ds-shadow-frame/, /same roles as lifted/);
    const flat = asNew(violet(), "palette", "ink", "grey").replace(/(--ds-text-primary: )[^;]+;/, "$1#ffffff;").replace(/(--ds-bg-app: )[^;]+;/, "$1#ffffff;").replace(/(--ds-bg-surface: )[^;]+;/, "$1#ffffff;");
    write(s, "scratch/g.css", flat);
    const before = read(s, "registry.json");
    refused(await run(facetAdd, { axis: "palette", id: "grey", file: "scratch/g.css" }, s), /fails \d+ contrast pair\(s\) that must hold: --ds-text-primary on --ds-bg-app is 1/, /Nothing was written/);
    assert.ok(!existsSync(join(s.root, "tokens/facets/palette/grey.css")), "the copy is rolled back");
    assert.equal(read(s, "registry.json"), before);
  });
  test("facet_add reports the roles no other file sets", async () => {
    write(s, "scratch/s.css", '/* mine */\n[data-shape="blocky"] {\n  --ds-radius-md: 0;\n  --ds-corner-cut: 6px;\n}\n');
    const r = good(await run(facetAdd, { axis: "shape", id: "blocky", file: "scratch/s.css", derived: true }, s));
    assert.deepEqual((r.data as { new_roles: string[] }).new_roles, ["--ds-corner-cut"]);
    assert.equal(read(s, "tokens/facets/shape/blocky.css"), read(s, "scratch/s.css"), "a one-block file is copied as written");
  });

  test("ref_add numbers, copies, writes notes and registers; refuses other types; repeat is a no-op", async () => {
    const input = { image: STAND_IN, slug: "new-shot", title: "A shot", origin: "the farm" };
    const next = String(Math.max(...registry(s).refs.map((x: { id: string }) => Number(x.id.slice(0, 3)))) + 1).padStart(3, "0");
    const r = good(await run(refAdd, input, s));
    const id = (r.data as { id: string }).id;
    assert.equal(id, `${next}-new-shot`, "the next free number, whatever the farm holds");
    assert.match(r.summary, /gitignored/);
    assert.ok(existsSync(join(s.root, "refs", id, "reference.png")));
    const notes = read(s, `refs/${id}/notes.md`);
    for (const h of [`# ${next} · A shot`, "Origin: the farm", "## Measured", "## Reused", "## Added", "## Deviations"]) assert.ok(notes.includes(h), h);
    assert.deepEqual(registry(s).refs.at(-1), { id, title: "A shot", file: `refs/${id}/reference.png`, origin: "the farm", harvested: registry(s).refs.at(-1).harvested });
    assert.match(registry(s).refs.at(-1).harvested, /^\d{4}-\d\d-\d\d$/);
    assert.deepEqual(good(await run(refAdd, input, s)).changed, []);
    write(s, "scratch/x.bmp", "BM");
    refused(await run(refAdd, { ...input, image: "scratch/x.bmp", slug: "bmp" }, s), /not an image the farm takes/, /png, \.jpg/);
    refused(await run(refAdd, { ...input, image: "remix/001-farm-home/directions/ledger/shot-1360.png" }, s), /slug "new-shot" exists/, /new slug/);
    assert.equal((good(await run(refAdd, { ...input, slug: "second" }, s)).data as { id: string }).id, `${String(Number(next) + 1).padStart(3, "0")}-second`);
  });
  after(() => s.dispose());
});

describe("component_new", () => {
  const s = makeSandbox("component");
  const input = { name: "LedgerSlip", layer: "widget", purpose: "Marks the current entry.", ref: "001-planify-dashboard", from: ["001-planify-dashboard"] } as const;
  test("scaffolds a lint-clean component, exports it, registers a draft; a repeat is a no-op", async () => {
    const r = good(await run(componentNew, input, s));
    const base = "ui/components/widgets/LedgerSlip";
    assert.deepEqual(r.changed, [`${base}.tsx`, `${base}.css`, `${base}.example.tsx`, "ui/index.ts", "registry.json"]);
    assert.deepEqual(lintCss(s.root, [`${base}.css`]), []);
    assert.match(read(s, `${base}.css`), /class names are ds- plus BEM/);
    assert.match(read(s, `${base}.css`), /^\.ds-ledger-slip \{/m);
    assert.match(read(s, `${base}.tsx`), /import \{ cx \} from "\.\.\/\.\.\/lib\/cx";/);
    assert.match(read(s, `${base}.example.tsx`), /export const examples: Record<string, \(\) => JSX\.Element> = \{\n  "Default": \(\) => <LedgerSlip>LedgerSlip<\/LedgerSlip>,/);
    assert.ok(read(s, "ui/index.ts").includes('export * from "./components/widgets/LedgerSlip";'));
    assert.deepEqual(registry(s).components.at(-1), { name: "LedgerSlip", file: `${base}.tsx`, layer: "widget", note: "Marks the current entry.", ref: "001-planify-dashboard", from: ["001-planify-dashboard"], status: "draft" });
    assert.deepEqual(good(await run(componentNew, input, s)).changed, []);
  });
  test("variant before new: a shared word is refused with the candidates; force and variant_of allow it", async () => {
    refused(await run(componentNew, { name: "StatTile", layer: "widget", purpose: "x" }, s), /shares a word.*StatCard \(stat\)/, /variant prop to one of them.*force/);
    refused(await run(componentNew, { name: "Button", layer: "primitive", purpose: "x" }, s), /named Button is registered/, /force does not allow a duplicate name/);
    refused(await run(componentNew, { name: "Zed", layer: "widget", purpose: "x", variant_of: "Nope" }, s), /not a registered component/, /Registered: /);
    assert.ok(!registry(s).components.some((c: { name: string }) => c.name === "StatTile"));
    const r = good(await run(componentNew, { name: "StatRibbon", layer: "navigation", purpose: "x", variant_of: "StatCard" }, s));
    assert.match((r.data as { files: string[] }).files[0], /ui\/components\/navigation\/StatRibbon\.tsx/);
    assert.deepEqual(registry(s).components.at(-1).from, ["StatCard"]);
    good(await run(componentNew, { name: "StatTile", layer: "widget", purpose: "x", force: true }, s));
  });
  test("the scaffold type-checks at the sandbox root", () => {
    const link = join(s.root, "node_modules");
    symlinkSync(join(repo, "node_modules"), link, "junction");
    try {
      const r = spawnSync(process.execPath, [join(link, "typescript", "bin", "tsc"), "--noEmit", "-p", s.root], { cwd: s.root, encoding: "utf8", timeout: 300000 });
      assert.equal(r.status, 0, r.stdout + r.stderr);
    } finally {
      unlinkSync(link);
    }
  });
  after(() => s.dispose());
});

describe("remix_start, remix_check, remix_bank", () => {
  const s = makeSandbox("remix");
  unbank(s, "001-farm-home");
  test("the sandbox starts from before the run was banked, and is whole", () => {
    assert.ok(!existsSync(join(s.root, "tokens/facets/palette/ledger-paper.css")));
    assert.ok(!read(s, "tokens/base.css").includes("--ds-shadow-now"));
    assert.deepEqual(drift(s.root), []);
  });
  const savedRefs = process.env.DESIGN_FARM_REFS;
  delete process.env.DESIGN_FARM_REFS;
  const defaults = {
    "--ds-shadow-now": "var(--ds-shadow-2)", "--ds-rule-strong": "var(--ds-border-default)", "--ds-text-hero": "var(--ds-text-2xl)",
    "--ds-leading-hero": "var(--ds-leading-tight)", "--ds-tracking-hero": "normal",
  };

  test("remix_start opens a run with the reference numbers; a repeat is a no-op", async () => {
    const r = good(await run(remixStart, { ref: "001-planify-dashboard", slug: "again", image: STAND_IN }, s));
    const d = r.data as { run: string; contract: string; reference: { metrics: { accent_share: number } } };
    assert.equal(d.run, "001-again");
    assert.deepEqual(r.changed, ["remix/001-again/contract.json"]);
    assert.equal(typeof d.reference.metrics.accent_share, "number");
    assert.ok(existsSync(join(s.root, d.contract)));
    assert.deepEqual(good(await run(remixStart, { ref: "001-planify-dashboard", slug: "again" }, s)).changed, []);
    refused(await run(remixStart, { ref: "001-nope", slug: "again" }, s), /exists for another reference/, /another slug/);
  });
  test("remix_start refuses a reference nothing was harvested from, and names the harvest", async () => {
    const added = good(await run(refAdd, { image: STAND_IN, slug: "not-harvested", title: "Not harvested", origin: "test" }, s));
    const id = (added.data as { id: string }).id;
    refused(await run(remixStart, { ref: id, slug: "too-early", image: STAND_IN }, s), /not harvested/, /job harvest/);
    assert.ok(!existsSync(join(s.root, `remix/${id.split("-")[0]}-too-early`)), "a refused run left a folder");
  });
  test("remix_check without the reference image is a refusal that names reference and DESIGN_FARM_REFS", async () => {
    refused(await run(remixCheck, { run: "001-farm-home" }, s), /reference image is not on this machine/, /reference.*DESIGN_FARM_REFS/);
    refused(await run(remixCheck, { run: "009-none" }, s), /No remix run "009-none"/, /Runs: .*001-farm-home/);
  });
  test("remix_check names every direction; a failed direction is a result, not an error", async () => {
    const r = good(await run(remixCheck, { run: "001-farm-home", reference: "remix/001-farm-home/directions/ledger/shot-1360.png" }, s));
    const d = r.data as { directions: { id: string; status: string; verdict: string }[]; pairs: unknown[] };
    assert.deepEqual(d.directions.map((x) => x.id).sort(), ["ledger", "marquee", "observatory"]);
    const ledger = d.directions.find((x) => x.id === "ledger")!;
    assert.equal(ledger.verdict, "COPY", "the reference is the ledger's own render");
    assert.equal(ledger.status, "FAIL");
    assert.match(r.summary, /ledger, observatory, marquee measured; 2 of 3 passed/);
    assert.equal(d.pairs.length, 3);
    assert.ok(r.changed.includes("remix/001-farm-home/proof/numbers.json") && r.changed.includes("remix/001-farm-home/proof/report.md"));
  });
  test("remix_bank refuses new roles without role_defaults, and lists them", async () => {
    const before = read(s, "registry.json");
    refused(await run(remixBank, { run: "001-farm-home", direction: "ledger" }, s), /5 role\(s\).*--ds-shadow-now.*--ds-rule-strong.*--ds-text-hero.*--ds-leading-hero.*--ds-tracking-hero/, /role_defaults/);
    refused(await run(remixBank, { run: "001-farm-home", direction: "nope" }, s), /No direction "nope"/, /Directions: .*ledger/);
    assert.equal(read(s, "registry.json"), before);
    assert.ok(!existsSync(join(s.root, "tokens/facets/palette/ledger-paper.css")));
  });
  test("remix_bank banks facets, roles, recipe; picked upgrades a candidate; a repeat is a no-op; no overwrite", async () => {
    const r = good(await run(remixBank, { run: "001-farm-home", direction: "ledger", role_defaults: defaults }, s));
    const d = r.data as { facets: string[]; recipe: string; new_roles: string[]; status: string };
    assert.deepEqual(d.facets, ["palette/ledger-paper", "type/ledger-serif"]);
    assert.equal(d.recipe, "ledger");
    assert.equal(d.status, "candidate");
    assert.equal(d.new_roles.length, 5);
    const palette = read(s, "tokens/facets/palette/ledger-paper.css");
    assert.equal(palette.split("\n")[0], '/* Banked from remix 001-farm-home, direction "ledger". */');
    assert.match(palette, /\/\* Palette · ledger-paper — warm ledger paper[\s\S]*\*\/\n\[data-palette="ledger-paper"\] \{/, "the block's own comment is kept");
    const base = read(s, "tokens/base.css");
    assert.ok(base.includes("/* ---- Roles banked from remix 001-farm-home (the value when a facet says nothing) ---- */\n  --ds-shadow-now: var(--ds-shadow-2);"));
    assert.ok(base.trimEnd().endsWith("}"), "the roles sit inside :root");
    const reg = registry(s);
    assert.deepEqual(reg.facets.palette.at(-1), { id: "ledger-paper", remix: "001-farm-home", status: "candidate", ref: "001-planify-dashboard" });
    assert.deepEqual(reg.recipes.ledger, { palette: "ledger-paper", depth: "flat", shape: "crisp", type: "ledger-serif", density: "comfortable" });
    assert.equal(reg.recipeNotes.ledger.status, "candidate");
    assert.deepEqual(reg.roles.at(-1), { id: "--ds-tracking-hero", axis: "type", remix: "001-farm-home", note: "value when a facet says nothing: normal" });
    assert.ok(read(s, "tokens/index.css").includes('@import "./facets/type/ledger-serif.css";'));
    assert.deepEqual(drift(s.root), []);
    assert.deepEqual(contrastOf(s.root, ["tokens/facets/palette/ledger-paper.css"]).filter((p) => p.must && p.ok === false), []);

    const again = good(await run(remixBank, { run: "001-farm-home", direction: "ledger", role_defaults: defaults }, s));
    assert.deepEqual(again.changed, []);
    const up = good(await run(remixBank, { run: "001-farm-home", direction: "ledger", status: "picked" }, s));
    assert.deepEqual(up.changed, ["registry.json"]);
    assert.equal(registry(s).facets.palette.at(-1).status, "picked");
    assert.equal(registry(s).recipeNotes.ledger.status, "picked");

    const css = "remix/001-farm-home/directions/ledger/facets.css";
    write(s, css, read(s, css).replace("--ds-bg-canvas: #f3ecdf;", "--ds-bg-canvas: #f3ecde;"));
    refused(await run(remixBank, { run: "001-farm-home", direction: "ledger" }, s), /palette facet "ledger-paper" already exists with other content/, /never overwritten/);
  });
  test("run, reference and direction ids that carry path parts are refused, and nothing lands outside the farm", async () => {
    const outside = join(s.root, "..", "escaped-slug");
    rmSync(outside, { recursive: true, force: true });
    try {
      refused(await run(remixStart, { ref: "../../escaped", slug: "slug", image: STAND_IN }, s), /reference/i, /./);
      assert.ok(!existsSync(outside), "remix_start wrote outside the farm");
      refused(await run(remixStart, { ref: "999-not-registered", slug: "ghost", image: STAND_IN }, s), /No reference "999-not-registered"/, /farm_ref_add/);
      assert.ok(!existsSync(join(s.root, "remix/999-ghost")));
      mkdirSync(outside, { recursive: true });
      writeFileSync(join(outside, "contract.json"), JSON.stringify({ keep: [{ id: "k", principle: "OUTSIDE", why: "w" }] }));
      writeFileSync(join(outside, "facets.css"), `[data-shape="from-outside"] { --ds-radius-sm: 3px; }\n`);
      writeFileSync(join(outside, "page.html"), `<html data-palette="ink" data-depth="flat" data-shape="crisp" data-type="urbanist" data-density="comfortable"></html>`);
      refused(await run(remixCheck, { run: "../../escaped-slug" }, s), /No remix run/, /Runs:/);
      refused(await run(remixBank, { run: "001-farm-home", direction: "../../../../escaped-slug" }, s), /direction/, /./);
      refused(await run(get, { kind: "remix", id: "../../escaped-slug" }, s), /No remix run/, /./);
      refused(await run(get, { kind: "principle", id: "..\\..\\escaped-slug/k" }, s), /No principle/, /./);
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });
  test("a remix_bank refusal on a stray file leaves no facet of the same call behind", async () => {
    write(s, "remix/001-farm-home/directions/zz/facets.css", `[data-palette="zz-one"] { --ds-bg-app: #ffffff; }\n[data-shape="zz-two"] { --ds-radius-sm: 2px; }\n`);
    write(s, "remix/001-farm-home/directions/zz/page.html", `<html data-palette="ink" data-depth="flat" data-shape="crisp" data-type="urbanist" data-density="comfortable"><body></body></html>`);
    write(s, "tokens/facets/shape/zz-two.css", "/* stray */\n");
    const before = drift(s.root);
    refused(await run(remixBank, { run: "001-farm-home", direction: "zz" }, s), /zz-two\.css already exists but is not registered/, /stray file/);
    assert.ok(!existsSync(join(s.root, "tokens/facets/palette/zz-one.css")), "the first facet of the refused call was left on disk");
    assert.deepEqual(drift(s.root), before);
    rmSync(join(s.root, "tokens/facets/shape/zz-two.css"));
    rmSync(join(s.root, "remix/001-farm-home/directions/zz"), { recursive: true, force: true });
  });
  test("remix_bank of a second direction adds its roles under the same comment line", async () => {
    const m = await run(remixBank, { run: "001-farm-home", direction: "marquee" }, s);
    assert.equal(m.ok, false);
    const need = (m as { error: string }).error.match(/--ds-[a-z-]+/g)!.filter((r, i, a) => a.indexOf(r) === i);
    assert.ok(need.length >= 4, need.join(","));
    const r = good(await run(remixBank, { run: "001-farm-home", direction: "marquee", status: "picked", role_defaults: Object.fromEntries(need.map((k) => [k, "1px"])) }, s));
    assert.equal((r.data as { facets: string[] }).facets.length, 4);
    const base = read(s, "tokens/base.css");
    assert.equal(base.split("Roles banked from remix 001-farm-home").length, 2, "one comment line per run");
    assert.deepEqual(drift(s.root), []);
  });
  after(() => {
    if (savedRefs !== undefined) process.env.DESIGN_FARM_REFS = savedRefs;
    s.dispose();
  });
});

describe("registry_merge", () => {
  const s = makeSandbox("merge");
  const other = (mutate: (reg: Record<string, any>) => void) => {
    const reg = registry(s);
    mutate(reg);
    write(s, "scratch/other.json", JSON.stringify(reg, null, 2) + "\n");
  };
  test("merging a registry with itself changes nothing", async () => {
    other(() => {});
    const r = good(await run(registryMerge, { other: "scratch/other.json" }, s));
    assert.deepEqual(r.changed, []);
    assert.deepEqual((r.data as { conflicts: unknown[] }).conflicts, []);
  });
  test("conflicts are listed and nothing is written without prefer", async () => {
    other((reg) => {
      reg.refs.push({ id: "020-theirs", title: "T", file: "refs/020-theirs/r.png", origin: "o", harvested: "2026-11-20" });
      reg.facets.shape.push({ id: "their-shape" });
      reg.facets.palette.find((f: { id: string }) => f.id === "ink").note = "changed on their side";
      reg.recipes["their-mix"] = reg.recipes["planify-light"];
      reg.components.push({ name: "TheirWidget", file: "ui/components/widgets/Their.tsx", layer: "widget" });
    });
    const before = read(s, "registry.json");
    const r = good(await run(registryMerge, { other: "scratch/other.json" }, s));
    const d = r.data as { conflicts: { kind: string; id: string; ours: unknown; theirs: { note: string } }[]; added: Record<string, string[]> };
    assert.equal(d.conflicts.length, 1);
    assert.equal(d.conflicts[0].kind, "facet:palette");
    assert.equal(d.conflicts[0].id, "ink");
    assert.equal(d.conflicts[0].theirs.note, "changed on their side");
    assert.deepEqual(r.changed, []);
    assert.equal(read(s, "registry.json"), before);
    assert.match(r.summary, /^Nothing written: 1 conflict/);
  });
  test("prefer ours keeps our side and appends the new; prefer theirs takes theirs", async () => {
    const ours = registry(s);
    const r = good(await run(registryMerge, { other: "scratch/other.json", prefer: "ours" }, s));
    const d = r.data as { added: Record<string, string[]>; conflicts: unknown[]; drift: string[] };
    assert.deepEqual(d.added.refs, ["020-theirs"]);
    assert.deepEqual(d.added.facets, ["shape/their-shape"]);
    assert.deepEqual(d.added.recipes, ["their-mix"]);
    assert.deepEqual(d.added.components, ["TheirWidget"]);
    assert.equal(d.conflicts.length, 1);
    const reg = registry(s);
    assert.deepEqual(reg.refs.slice(0, -1), ours.refs, "our order is kept, the new one is last");
    assert.equal(reg.facets.palette.find((f: { id: string }) => f.id === "ink").note, ours.facets.palette.find((f: { id: string }) => f.id === "ink").note);
    assert.ok(d.drift.some((f) => f.includes("their-shape")), "the answer ends with the drift: the files are not here");
    assert.match(r.next.join(" "), /git or by hand/);
    const t = good(await run(registryMerge, { other: "scratch/other.json", prefer: "theirs" }, s));
    assert.equal(registry(s).facets.palette.find((f: { id: string }) => f.id === "ink").note, "changed on their side");
    assert.deepEqual((t.data as { added: Record<string, string[]> }).added.refs, []);
  });
  test("a file that is not a registry is refused", async () => {
    write(s, "scratch/junk.json", "{}");
    refused(await run(registryMerge, { other: "scratch/junk.json" }, s), /does not look like a farm registry/, /registry\.json/);
    refused(await run(registryMerge, { other: "scratch/none.json" }, s), /does not exist/, /worktree/);
  });
  after(() => s.dispose());
});

describe("component_done, and what component_new keeps", () => {
  const s = makeSandbox("done");
  const base = "ui/components/widgets/Gauge";
  test("from must be ids the farm holds; the purpose is kept as the note", async () => {
    refused(await run(componentNew, { name: "Gauge", layer: "widget", purpose: "Shows one reading against its range.", from: ["001-planify-dashboard", "no-such-thing", "001-farm-home/no-such-keep"] }, s), /from names 2 id\(s\) the farm does not hold: no-such-thing, 001-farm-home\/no-such-keep/, /principle/);
    assert.ok(!existsSync(join(s.root, base + ".tsx")));
    good(await run(componentNew, { name: "Gauge", layer: "widget", purpose: "Shows one reading against its range.", from: ["001-planify-dashboard", "001-farm-home/depth-is-now", "palette/ink", "Button", "quiet-ink"] }, s));
    const e = registry(s).components.at(-1);
    assert.equal(e.note, "Shows one reading against its range.");
    assert.equal(e.status, "draft");
  });
  test("component_done refuses the scaffold, then a lint finding, then passes; a repeat is a no-op", async () => {
    refused(await run(componentDone, { name: "Gauge" }, s), /Gauge\.example\.tsx is still the scaffold/, /farm_component_done again/);
    write(s, base + ".example.tsx", read(s, base + ".example.tsx").replace('"Default"', '"Half full"'));
    write(s, base + ".css", read(s, base + ".css") + "\n.ds-gauge__bad { color: #ff0000; }\n");
    refused(await run(componentDone, { name: "Gauge" }, s), /Gauge\.css:\d+ /, /farm_lint/);
    assert.equal(registry(s).components.at(-1).status, "draft");
    write(s, base + ".css", read(s, base + ".css").replace("\n.ds-gauge__bad { color: #ff0000; }\n", ""));
    const r = good(await run(componentDone, { name: "Gauge" }, s));
    assert.deepEqual(r.changed, ["registry.json"]);
    assert.equal(registry(s).components.at(-1).status, undefined);
    assert.deepEqual(good(await run(componentDone, { name: "Gauge" }, s)).changed, []);
    refused(await run(componentDone, { name: "Nope" }, s), /No component "Nope"/, /Drafts:/);
    assert.deepEqual(drift(s.root), []);
  });
  after(() => s.dispose());
});

describe("compare_sheet", () => {
  const s = makeSandbox("sheet");
  const other = "remix/001-farm-home/directions/marquee/shot-1360.png";
  const ours = "remix/001-farm-home/directions/ledger/shot-1360.png";
  test("writes one PNG with both renders and their numbers", async () => {
    const r = good(await run(compareSheet, { a: ours, b: other, out: "shots/compare/pair.png" }, s));
    assert.deepEqual(r.changed, ["shots/compare/pair.png"]);
    const png = readFileSync(join(s.root, "shots/compare/pair.png"));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.ok(png.readUInt32BE(16) > 1300, "two tiles wide");
    assert.equal((r.data as { local_only: boolean }).local_only, false);
    assert.match(r.summary, /structure [\d.]+ \(far from [\d.]+\)/);
  });
  test("a sheet that shows a reference is written beside the reference, or not at all", async () => {
    copyFileSync(join(s.root, ours), join(s.root, "refs/001-planify-dashboard/reference.png"));
    refused(await run(compareSheet, { a: "refs/001-planify-dashboard/reference.png", b: other, out: "docs/compare.png" }, s), /would show a reference \(refs\/001-planify-dashboard\/\) outside its folder/, /refs\/001-planify-dashboard\/<name>\.png/);
    assert.ok(!existsSync(join(s.root, "docs/compare.png")));
    const r = good(await run(compareSheet, { a: "refs/001-planify-dashboard/reference.png", b: other, out: "refs/001-planify-dashboard/rebuild-compare.png" }, s));
    assert.equal((r.data as { local_only: boolean }).local_only, true);
    assert.match(r.summary, /stays on this machine/);
    refused(await run(compareSheet, { a: ours, b: other, out: "../outside.png" }, s), /outside the farm/, /inside the farm root/);
    refused(await run(compareSheet, { a: ours, b: other, out: "shots/x.jpg" }, s), /not a \.png/, /\.png/);
  });
  test("other letter case or a sub-folder does not get a reference sheet past the rule (refs/*/*.png is what git ignores)", async () => {
    copyFileSync(join(s.root, ours), join(s.root, "refs/001-planify-dashboard/reference.png"));
    if (process.platform === "win32") {
      refused(await run(compareSheet, { a: "REFS/001-planify-dashboard/reference.png", b: other, out: "docs/leak.png" }, s), /would show a reference/, /never committed/);
      assert.ok(!existsSync(join(s.root, "docs/leak.png")));
    }
    refused(await run(compareSheet, { a: "refs/001-planify-dashboard/reference.png", b: other, out: "refs/001-planify-dashboard/sub/leak.png" }, s), /would show a reference/, /never committed/);
    assert.ok(!existsSync(join(s.root, "refs/001-planify-dashboard/sub/leak.png")));
  });
  after(() => s.dispose());
});

describe("variant before new, recorded", () => {
  const s = makeSandbox("variant");
  test("component_variant wants the code first, then records; a repeat is a no-op", async () => {
    refused(await run(componentVariant, { name: "Button", variant: "quiet-link" }, s), /Button has no variant quiet-link yet: .*Button\.tsx does not name "quiet-link".*Button\.css has no class ending in --quiet-link/, /Write the variant first/);
    write(s, "ui/components/primitives/Button.tsx", read(s, "ui/components/primitives/Button.tsx").replace('"primary"', '"primary" | "quiet-link"'));
    write(s, "ui/components/primitives/Button.css", read(s, "ui/components/primitives/Button.css") + "\n.ds-btn--quiet-link { background: none; color: var(--ds-text-accent); }\n");
    const r = good(await run(componentVariant, { name: "Button", variant: "quiet-link" }, s));
    assert.deepEqual(r.changed, ["registry.json"]);
    assert.ok(registry(s).components.find((c: { name: string }) => c.name === "Button").variants.includes("quiet-link"));
    assert.deepEqual(good(await run(componentVariant, { name: "Button", variant: "quiet-link" }, s)).changed, []);
    refused(await run(componentVariant, { name: "Nope", variant: "x" }, s), /No component "Nope"/, /farm_list/);
  });
  test("component_new with variant_of is the caller's decision: other near names do not refuse it", async () => {
    refused(await run(componentNew, { name: "RunList", layer: "widget", purpose: "The steps of a run." }, s), /shares a word with registered components: .*TaskList \(list\)/, /variant_of/);
    const r = good(await run(componentNew, { name: "RunList", layer: "widget", purpose: "The steps of a run.", variant_of: "TaskList" }, s));
    assert.match(r.summary, /Scaffolded RunList/);
    assert.deepEqual(registry(s).components.at(-1).from, ["TaskList"]);
  });
  after(() => s.dispose());
});
