/** Operations that only read the farm: what it holds, how a job is done, one item in full. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Job, type Op } from "../ops.ts";
import { AXES, checkRegistry, cssPathOf, examplePathOf, loadRegistry, looks, unbuilt } from "../lib/registry.ts";
import { facetBlocks, indexImports } from "../lib/tokens.ts";
import { RUN as RUN_ID } from "./remix.ts";

/** Where the registry and the files disagree. Empty means they agree. */
export function drift(root: string): string[] {
  const reg = loadRegistry(root);
  const out = checkRegistry(reg);
  const blocks = facetBlocks(root);
  const has = (axis: string, id: string) => blocks.some((b) => b.axis === axis && b.id === id);
  for (const axis of AXES) {
    for (const f of reg.facets[axis] ?? []) if (!has(axis, f.id)) out.push(`${axis} "${f.id}" is in the registry but no file under tokens/facets/${axis}/ defines it`);
  }
  for (const b of blocks) if (!(reg.facets[b.axis] ?? []).some((f) => f.id === b.id)) out.push(`${b.file} defines ${b.axis} "${b.id}", which the registry does not list`);
  const imported = new Set(indexImports(root));
  for (const file of new Set(blocks.map((b) => b.file))) if (!imported.has(file)) out.push(`tokens/index.css does not import ${file}`);
  for (const c of reg.components) if (!existsSync(join(root, c.file))) out.push(`component ${c.name}: ${c.file} is missing`);
  for (const k of reg.kits) if (!existsSync(join(root, k.dir))) out.push(`kit ${k.id}: ${k.dir} is missing`);
  for (const r of reg.refs) if (!existsSync(join(root, "refs", r.id, "notes.md"))) out.push(`reference ${r.id}: refs/${r.id}/notes.md is missing`);
  return out;
}

export const status = defineOp({
  name: "status",
  title: "Farm status",
  description:
    "What the farm holds (counts of references, facets per axis, recipes, components, languages, remix runs), the last reference that came in, and every place where registry.json and the files disagree. Call it first in a session, and after any write to confirm the farm is consistent. Use farm_search to find a specific item.",
  kind: "read",
  jobs: [1, 2, 3, 4, 5],
  input: z.strictObject({}),
  example: {},
  run(_input, { root }) {
    const reg = loadRegistry(root);
    const last = [...reg.refs].sort((a, b) => (a.harvested + a.id).localeCompare(b.harvested + b.id)).at(-1);
    const problems = drift(root);
    const notBuilt = unbuilt(root, reg);
    const facets = Object.fromEntries(AXES.map((axis) => [axis, reg.facets[axis].length]));
    return {
      summary: `${reg.refs.length} references, ${looks(reg)} looks from ${AXES.map((a) => facets[a]).join(" x ")} facets, ${reg.components.length} components, ${reg.kits.length} languages; ${problems.length ? problems.length + " drift finding(s)" : "registry and files agree"}${notBuilt.length ? `; ${notBuilt.length} language(s) not built here (${notBuilt.join(", ")}): farm_sync builds them` : ""}.`,
      data: {
        refs: reg.refs.length, facets, looks: looks(reg), recipes: Object.keys(reg.recipes).length,
        components: reg.components.length, languages: reg.kits.length,
        last_reference: last ? { id: last.id, title: last.title, harvested: last.harvested } : null,
        drift: problems,
        unbuilt: notBuilt,
      },
      next: problems.length || notBuilt.length ? ["farm_sync: regenerate what is derived from the registry (and build the languages) and re-check"] : ["farm_guide: the steps for the job at hand", "farm_search: find an item by words"],
    };
  },
});

export const JOBS: Record<string, { job: Job; title: string }> = {
  unslop: { job: 1, title: "Fix AI slop in an existing screen" },
  component: { job: 2, title: "Make a new component on the farm's tokens" },
  harvest: { job: 3, title: "Turn a reference image into a full design language" },
  remix: { job: 4, title: "Produce a new design language from farmed designs" },
  knowledge: { job: 5, title: "Use what the farm knows to create a new component" },
  "style-sheet": { job: 6, title: "References in, the look of an app's house out" },
  house: { job: 8, title: "One house per project: parts, words and look in one place, elevated in rounds a human decides" },
  details: { job: 7, title: "The measured detail pass: map a page from a real browser, check twelve numbers, zoom on every finding" },
};

