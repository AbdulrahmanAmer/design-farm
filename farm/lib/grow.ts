/**
 * What the write operations share: reading facet blocks with their comments, the roles the farm already
 * knows, and adding a recipe to the registry. recipeNotes is a registry key the Registry type does not have yet.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { FarmError } from "../ops.ts";
import { AXES, type Axis, type Recipe, type Registry } from "./registry.ts";
import { facetBlocks } from "./tokens.ts";

export type RecipeNote = { remix?: string; note?: string; status?: string };
export type GrowRegistry = Registry & { recipeNotes?: Record<string, RecipeNote> };

export const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const STATUSES = ["candidate", "picked"] as const;

/** Today as YYYY-MM-DD in local time. */
export const today = (): string => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** A path the caller gave: absolute, or relative to the farm root (never to the process folder). */
export const abs = (root: string, p: string): string => resolve(root, p);

export type RawBlock = { axis: Axis; id: string; /** the block with the comment right above it */ text: string; roles: string[] };

const mask = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => " ".repeat(m.length));

/** Every facet block of a CSS text as written, each with the one comment directly above it. */
export function rawBlocks(css: string): RawBlock[] {
  const out: RawBlock[] = [];
  const re = /\[data-(palette|depth|shape|type|density)="([a-z0-9-]+)"\]\s*\{[^{}]*\}/g;
  for (const m of mask(css).matchAll(re)) {
    const start = m.index!;
    const before = css.slice(0, start);
    const open = before.lastIndexOf("/*");
    const comment = open >= 0 && /^\/\*(?:(?!\*\/)[\s\S])*\*\/\s*$/.test(before.slice(open)) ? before.slice(open) : "";
    const block = css.slice(start, start + m[0].length);
    out.push({ axis: m[1] as Axis, id: m[2], text: comment + block, roles: [...new Set([...block.matchAll(/(--ds-[a-z0-9-]+)\s*:/g)].map((r) => r[1]))] });
  }
  return out;
}

/** Every role any token file already sets (base.css and all facet files). */
export function knownRoles(root: string): Set<string> {
  const known = new Set<string>();
  const add = (css: string) => { for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--ds-[a-z0-9-]+)\s*:/g)) known.add(m[1]); };
  add(readFileSync(join(root, "tokens", "base.css"), "utf8"));
  for (const axis of AXES) {
    const dir = join(root, "tokens", "facets", axis);
    let files: string[] = [];
    try { files = readdirSync(dir).filter((f) => f.endsWith(".css")); } catch { /* an axis without files */ }
    for (const f of files) add(readFileSync(join(dir, f), "utf8"));
  }
  return known;
}

/** True when two role maps hold the same roles with the same values. */
export const sameRoles = (a: Record<string, string>, b: Record<string, string>): boolean => {
  const ka = Object.keys(a).sort();
  return JSON.stringify(ka) === JSON.stringify(Object.keys(b).sort()) && ka.every((k) => a[k] === b[k]);
};

/** The block of an existing facet, as the token files define it (null when no file defines it). */
export const existingBlock = (root: string, axis: string, id: string) => facetBlocks(root).find((b) => b.axis === axis && b.id === id) ?? null;

export const facetIds = (reg: Registry, axis: Axis): string[] => (reg.facets[axis] ?? []).map((f) => f.id);

const list = (ids: string[]) => ids.slice(0, 60).join(", ") + (ids.length > 60 ? ", …" : "");

/** Put recipeNotes right after recipeRefs the first time, so the registry diff stays small. */
export function notesOf(reg: GrowRegistry): Record<string, RecipeNote> {
  if (reg.recipeNotes) return reg.recipeNotes;
  const entries = Object.entries(reg).filter(([k]) => k !== "recipeNotes");
  const at = entries.findIndex(([k]) => k === "recipeRefs") + 1;
  entries.splice(at || entries.length, 0, ["recipeNotes", {}]);
  for (const k of Object.keys(reg)) delete (reg as Record<string, unknown>)[k];
  Object.assign(reg, Object.fromEntries(entries));
  return reg.recipeNotes!;
}

