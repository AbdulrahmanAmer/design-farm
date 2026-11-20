/**
 * registry.json: the only list of what the farm holds. Read it here, write it here.
 * The writer keeps the file's order and its two-space layout, so a change shows as a small diff.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FarmError } from "../ops.ts";

export const AXES = ["palette", "depth", "shape", "type", "density"] as const;
export type Axis = (typeof AXES)[number];
export type Recipe = Record<Axis, string>;

export type Ref = { id: string; title: string; file: string; origin: string; harvested: string; state?: string; role?: string };
export type Facet = {
  id: string; ref?: string; derived?: boolean; blend?: unknown; note?: string;
  /** The remix run a facet was banked from, and whether the owner has picked it ("candidate" | "picked"). */
  remix?: string; status?: string;
  /** Type facets: the Google Fonts css2 query for the web fonts it needs, e.g. "family=Manrope:wght@400;500;600;700". */
  fonts?: string;
};
export type Component = {
  name: string; file: string; layer: string; ref?: string; variants?: string[]; variantRefs?: Record<string, string>;
  /** Key props, and the block of the reference it was first seen as. */
  note?: string;
  from?: string[]; status?: string;
};
/** A language. generated: built by farm_language_build from recipe (and dark, title, components); its files are build output. Otherwise made by hand. */
export type Kit = { id: string; dir: string; recipe: string; note?: string; refs?: string[]; generated?: boolean; dark?: string; title?: string; components?: string[] };
export type Registry = {
  $comment?: string;
  refs: Ref[];
  facets: Record<Axis, Facet[]>;
  recipes: Record<string, Recipe>;
  recipeRefs: Record<string, string>;
  /** What else is known about a recipe: the remix run it came from, a note, candidate or picked. */
  recipeNotes?: Record<string, { remix?: string; note?: string; status?: string }>;
  roles: { id: string; axis: string; ref?: string; remix?: string; note?: string }[];
  components: Component[];
  kits: Kit[];
};

const file = (root: string) => join(root, "registry.json");

export function loadRegistry(root: string): Registry {
  let text: string;
  try {
    text = readFileSync(file(root), "utf8");
  } catch {
    throw new FarmError(`No registry.json in ${root}.`, "Point FARM_ROOT at the design-farm folder, or run the command from inside it.");
  }
  const reg = JSON.parse(text) as Registry;
  reg.kits ??= [];
  reg.recipeRefs ??= {};
  return reg;
}

/** Write the whole registry in one step (a temp file, then a rename), so a reader never sees half a file. */
export function saveRegistry(root: string, reg: Registry): string {
  const problems = checkRegistry(reg);
  if (problems.length) throw new FarmError(`The registry would be invalid: ${problems.join("; ")}.`, "Nothing was written. Fix the input and call again.");
  const tmp = file(root) + ".tmp";
  writeFileSync(tmp, JSON.stringify(reg, null, 2) + "\n");
  renameSync(tmp, file(root));
  return "registry.json";
}

/** What must hold inside the registry itself (files are checked by farm_status). */
export function checkRegistry(reg: Registry): string[] {
  const out: string[] = [];
  const dup = (kind: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) seen.has(id) ? out.push(`${kind} "${id}" is listed twice`) : seen.add(id);
  };
  dup("reference", reg.refs.map((r) => r.id));
  for (const axis of AXES) dup(`${axis} facet`, (reg.facets[axis] ?? []).map((f) => f.id));
  dup("component", reg.components.map((c) => c.name));
  dup("kit", reg.kits.map((k) => k.id));
  for (const [name, recipe] of Object.entries(reg.recipes))
    for (const axis of AXES)
      if (!(reg.facets[axis] ?? []).some((f) => f.id === recipe[axis])) out.push(`recipe "${name}" names ${axis} "${recipe[axis]}", which is not a facet`);
  return out;
}

/** A component's CSS file and its example file: beside its source, the example under the component's own name. */
export const cssPathOf = (c: Component): string => c.file.replace(/\.tsx$/, ".css");
export const examplePathOf = (c: Component): string => c.file.replace(/[^/]+\.tsx$/, c.name + ".example.tsx");

/** How many looks the facets multiply to. */
export const looks = (reg: Registry): number => AXES.reduce((n, axis) => n * (reg.facets[axis]?.length ?? 1), 1);

/**
 * The files of a built language are build output: written from the registry, tokens/ and ui/, named in the kit's
 * own .gitignore, and written again by farm_sync wherever they are missing or stale. What is kept (and committed)
 * is the registry entry and RULES.md, the one part a person or an agent writes.
 */
export const BUILT = ["tokens.css", "components.css", "specimen.html", "LANGUAGE.md"] as const;

/** The built languages whose files are missing here (a fresh clone has none of them). */
export function unbuilt(root: string, reg: Registry): string[] {
  return reg.kits.filter((k) => k.generated && BUILT.some((f) => !existsSync(join(root, k.dir, f)))).map((k) => k.id);
}