export const guide = (ops: () => Op[]) =>
  defineOp({
    name: "guide",
    title: "Method for a job",
    description:
      "The farm's method for one of its jobs, as numbered steps with the tool to call at each step, plus the list of tools that serve the job. Jobs: unslop (fix an AI-looking screen), component (new component), harvest (reference image to design language), remix (something new from farmed designs), knowledge (new component from what the farm knows), style-sheet (references in, the look of an app's house out: harvest every reference first, then blend or remix, then into the house), details (the measured detail pass: every element mapped from a real browser, twelve checks that are each a number, a magnified raster cut-out of every finding), house (a project's one house: how it starts, how a part is elevated in a round, what the gate refuses). Read it before starting a job; it replaces the harvest, remix and unslop skill texts.",
    kind: "read",
    jobs: [1, 2, 3, 4, 5, 6, 8],
    input: z.strictObject({ job: z.enum(["unslop", "component", "harvest", "remix", "knowledge", "style-sheet", "details", "house"]).describe("Which job") }),
    example: { job: "remix" },
    run({ job }, { root }) {
      const path = `guides/${job}.md`;
      if (!existsSync(join(root, path))) throw new FarmError(`${path} is missing.`, "Restore the guides/ folder from git.");
      const serves = JOBS[job].job === 6 ? [3, 4] : [JOBS[job].job];
      const tools = ops().filter((op) => op.jobs.some((j) => serves.includes(j)) && (op.faces ?? ["mcp"]).includes("mcp"))
        .map((op) => ({ tool: "farm_" + op.name, kind: op.kind, purpose: op.title }));
      return { summary: `${JOBS[job].title}: ${path}.`, data: { job, title: JOBS[job].title, path, guide: readFileSync(join(root, path), "utf8"), tools } };
    },
  });

const LISTED = ["reference", "facet", "recipe", "component", "language", "remix"] as const;
const KINDS = [...LISTED, "principle"] as const;

type Row = { id: string; title: string; [key: string]: unknown };

/** The reference a remix contract names: its id, however the contract wrote it ({ ref }, { id } or the id itself). */
const refOf = (r: unknown): string | null => (typeof r === "string" ? r : ((r as { ref?: string; id?: string } | null)?.ref ?? (r as { id?: string } | null)?.id ?? null));

/** Every item of one kind, as short rows (the Studio's lists and farm_list read this). */
export function rows(root: string, kind: (typeof LISTED)[number]): Row[] {
  const reg = loadRegistry(root);
  if (kind === "reference") return reg.refs.map((r) => ({ id: r.id, title: r.title, harvested: r.harvested, image: r.file, role: r.role ?? "reference" }));
  if (kind === "facet")
    return AXES.flatMap((axis) => reg.facets[axis].map((f) => ({
      id: `${axis}/${f.id}`, title: f.id, axis, ref: f.ref ?? null, derived: f.derived ?? false, remix: f.remix ?? null, status: f.status ?? null,
    })));
  if (kind === "recipe") return Object.entries(reg.recipes).map(([name, r]) => ({ id: name, title: name, ...r, ref: reg.recipeRefs[name] ?? null, ...reg.recipeNotes?.[name] }));
  if (kind === "component") return reg.components.map((c) => ({ id: c.name, title: c.name, layer: c.layer, file: c.file, variants: c.variants ?? [], ref: c.ref ?? null, status: c.status ?? null, note: c.note ?? null }));
  if (kind === "language") return reg.kits.map((k) => ({ id: k.id, title: k.id, recipe: k.recipe, dir: k.dir, refs: k.refs ?? [] }));
  let runs: string[] = [];
  try { runs = readdirSync(join(root, "remix")).filter((d) => existsSync(join(root, "remix", d, "contract.json"))).sort(); } catch { /* no remix folder yet */ }
  return runs.map((id) => {
    const c = JSON.parse(readFileSync(join(root, "remix", id, "contract.json"), "utf8"));
    return { id, title: c.subject?.name ?? c.subject?.title ?? id, reference: refOf(c.reference), directions: (c.directions ?? []).map((d: { id: string }) => d.id) };
  });
}