export type RecipeSpec = Recipe & { name: string; ref?: string; remix?: string; note?: string; status?: string };

/**
 * Add a recipe to the registry in memory. "added", "same" (already there with the same five facets: nothing
 * changes except a candidate becoming picked, which reports "updated"), or a FarmError.
 */
export function addRecipe(reg: GrowRegistry, spec: RecipeSpec): "added" | "same" | "updated" {
  for (const axis of AXES) {
    const ids = facetIds(reg, axis);
    if (!ids.includes(spec[axis])) throw new FarmError(`${axis} "${spec[axis]}" is not a facet.`, `Valid ${axis} ids: ${list(ids)}. A new one comes in with farm_facet_add.`);
  }
  const mix = Object.fromEntries(AXES.map((a) => [a, spec[a]])) as Recipe;
  const meta: RecipeNote = {};
  if (spec.remix) meta.remix = spec.remix;
  if (spec.note) meta.note = spec.note;
  if (spec.status) meta.status = spec.status;
  const old = reg.recipes[spec.name];
  if (old) {
    if (!AXES.every((a) => old[a] === mix[a])) throw new FarmError(`Recipe "${spec.name}" already exists with other facets (${AXES.map((a) => old[a]).join(" · ")}).`, "Use a new name: a recipe is never overwritten.");
    const cur = reg.recipeNotes?.[spec.name];
    if (spec.status === "picked" && cur?.status === "candidate") {
      cur.status = "picked";
      return "updated";
    }
    return "same";
  }
  reg.recipes[spec.name] = mix;
  if (spec.ref) reg.recipeRefs[spec.name] = spec.ref;
  if (Object.keys(meta).length) notesOf(reg)[spec.name] = meta;
  return "added";
}

/**
 * Append role defaults inside the :root block that ends tokens/base.css, under one comment line per remix run
 * (a second direction of the same run adds its roles under the same line).
 */
export function addBaseRoles(root: string, run: string, defaults: Record<string, string>): void {
  const path = join(root, "tokens", "base.css");
  const css = readFileSync(path, "utf8");
  const note = `/* ---- Roles banked from remix ${run} (the value when a facet says nothing) ---- */`;
  const lines = Object.entries(defaults).map(([k, v]) => `  ${k}: ${v};\n`).join("");
  let next: string;
  if (css.includes(note)) {
    next = css.replace(note + "\n", note + "\n" + lines);
  } else {
    const end = css.lastIndexOf("}");
    if (end < 0 || css.slice(end + 1).trim() !== "") throw new FarmError("tokens/base.css does not end with a closing brace.", "Add the roles to :root in tokens/base.css by hand.");
    next = `${css.slice(0, end).replace(/\s+$/, "")}\n\n  ${note}\n${lines}}\n`;
  }
  writeFileSync(path, next);
}

/** A reference id that must exist, or a FarmError that lists the ones that do. */
/** What the farm took from a reference: facets (by ref or blend), recipes, components and languages. Empty means not harvested. */
export function harvestedFrom(reg: Registry, ref: string): string[] {
  const out: string[] = [];
  for (const axis of AXES) for (const f of reg.facets[axis] ?? []) if (f.ref === ref || (Array.isArray(f.blend) && f.blend.includes(ref))) out.push(`${axis}/${f.id}`);
  for (const [name, r] of Object.entries(reg.recipeRefs ?? {})) if (r === ref) out.push(`recipe ${name}`);
  for (const c of reg.components ?? []) if ((c as { ref?: string }).ref === ref) out.push(`component ${c.name}`);
  for (const k of reg.kits ?? []) if (k.refs?.includes(ref)) out.push(`language ${k.id}`);
  return out;
}

export function needRef(reg: Registry, ref: string | undefined): void {
  if (ref && !reg.refs.some((r) => r.id === ref)) throw new FarmError(`No reference "${ref}".`, `Known: ${list(reg.refs.map((r) => r.id))}. A new one comes in with farm_ref_add.`);
}
