/** registry_merge (CLI only): the union of two registry.json files by id, for work that grew in two worktrees. */
import { existsSync, readFileSync } from "node:fs";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { abs, notesOf, type GrowRegistry } from "../lib/grow.ts";
import { AXES, loadRegistry, saveRegistry } from "../lib/registry.ts";
import { drift } from "./read.ts";

type Item = Record<string, unknown>;
export type Conflict = { kind: string; id: string; ours: unknown; theirs: unknown };

/** The same value whatever the key order. */
const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));

/** Union of two lists by a key: ours keeps its order, theirs' new ones are appended. */
function unionList(kind: string, ours: Item[], theirs: Item[], key: (x: Item) => string, prefer: string | undefined, added: string[], conflicts: Conflict[]): void {
  for (const t of theirs) {
    const id = key(t);
    const at = ours.findIndex((o) => key(o) === id);
    if (at < 0) { ours.push(t); added.push(id); continue; }
    if (canon(ours[at]) === canon(t)) continue;
    conflicts.push({ kind, id, ours: ours[at], theirs: t });
    if (prefer === "theirs") ours[at] = t;
  }
}

/** Union of two id-keyed maps; same handling. */
function unionMap(kind: string, ours: Record<string, unknown>, theirs: Record<string, unknown>, prefer: string | undefined, added: string[], conflicts: Conflict[]): void {
  for (const [id, t] of Object.entries(theirs)) {
    if (!(id in ours)) { ours[id] = t; added.push(id); continue; }
    if (canon(ours[id]) === canon(t)) continue;
    conflicts.push({ kind, id, ours: ours[id], theirs: t });
    if (prefer === "theirs") ours[id] = t;
  }
}

export const registryMerge = defineOp({
  name: "registry_merge",
  title: "Merge another registry.json",
  description:
    "Merges another registry.json (for example another worktree's) into this farm's: union by id of references, facets per axis, recipes, recipe references and notes, roles, components (by name) and languages. Ours keeps its order, new items are appended in the other's order. The same id with different content is a conflict: without prefer nothing is written and every conflict is listed; with prefer ours or theirs that side wins. It merges the list only; facet CSS, notes and images travel by git or by hand. Ends with the drift findings.",
  kind: "write",
  overwrites: true,
  jobs: [3, 4],
  faces: ["cli"],
  input: z.strictObject({
    other: z.string().min(1).describe("Path of the other registry.json; absolute, or relative to the farm root"),
    prefer: z.enum(["ours", "theirs"]).optional().describe("Which side wins on a conflict"),
  }),
  example: { other: "registry.json" },
  run({ other, prefer }, { root }) {
    const path = abs(root, other);
    if (!existsSync(path)) throw new FarmError(`${other} does not exist.`, "Pass the path of the other worktree's registry.json.");
    let theirs: GrowRegistry;
    try { theirs = JSON.parse(readFileSync(path, "utf8")); } catch { throw new FarmError(`${other} is not valid JSON.`, "Pass a registry.json file."); }
    if (!Array.isArray(theirs.refs) || !theirs.facets || !Array.isArray(theirs.components)) throw new FarmError(`${other} does not look like a farm registry (refs, facets or components missing).`, "Pass a registry.json file.");
    const ours = loadRegistry(root) as GrowRegistry;
    const added: Record<string, string[]> = { refs: [], facets: [], recipes: [], recipeRefs: [], recipeNotes: [], roles: [], components: [], kits: [] };
    const conflicts: Conflict[] = [];
    unionList("ref", ours.refs as unknown as Item[], theirs.refs as unknown as Item[], (x) => x.id as string, prefer, added.refs, conflicts);
    for (const axis of AXES) {
      const list: string[] = [];
      unionList(`facet:${axis}`, ours.facets[axis] as unknown as Item[], (theirs.facets[axis] ?? []) as unknown as Item[], (x) => x.id as string, prefer, list, conflicts);
      added.facets.push(...list.map((id) => `${axis}/${id}`));
    }
    unionMap("recipe", ours.recipes, theirs.recipes ?? {}, prefer, added.recipes, conflicts);
    unionMap("recipeRef", ours.recipeRefs, theirs.recipeRefs ?? {}, prefer, added.recipeRefs, conflicts);
    if (theirs.recipeNotes && Object.keys(theirs.recipeNotes).length) {
      unionMap("recipeNote", notesOf(ours), theirs.recipeNotes, prefer, added.recipeNotes, conflicts);
    }
    unionList("role", ours.roles as unknown as Item[], (theirs.roles ?? []) as unknown as Item[], (x) => x.id as string, prefer, added.roles, conflicts);
    unionList("component", ours.components as unknown as Item[], theirs.components as unknown as Item[], (x) => x.name as string, prefer, added.components, conflicts);
    unionList("kit", ours.kits as unknown as Item[], (theirs.kits ?? []) as unknown as Item[], (x) => x.id as string, prefer, added.kits, conflicts);

    const count = Object.values(added).reduce((n, l) => n + l.length, 0);
    const next = ["Carry the files of what came in (facet CSS under tokens/facets/, refs/ notes, components under ui/, kits, remix runs) by git or by hand", "farm_sync: regenerate tokens/index.css once the files are in place"];
    if (conflicts.length && !prefer) {
      return {
        summary: `Nothing written: ${conflicts.length} conflict(s), the same id with different content (${[...new Set(conflicts.map((c) => c.kind + " " + c.id))].slice(0, 6).join(", ")}).`,
        data: { added: Object.fromEntries(Object.keys(added).map((k) => [k, []])), conflicts, drift: drift(root) },
        changed: [],
        next: ['Call again with prefer "ours" or "theirs", or reconcile the two registries by hand'],
      };
    }
    const changed = count || (conflicts.length && prefer === "theirs") ? [saveRegistry(root, ours)] : [];
    const problems = drift(root);
    return {
      summary: `${changed.length ? `Merged ${count} new item(s)${conflicts.length ? `, ${conflicts.length} conflict(s) settled for ${prefer}` : ""}` : "Nothing to merge"}; ${problems.length} drift finding(s).`,
      data: { added, conflicts, drift: problems },
      changed,
      next: changed.length ? next : [],
    };
  },
});

export const mergeOps: Op[] = [registryMerge];