export const list = defineOp({
  name: "list",
  title: "Every item of one kind",
  description:
    "Every item of one kind, as short rows with ids: references, facets (optionally one axis), recipes, components (optionally one layer), languages (kits) or remix runs. Use it to see what exists; use farm_search to find by words and farm_get for one item in full. Paginates with limit and offset.",
  kind: "read",
  jobs: [2, 3, 4, 5],
  input: z.strictObject({
    kind: z.enum(LISTED).describe("What to list"),
    axis: z.enum(AXES).optional().describe("Facets only: one axis"),
    layer: z.string().optional().describe('Components only: one layer, e.g. "primitive" or "widget"'),
    limit: z.number().int().min(1).max(200).default(60).describe("Rows to return"),
    offset: z.number().int().min(0).default(0).describe("Rows to skip"),
  }),
  example: { kind: "facet", axis: "palette" },
  run({ kind, axis, layer, limit, offset }, { root }) {
    const all = rows(root, kind).filter((r) => (!axis || r.axis === axis) && (!layer || r.layer === layer));
    const items = all.slice(offset, offset + limit);
    const next = offset + items.length;
    return {
      summary: `${all.length} ${kind}${all.length === 1 ? "" : "s"}${axis ? " on axis " + axis : ""}${layer ? " in layer " + layer : ""}; rows ${offset + 1} to ${next}.`,
      data: { total: all.length, count: items.length, offset, items, has_more: next < all.length, ...(next < all.length ? { next_offset: next } : {}) },
      next: ["farm_get: one of these in full"],
    };
  },
});

