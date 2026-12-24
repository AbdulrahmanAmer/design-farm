/** Remix runs (job 4): open one, measure it, and bank a chosen direction into tokens and the registry. */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { abs, addBaseRoles, addRecipe, existingBlock, harvestedFrom, ID, knownRoles, needRef, rawBlocks, sameRoles, type GrowRegistry } from "../lib/grow.ts";
import { houseOf } from "../lib/house.ts";
import { py } from "../lib/py.ts";
import { AXES, checkRegistry, loadRegistry, saveRegistry, type Axis } from "../lib/registry.ts";
import { syncFiles } from "../lib/sync.ts";
import { parseFacets } from "../lib/tokens.ts";

const lastLine = (s: string) => s.trim().split("\n").at(-1) ?? "";
/** A run id is NNN-slug: one folder name under remix/, never a path. */
export const RUN = /^\d+-[a-z0-9]+(-[a-z0-9]+)*$/;

/** The run folder (remix/<id>) of a run id given as "001-farm-home" or "remix/001-farm-home". */
function runDir(root: string, run: string): { id: string; dir: string } {
  const id = run.replace(/\\/g, "/").replace(/^remix\//, "").replace(/\/$/, "");
  const dir = `remix/${id}`;
  if (!RUN.test(id) || !existsSync(join(root, dir, "contract.json"))) {
    const runs = existsSync(join(root, "remix")) ? readdirSync(join(root, "remix")).filter((d) => existsSync(join(root, "remix", d, "contract.json"))) : [];
    throw new FarmError(`No remix run "${run}" (no ${dir}/contract.json).`, `Runs: ${runs.join(", ") || "none"}. Open one with farm_remix_start.`);
  }
  return { id, dir };
}

const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8"));

export const remixStart = defineOp({
  name: "remix_start",
  title: "Open a remix run",
  description:
    "Opens a remix run from a registered, harvested reference (one that a facet, recipe, component or language came from; an unharvested one is refused: harvest it first with job harvest): creates remix/<NNN>-<slug>/contract.json as a skeleton (NNN is the reference's number) and returns the run id, the contract path and, when the reference image is on this machine, its numbers (tone, accent share, accent hue). The same ref and slug again changes nothing. Its pages are trials, drawn only so that a direction can be chosen; nothing is built from them. Next: write the contract (subject, keep, drop, directions), then one clean-room builder per seat; farm_guide with job remix has the steps. Use farm_remix_check to measure a run that is built.",
  kind: "write",
  jobs: [4],
  input: z.strictObject({
    ref: z.string().min(1).describe('Registered reference id, e.g. "001-planify-dashboard"'),
    slug: z.string().regex(ID).describe('Short name for the run, e.g. "farm-home"'),
    image: z.string().optional().describe("Reference image, when it is not the file the registry names"),
    project: z.string().optional().describe("The project the choice is for, when it has a house: the picked look goes there"),
  }),
  example: { ref: "001-planify-dashboard", slug: "example-run" },
  run({ ref, slug, image, project }, { root }) {
    if (!/^\d+-[a-z0-9-]+$/.test(ref)) throw new FarmError(`"${ref}" is not a reference id.`, 'A reference id is NNN-slug, e.g. "001-planify-dashboard"; farm_list with kind reference lists them.');
    const home = project ? houseOf(root, project).root.replaceAll("\\", "/") : undefined;
    const id = `${ref.split("-")[0]}-${slug}`;
    const contract = `remix/${id}/contract.json`;
    if (existsSync(join(root, contract))) {
      if (readJson(join(root, contract)).reference?.ref === ref) return { summary: `Remix run ${id} is already open; nothing changed.`, data: { run: id, contract, reference: null }, changed: [], next: ["Write the contract, then one clean-room builder per seat"] };
      throw new FarmError(`Remix run ${id} exists for another reference.`, "Use another slug: a run is never overwritten.");
    }
    const reg = loadRegistry(root);
    needRef(reg, ref);
    if (!harvestedFrom(reg, ref).length)
      throw new FarmError(`Reference ${ref} is not harvested: no facet, recipe, component or language in the registry comes from it, so a remix has nothing of it to draw on.`,
        `Harvest it first: farm_guide with job harvest (image to code, measure, facet_add and recipe_add with ref ${ref}); for several references, farm_guide with job style-sheet.`);
    const r = py(root, "remix.py", ["init", ref, slug, ...(image ? ["--image", abs(root, image)] : [])]);
    if (r.code !== 0) throw new FarmError(`remix init failed: ${lastLine(r.stderr) || lastLine(r.stdout)}`, "The reference must be registered (farm_ref_add), or pass image.");
    const own = readJson(join(root, contract)) as object;
    writeFileSync(join(root, contract), `${JSON.stringify({ ...own, trial: true, ...(home ? { house: home } : {}) }, null, 2)}\n`);
    const metrics = /reference metrics: (\{.*\})/.exec(r.stdout);
    const accent = /reference accent: (.*) \| ground: (\S+)/.exec(r.stdout);
    const reference = metrics ? { metrics: JSON.parse(metrics[1]), accent: accent?.[1] ?? null, ground: accent?.[2] ?? null } : null;
    return {
      summary: `Opened remix run ${id}${reference ? " (reference numbers read)" : "; the reference image is not on this machine, so no numbers"}.`,
      data: { run: id, contract, reference },
      changed: [contract],
      next: ["Write the contract (subject, keep, drop, directions), then one clean-room builder per seat; every page begins with <!-- house: trial -->", "farm_guide: job remix, the steps and tools"],
    };
  },
});

type Numbers = {
  directions: Record<string, {
    status: string; vs_reference?: Record<string, unknown>; keep?: { id: string; kind: string; ok: boolean | null }[];
    contrast?: { text: string; ground: string; must: boolean; ok: boolean | null }[]; role_lint?: unknown[]; missing?: string; size?: number[];
  }>;
  pairs: { a: string; b: string; verdict: string; distinct: boolean; structure: number; accent: number; surface: number }[];
};

export const remixCheck = defineOp({
  name: "remix_check",
  title: "Measure a remix run",
  description:
    "Measures every direction of a remix run against its reference and writes remix/<run>/proof/numbers.json, report.md and sheet.png. Answers per direction: the verdict (NEW, RESKIN, PALETTE-LIFT, COPY), structure, accent and hue numbers, the KEEP checks, contrast failures and lint count; and the pairs between directions. A direction that fails is a result, not an error. The reference image is local-only: pass reference, or set DESIGN_FARM_REFS. Use farm_remix_bank to bank the direction the owner picks.",
  kind: "write",
  overwrites: true,
  jobs: [4],
  input: z.strictObject({
    run: z.string().min(1).describe('Run id, e.g. "001-farm-home"'),
    reference: z.string().optional().describe("The reference image, when it is not where the contract says"),
  }),
  example: { run: "001-farm-home", reference: "remix/001-farm-home/directions/ledger/shot-390.png" },
  run({ run, reference }, { root }) {
    const { id, dir } = runDir(root, run);
    const ref = reference ? ["--reference", abs(root, reference)] : [];
    if (reference && !existsSync(abs(root, reference))) throw new FarmError(`The reference image ${reference} does not exist.`, "Pass a path in reference, or set DESIGN_FARM_REFS to the folder that holds the local refs/ images.");
    const missing = (stderr: string) => /reference image not found/.test(stderr);
    const refError = () => new FarmError("The reference image is not on this machine (reference images are gitignored).", "Pass reference (a path to the image), or set DESIGN_FARM_REFS to the folder that holds the local refs/ images.");
    const check = py(root, "remix.py", ["check", join(root, dir), "--with-sheet", ...ref]);
    if (missing(check.stderr)) throw refError();
    if (!existsSync(join(root, dir, "proof", "numbers.json")) || /Traceback/.test(check.stderr)) throw new FarmError(`remix check failed: ${lastLine(check.stderr) || lastLine(check.stdout)}`, "Check that contract.json is valid and each direction has shot-1360.png.");
    const n = readJson(join(root, dir, "proof", "numbers.json")) as Numbers;
    const directions = Object.entries(n.directions).map(([did, d]) => ({
      id: did, status: d.status,
      verdict: d.vs_reference?.verdict ?? null, structure: d.vs_reference?.structure ?? null, accent: d.vs_reference?.accent ?? null,
      hue_gap: d.vs_reference?.hue_gap ?? null, surface: d.vs_reference?.surface ?? null,
      keep: (d.keep ?? []).map((k) => ({ id: k.id, kind: k.kind, ok: k.ok })),
      contrast_failed: (d.contrast ?? []).filter((c) => c.must && c.ok === false).map((c) => `${c.text} on ${c.ground}`),
      lint_findings: (d.role_lint ?? []).length,
      ...(d.missing ? { missing: d.missing } : {}), ...(d.size ? { size: d.size } : {}),
    }));
    const passed = directions.filter((d) => d.status === "PASS" || d.status.startsWith("MEASURED OK")).length;
    const proof = ["numbers.json", "report.md", "sheet.png", "compare.local.png"].map((f) => `${dir}/proof/${f}`).filter((p) => existsSync(join(root, p)));
    return {
      summary: `Run ${id}: ${directions.map((d) => d.id).join(", ")} measured; ${passed} of ${directions.length} passed (${directions.map((d) => `${d.id} ${d.verdict ?? d.status}`).join(", ")}).`,
      data: { run: id, directions, pairs: n.pairs.map((p) => ({ a: p.a, b: p.b, verdict: p.verdict, distinct: p.distinct, structure: p.structure, accent: p.accent, surface: p.surface })), report: `${dir}/proof/report.md` },
      changed: proof,
      next: ["Judge the directions by eye against the KEEP and DROP lists (judgement.json), then farm_remix_bank for the pick"],
    };
  },
});

const ATTR = /\sdata-(palette|depth|shape|type|density)="([a-z0-9-]+)"/g;

export const remixBank = defineOp({
  name: "remix_bank",
  title: "Bank a remix direction",
  description:
    "Banks one direction of a remix run: each facet block of its facets.css whose id is not yet a facet becomes tokens/facets/<axis>/<id>.css and a registry entry (remix run, status, reference); the recipe is read from the data-* attributes of <html> in its page.html. A role no existing file sets (listed in the error) needs a value in role_defaults; it is added to tokens/base.css so every other look still resolves. Never overwrites: an existing id with other content is refused, the same content again changes nothing, except that candidate may become picked. Regenerates tokens/index.css. Picked closes the run: its pages are not worked on any more, the look goes into the project's house. Run farm_remix_check first.",
  kind: "write",
  jobs: [4],
  input: z.strictObject({
    run: z.string().min(1).describe('Run id, e.g. "001-farm-home"'),
    direction: z.string().regex(ID, "a direction id: lowercase words joined by hyphens").describe('Direction id, e.g. "ledger"'),
    status: z.enum(["candidate", "picked"]).default("candidate").describe('"candidate" until the owner picks it'),
    recipe: z.string().regex(ID).optional().describe("Recipe name; defaults to the direction id"),
    role_defaults: z.record(z.string(), z.string()).optional().describe('Value for each new role when a facet says nothing, e.g. {"--ds-shadow-now": "var(--ds-shadow-2)"}'),
  }),
  example: {
    run: "001-farm-home", direction: "ledger",
    role_defaults: {
      "--ds-shadow-now": "var(--ds-shadow-2)", "--ds-rule-strong": "var(--ds-border-default)", "--ds-text-hero": "var(--ds-text-2xl)",
      "--ds-leading-hero": "var(--ds-leading-tight)", "--ds-tracking-hero": "normal",
    },
  },
  run({ run, direction, status, recipe, role_defaults }, { root }) {
    const { id: runId, dir } = runDir(root, run);
    const ddir = `${dir}/directions/${direction}`;
    if (!existsSync(join(root, ddir, "facets.css")) || !existsSync(join(root, ddir, "page.html"))) {
      const have = existsSync(join(root, dir, "directions")) ? readdirSync(join(root, dir, "directions")) : [];
      throw new FarmError(`No direction "${direction}" with facets.css and page.html in ${dir}/directions.`, `Directions: ${have.join(", ") || "none"}.`);
    }
    const reg = loadRegistry(root) as GrowRegistry;
    const refId: string = readJson(join(root, dir, "contract.json")).reference?.ref ?? "";
    const attrs = Object.fromEntries([...(/<html[^>]*>/.exec(readFileSync(join(root, ddir, "page.html"), "utf8"))?.[0] ?? "").matchAll(ATTR)].map((m) => [m[1], m[2]])) as Record<Axis, string>;
    const lacking = AXES.filter((a) => !attrs[a]);
    if (lacking.length) throw new FarmError(`${ddir}/page.html: <html> has no data-${lacking.join(", data-")}.`, 'The recipe is read from <html data-palette="…" data-depth="…" data-shape="…" data-type="…" data-density="…">; add the missing attributes.');

    const fresh = [];
    let dirty = false;
    for (const b of rawBlocks(readFileSync(join(root, ddir, "facets.css"), "utf8"))) {
      const entry = reg.facets[b.axis].find((f) => f.id === b.id);
      if (!entry) { fresh.push(b); continue; }
      const have = existingBlock(root, b.axis, b.id);
      if (!have || !sameRoles(have.roles, parseFacets(b.text, "")[0].roles)) throw new FarmError(`${b.axis} facet "${b.id}" already exists with other content.`, "A facet is never overwritten. Rename the facet in the direction's facets.css and page.html, then bank again.");
      if (status === "picked" && entry.status === "candidate" && entry.remix === runId) { entry.status = "picked"; dirty = true; }
    }

    const known = knownRoles(root);
    const roleAxis = new Map<string, Axis>();
    for (const b of fresh) for (const r of b.roles) if (!known.has(r) && !roleAxis.has(r)) roleAxis.set(r, b.axis);
    const newRoles = [...roleAxis.keys()];
    const lackDefault = newRoles.filter((r) => !role_defaults?.[r]);
    if (lackDefault.length) {
      throw new FarmError(`The direction sets ${lackDefault.length} role(s) that no other facet or tokens/base.css sets: ${lackDefault.join(", ")}.`, `Every other look needs a value for them. Call again with role_defaults, e.g. {"${lackDefault[0]}": "var(--ds-shadow-2)"}: a value that reads like the farm's own (a var() of an existing role, or a plain length).`);
    }
    const defaults = Object.fromEntries(newRoles.map((r) => [r, role_defaults![r].trim()]));
    for (const [r, v] of Object.entries(defaults)) if (!/^--ds-[a-z0-9-]+$/.test(r) || /[;{}]/.test(v)) throw new FarmError(`role_defaults for ${r} is not a plain CSS value: ${v}`, "Give a value without semicolons or braces.");

    for (const b of fresh) reg.facets[b.axis].push({ id: b.id, remix: runId, status, ...(refId ? { ref: refId } : {}) });
    for (const r of newRoles) if (!reg.roles.some((x) => x.id === r)) reg.roles.push({ id: r, axis: roleAxis.get(r)!, remix: runId, note: `value when a facet says nothing: ${defaults[r]}` } as GrowRegistry["roles"][number]);
    const name = recipe ?? direction;
    const done = addRecipe(reg, { name, ...attrs, ref: refId || undefined, remix: runId, status });
    const problems = checkRegistry(reg);
    if (problems.length) throw new FarmError(`The registry would be invalid: ${problems.join("; ")}.`, "Nothing was written. Fix the direction's files and call again.");

    if (!fresh.length && !dirty && done === "same") {
      return { summary: `Direction ${direction} of ${runId} is already banked (recipe ${name}); nothing changed.`, data: { facets: [], recipe: name, new_roles: [], status }, changed: [] };
    }
    const changed: string[] = [];
    // Every stray file is a refusal before the first write, so a refusal leaves nothing behind.
    for (const b of fresh) {
      const path = `tokens/facets/${b.axis}/${b.id}.css`;
      if (existsSync(join(root, path))) throw new FarmError(`${path} already exists but is not registered.`, "Remove the stray file after checking it with farm_status, then call again.");
    }
    for (const b of fresh) {
      const path = `tokens/facets/${b.axis}/${b.id}.css`;
      mkdirSync(join(root, "tokens", "facets", b.axis), { recursive: true });
      writeFileSync(join(root, path), `/* Banked from remix ${runId}, direction "${direction}". */\n${b.text}\n`);
      changed.push(path);
    }
    if (newRoles.length) { addBaseRoles(root, runId, defaults); changed.push("tokens/base.css"); }
    changed.push(saveRegistry(root, reg), ...syncFiles(root).regenerated);
    const own = readJson(join(root, dir, "contract.json")) as { trial?: boolean; house?: string };
    if (status === "picked" && own.trial) { writeFileSync(join(root, dir, "contract.json"), `${JSON.stringify({ ...own, banked: direction }, null, 2)}\n`); changed.push(`${dir}/contract.json`); }
    return {
      summary: `Banked ${direction} of ${runId} as ${status}: ${fresh.length} new facet(s)${fresh.length ? ` (${fresh.map((b) => `${b.axis}/${b.id}`).join(", ")})` : ""}, recipe ${name}${newRoles.length ? `, ${newRoles.length} new role(s) in tokens/base.css` : ""}.`,
      data: { facets: fresh.map((b) => `${b.axis}/${b.id}`), recipe: name, new_roles: newRoles, status },
      changed,
      next: [status === "candidate" ? "Call farm_remix_bank again with status picked once the owner picks it" : `Into the house now: farm_round_try with ${own.house ? `project ${own.house}` : "the project's folder"}, piece style-look, recipe ${name}; a new project gets its house with farm_house_new and recipe ${name}`, "farm_status: confirm registry and files agree"],
    };
  },
});

export const remixOps: Op[] = [remixStart, remixCheck, remixBank];
