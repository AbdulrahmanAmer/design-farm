/** Operations that only read the farm: what it holds, how a job is done, one item in full. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "zod/v4";
import { defineOp, FarmError, type Job, type Op } from "../ops.ts";
import { AXES, checkRegistry, loadRegistry, looks } from "../lib/registry.ts";
import { facetBlocks, indexImports } from "../lib/tokens.ts";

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
    const facets = Object.fromEntries(AXES.map((axis) => [axis, reg.facets[axis].length]));
    return {
      summary: `${reg.refs.length} references, ${looks(reg)} looks from ${AXES.map((a) => facets[a]).join(" x ")} facets, ${reg.components.length} components, ${reg.kits.length} languages; ${problems.length ? problems.length + " drift finding(s)" : "registry and files agree"}.`,
      data: {
        refs: reg.refs.length, facets, looks: looks(reg), recipes: Object.keys(reg.recipes).length,
        components: reg.components.length, languages: reg.kits.length,
        last_reference: last ? { id: last.id, title: last.title, harvested: last.harvested } : null,
        drift: problems,
      },
      next: problems.length ? ["farm_sync: regenerate what is derived from the registry and re-check"] : ["farm_guide: the steps for the job at hand", "farm_search: find an item by words"],
    };
  },
});

export const JOBS: Record<string, { job: Job; title: string }> = {
  unslop: { job: 1, title: "Fix AI slop in an existing screen" },
  component: { job: 2, title: "Make a new component on the farm's tokens" },
  harvest: { job: 3, title: "Turn a reference image into a full design language" },
  remix: { job: 4, title: "Produce a new design language from farmed designs" },
  knowledge: { job: 5, title: "Use what the farm knows to create a new component" },
};

export const guide = (ops: () => Op[]) =>
  defineOp({
    name: "guide",
    title: "Method for a job",
    description:
      "The farm's method for one of its five jobs, as numbered steps with the tool to call at each step, plus the list of tools that serve the job. Jobs: unslop (fix an AI-looking screen), component (new component), harvest (reference image to design language), remix (something new from farmed designs), knowledge (new component from what the farm knows). Read it before starting a job; it replaces the harvest, remix and unslop skill texts.",
    kind: "read",
    jobs: [1, 2, 3, 4, 5],
    input: z.strictObject({ job: z.enum(["unslop", "component", "harvest", "remix", "knowledge"]).describe("Which job") }),
    example: { job: "remix" },
    run({ job }, { root }) {
      const path = `guides/${job}.md`;
      if (!existsSync(join(root, path))) throw new FarmError(`${path} is missing.`, "Restore the guides/ folder from git.");
      const tools = ops().filter((op) => op.jobs.includes(JOBS[job].job) && (op.faces ?? ["mcp"]).includes("mcp"))
        .map((op) => ({ tool: "farm_" + op.name, kind: op.kind, purpose: op.title }));
      return { summary: `${JOBS[job].title}: ${path}.`, data: { job, title: JOBS[job].title, path, guide: readFileSync(join(root, path), "utf8"), tools } };
    },
  });

const KINDS = ["reference", "facet", "recipe", "component", "language", "remix"] as const;

export const get = defineOp({
  name: "get",
  title: "One item in full",
  description:
    "One item of the farm in full, with its file paths: a reference (registry entry and its notes.md), a facet (the roles it sets; id as axis/name, e.g. palette/ink), a recipe (its five facets), a component (entry and files; use farm_component_code for the source), a language (kit) or a remix run (contract, verdicts, proof paths). Use farm_search first when the id is not known.",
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
    if (kind === "reference") {
      const ref = reg.refs.find((r) => r.id === id) ?? reg.refs.find((r) => r.id.startsWith(id));
      if (!ref) throw missing(reg.refs.map((r) => r.id));
      const uses = {
        facets: AXES.flatMap((axis) => reg.facets[axis].filter((f) => f.ref === ref.id).map((f) => `${axis}/${f.id}`)),
        recipes: Object.keys(reg.recipes).filter((name) => reg.recipeRefs[name] === ref.id),
        components: reg.components.filter((c) => c.ref === ref.id).map((c) => c.name),
        languages: reg.kits.filter((k) => k.refs?.includes(ref.id)).map((k) => k.id),
      };
      return { summary: `Reference ${ref.id}: ${ref.title}.`, data: { ...ref, notes_path: `refs/${ref.id}/notes.md`, notes: read(`refs/${ref.id}/notes.md`), gave: uses } };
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
      return { summary: `Recipe ${id}: ${AXES.map((a) => recipe[a]).join(" · ")}.`, data: { id, ...recipe, ref: reg.recipeRefs[id] ?? null, url: `/stage?recipe=${id}` }, next: ["farm_tokens: the recipe's tokens as CSS or JSON"] };
    }
    if (kind === "component") {
      const c = reg.components.find((x) => x.name.toLowerCase() === id.toLowerCase());
      if (!c) throw missing(reg.components.map((x) => x.name));
      const css = c.file.replace(/\.tsx$/, ".css");
      const example = c.file.replace(/\.tsx$/, ".example.tsx");
      return {
        summary: `Component ${c.name} (${c.layer}) in ${c.file}.`,
        data: { ...c, css: existsSync(join(root, css)) ? css : null, example: existsSync(join(root, example)) ? example : null },
        next: ["farm_component_code: its source, to reuse or port"],
      };
    }
    if (kind === "language") {
      const k = reg.kits.find((x) => x.id === id);
      if (!k) throw missing(reg.kits.map((x) => x.id));
      return { summary: `Language ${k.id}, recipe ${k.recipe}, in ${k.dir}.`, data: { ...k, language_path: `${k.dir}/LANGUAGE.md`, language: read(`${k.dir}/LANGUAGE.md`), specimen: `${k.dir}/specimen.html` } };
    }
    const dir = `remix/${id}`;
    const contract = read(`${dir}/contract.json`, 1e6);
    if (!contract) throw new FarmError(`No remix run "${id}".`, "Remix runs are the folders under remix/. Call farm_search with kind remix.");
    const c = JSON.parse(contract);
    const numbers = read(`${dir}/proof/numbers.json`, 1e7);
    const judgement = read(`${dir}/judgement.json`, 1e6);
    return {
      summary: `Remix run ${id}: ${(c.directions ?? []).length} directions from ${c.reference?.id ?? "a reference"}.`,
      data: {
        id, dir, subject: c.subject ?? null, reference: c.reference?.id ?? null,
        keep: (c.keep ?? []).map((k: { id: string; principle: string; why: string }) => ({ id: k.id, principle: k.principle, why: k.why })),
        drop: c.drop ?? [], directions: (c.directions ?? []).map((d: { id: string }) => d.id),
        chosen: judgement ? JSON.parse(judgement).chosen ?? null : null,
        measured: Boolean(numbers), report: `${dir}/proof/report.md`, sheet: `${dir}/proof/sheet.png`,
      },
    };
  },
});