export const get = defineOp({
  name: "get",
  title: "One item in full",
  description:
    "One item of the farm in full, with its file paths: a reference (registry entry and its notes.md), a facet (the roles it sets; id as axis/name, e.g. palette/ink), a recipe (its five facets), a component (entry and files; use farm_component_code for the source), a language (kit), a remix run (contract, verdicts, proof paths) or a principle (one KEEP line of a remix contract, id as run/keep-id, with its why and its check). Use farm_search first when the id is not known; a guide is read with farm_guide.",
  kind: "read",
  jobs: [2, 3, 4, 5],
  input: z.strictObject({
    kind: z.enum(KINDS).describe("What sort of item"),
    id: z.string().min(1).describe('Its id, e.g. "004-quiet-glass", "palette/ink", "quiet-ink", "Button", "map-lens", "001-farm-home"'),
  }),
  example: { kind: "facet", id: "palette/ink" },
  run({ kind, id }, { root }) {
    const reg = loadRegistry(root);
    const missing = (known: string[]) => new FarmError(`No ${kind} "${id}".`, `Known: ${known.slice(0, 40).join(", ")}${known.length > 40 ? ", …" : ""}. Or call farm_search.`);
    const read = (path: string, max = 8000) => (existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8").slice(0, max) : null);
    /** A notes file whole; past 40,000 characters it stops at the end of a line and says how much was left out. */
    const doc = (path: string): { text: string | null; cut: number } => {
      const text = read(path, Infinity);
      if (text === null || text.length <= 40000) return { text, cut: 0 };
      const kept = text.slice(0, text.lastIndexOf("\n", 40000) + 1);
      return { text: kept, cut: text.length - kept.length };
    };
    const cutNote = (cut: number, path: string) => (cut ? ` The text stops ${cut} characters before its end; the rest is in ${path}.` : "");
    if (kind === "reference") {
      const ref = reg.refs.find((r) => r.id === id) ?? reg.refs.find((r) => r.id.startsWith(id));
      if (!ref) throw missing(reg.refs.map((r) => r.id));
      const uses = {
        facets: AXES.flatMap((axis) => reg.facets[axis].filter((f) => f.ref === ref.id).map((f) => `${axis}/${f.id}`)),
        recipes: Object.keys(reg.recipes).filter((name) => reg.recipeRefs[name] === ref.id),
        components: reg.components.filter((c) => c.ref === ref.id).map((c) => c.name),
        languages: reg.kits.filter((k) => k.refs?.includes(ref.id)).map((k) => k.id),
      };
      const notes = doc(`refs/${ref.id}/notes.md`);
      return { summary: `Reference ${ref.id}: ${ref.title}.` + cutNote(notes.cut, `refs/${ref.id}/notes.md`), data: { ...ref, notes_path: `refs/${ref.id}/notes.md`, notes: notes.text, notes_cut: notes.cut, gave: uses } };
    }
    if (kind === "facet") {
      const [axis, name] = id.split("/");
      const block = facetBlocks(root).find((b) => b.axis === axis && b.id === name);
      const entry = (reg.facets[axis as keyof typeof reg.facets] ?? []).find((f) => f.id === name);
      if (!block || !entry) throw missing(AXES.flatMap((a) => reg.facets[a].map((f) => `${a}/${f.id}`)));
      return { summary: `${axis} facet "${name}" sets ${Object.keys(block.roles).length} roles (${block.file}).`, data: { axis, ...entry, file: block.file, roles: block.roles } };
    }
    if (kind === "recipe") {
      const recipe = reg.recipes[id];
      if (!recipe) throw missing(Object.keys(reg.recipes));
      return { summary: `Recipe ${id}: ${AXES.map((a) => recipe[a]).join(" · ")}.`, data: { id, ...recipe, ref: reg.recipeRefs[id] ?? null, url: `/stage?recipe=${id}` }, next: ["farm_round_try: a candidate for a house's look, piece style-look with this recipe", "farm_tokens: its roles"] };
    }
    if (kind === "component") {
      const c = reg.components.find((x) => x.name.toLowerCase() === id.toLowerCase());
      if (!c) throw missing(reg.components.map((x) => x.name));
      const css = cssPathOf(c);
      const example = examplePathOf(c);
      return {
        summary: `Component ${c.name} (${c.layer}) in ${c.file}.`,
        data: { ...c, css: existsSync(join(root, css)) ? css : null, example: existsSync(join(root, example)) ? example : null },
        next: ["farm_house_part: bring it into a project's house", "farm_component_code: its source, to read"],
      };
    }
    if (kind === "language") {
      const k = reg.kits.find((x) => x.id === id);
      if (!k) throw missing(reg.kits.map((x) => x.id));
      const built = !unbuilt(root, reg).includes(k.id);
      // Not built here (its four files are build output): its rules are still on disk, and farm_sync writes the rest.
      const path = built ? `${k.dir}/LANGUAGE.md` : `${k.dir}/RULES.md`;
      const language = doc(path);
      return { summary: `Language ${k.id}, recipe ${k.recipe}, in ${k.dir}.` + (built ? "" : " Not built here: this is its RULES.md; farm_sync writes tokens.css, components.css, specimen.html and LANGUAGE.md.") + cutNote(language.cut, path), data: { ...k, built, language_path: path, language: language.text, language_cut: language.cut, specimen: `${k.dir}/specimen.html`, ...(k.generated ? { rules_path: `${k.dir}/RULES.md` } : {}) } };
    }
    if (kind === "principle") {
      const [run, keepId] = id.split("/");
      const text = RUN_ID.test(run) ? read(`remix/${run}/contract.json`, 1e6) : null;
      const keep = text ? (JSON.parse(text).keep ?? []) as { id: string; principle: string; why: string; check: unknown }[] : [];
      const k = keep.find((x) => x.id === keepId);
      if (!k) throw new FarmError(`No principle "${id}".`, keep.length ? `Principles of ${run}: ${keep.map((x) => `${run}/${x.id}`).join(", ")}.` : "A principle id is <remix run>/<keep id>, e.g. 001-farm-home/one-hue. Call farm_search with kinds principle.");
      return { summary: `Principle ${id}: ${k.principle}`, data: { ...k, id, run, contract: `remix/${run}/contract.json` }, next: ["farm_component_new: build on it, with from: set to this id"] };
    }
    const dir = `remix/${id}`;
    const contract = RUN_ID.test(id) ? read(`${dir}/contract.json`, 1e6) : null;
    if (!contract) throw new FarmError(`No remix run "${id}".`, "Remix runs are the folders under remix/. Call farm_search with kind remix.");
    const c = JSON.parse(contract);
    const numbers = read(`${dir}/proof/numbers.json`, 1e7);
    const judgement = read(`${dir}/judgement.json`, 1e6);
    return {
      summary: `Remix run ${id}: ${(c.directions ?? []).length} directions from ${c.reference?.id ?? "a reference"}.`,
      data: {
        id, dir, subject: c.subject ?? null, reference: refOf(c.reference),
        keep: (c.keep ?? []).map((k: { id: string; principle: string; why: string }) => ({ id: k.id, principle: k.principle, why: k.why })),
        drop: c.drop ?? [], directions: (c.directions ?? []).map((d: { id: string }) => d.id),
        chosen: judgement ? JSON.parse(judgement).chosen ?? null : null,
        measured: Boolean(numbers), report: `${dir}/proof/report.md`, sheet: `${dir}/proof/sheet.png`,
      },
    };
  },
});
