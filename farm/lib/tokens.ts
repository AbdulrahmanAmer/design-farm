/**
 * The token files: which facet lives in which file, and what each sets.
 * A facet is a block `[data-<axis>="<id>"] { --ds-…: …; }` somewhere under tokens/facets/<axis>/.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { FarmError } from "../ops.ts";
import { AXES, loadRegistry, type Axis, type Registry } from "./registry.ts";

export type FacetBlock = { axis: Axis; id: string; file: string; roles: Record<string, string> };

const BLOCK = /\[data-(palette|depth|shape|type|density)="([a-z0-9-]+)"\]\s*\{([^{}]*)\}/g;
const ROLE = /(--ds-[a-z0-9-]+)\s*:\s*([^;]+);/g;
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Every facet block in one CSS text (a file may hold several). */
export function parseFacets(css: string, file: string): FacetBlock[] {
  const out: FacetBlock[] = [];
  for (const m of stripComments(css).matchAll(BLOCK)) {
    const roles: Record<string, string> = {};
    for (const r of m[3].matchAll(ROLE)) roles[r[1]] = r[2].trim().replace(/\s+/g, " ");
    const same = out.find((b) => b.axis === m[1] && b.id === m[2]);
    if (same) Object.assign(same.roles, roles);
    else out.push({ axis: m[1] as Axis, id: m[2], file, roles });
  }
  return out;
}

/** Every facet the token files define, in file order per axis. */
export function facetBlocks(root: string): FacetBlock[] {
  return AXES.flatMap((axis) => {
    const dir = join(root, "tokens", "facets", axis);
    let files: string[] = [];
    try { files = readdirSync(dir).filter((f) => f.endsWith(".css")).sort(); } catch { /* an axis without files */ }
    return files.flatMap((f) => parseFacets(readFileSync(join(dir, f), "utf8"), `tokens/facets/${axis}/${f}`));
  });
}

/** The files tokens/index.css imports, in its order. */
export function indexImports(root: string): string[] {
  const css = readFileSync(join(root, "tokens", "index.css"), "utf8");
  return [...stripComments(css).matchAll(/@import\s+"\.\/([^"]+)"/g)].map((m) => "tokens/" + m[1]);
}

export type Mix = Record<Axis, string>;

/** The roles tokens/base.css sets on :root, as written. */
export function baseRoles(root: string): Record<string, string> {
  const css = stripComments(readFileSync(join(root, "tokens", "base.css"), "utf8"));
  const roles: Record<string, string> = {};
  for (const block of css.matchAll(/(?:^|\n):root\s*\{([^{}]*)\}/g))
    for (const r of block[1].matchAll(ROLE)) roles[r[1]] = r[2].trim().replace(/\s+/g, " ");
  return roles;
}

/**
 * The roles of one look in cascade order: base.css, then palette, depth, shape, type, density, each overriding
 * the one before. Throws with the known ids when a facet of the mix does not exist.
 */
export function mixRoles(root: string, mix: Mix): Record<string, string> {
  const blocks = facetBlocks(root);
  const roles = baseRoles(root);
  for (const axis of AXES) {
    const block = blocks.find((b) => b.axis === axis && b.id === mix[axis]);
    if (!block) throw new FarmError(`No ${axis} facet "${mix[axis]}".`, `Known ${axis} facets: ${blocks.filter((b) => b.axis === axis).map((b) => b.id).join(", ")}.`);
    Object.assign(roles, block.roles);
  }
  return roles;
}

/** A recipe, then a partial mix on top, then the first facet of each axis for what is still missing. */
export function resolveMix(root: string, recipe?: string, mix: Partial<Mix> = {}): Mix {
  const reg = loadRegistry(root);
  let base: Partial<Mix> = {};
  if (recipe) {
    if (!reg.recipes[recipe]) throw new FarmError(`No recipe "${recipe}".`, `Known recipes: ${Object.keys(reg.recipes).join(", ")}.`);
    base = reg.recipes[recipe];
  }
  return Object.fromEntries(AXES.map((axis) => [axis, mix[axis] ?? base[axis] ?? reg.facets[axis][0]?.id])) as Mix;
}

/** One standalone :root block for a set of roles. */
export const rootBlock = (roles: Record<string, string>): string =>
  `:root {\n${Object.entries(roles).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`;

/** A CSS file with its relative @import "..."; lines replaced by the files they name. */
function inlineImports(file: string, seen = new Set<string>()): string {
  const abs = resolve(file);
  if (seen.has(abs)) return "";
  seen.add(abs);
  return readFileSync(abs, "utf8").replace(/@import\s+"([^"]+)";/g, (_, rel: string) => inlineImports(resolve(dirname(abs), rel), seen));
}

/**
 * The Google Fonts css2 URL for every type facet that declares `fonts`, or null when none does. A family is
 * named once, in the order it first appears, with every weight any facet asks of it.
 */
export function fontsUrl(reg: Registry): string | null {
  const weights = new Map<string, Set<number>>();
  for (const facet of reg.facets.type ?? []) {
    for (const part of (facet.fonts ?? "").split("&").filter(Boolean)) {
      const [, family, list = ""] = /^family=([^:]+)(?::wght@(.*))?$/.exec(part) ?? [];
      if (!family) continue;
      const set = weights.get(family) ?? weights.set(family, new Set()).get(family)!;
      for (const w of list.split(";").filter(Boolean)) set.add(Number(w));
    }
  }
  if (!weights.size) return null;
  const families = [...weights].map(([family, set]) => `family=${family}${set.size ? ":wght@" + [...set].sort((a, b) => a - b).join(";") : ""}`);
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}

/** The @import line that loads those fonts (it must stay first in a stylesheet). */
export const fontsImport = (root: string): string => `@import url("${fontsUrl(loadRegistry(root))}");`;

/** The short commit the tokens were exported at, "unknown" when the folder has no .git directory. */
function shortSha(root: string): string {
  try {
    const head = readFileSync(join(root, ".git", "HEAD"), "utf8").trim();
    const ref = head.startsWith("ref:") ? readFileSync(join(root, ".git", head.slice(5)), "utf8").trim() : head;
    return ref.slice(0, 7);
  } catch {
    return "unknown";
  }
}

export type ExportOptions = { fonts?: boolean; dark?: string; strip?: boolean };

/**
 * Every token file flattened into one self-contained stylesheet for projects that cannot import the farm.
 * All facets stay, so data-palette / data-depth / data-shape / data-type / data-density still remix the page.
 * `dark` also applies that palette when the page asks for dark without choosing one.
 */
export function exportTokensCss(root: string, { fonts, dark, strip }: ExportOptions = {}): string {
  let css = inlineImports(join(root, "tokens", "index.css"));
  if (strip) css = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n{3,}/g, "\n\n");
  if (dark) {
    const m = css.match(new RegExp(`\\[data-palette="${dark.replace(/[^a-z0-9-]/gi, "")}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`));
    if (!m) throw new FarmError(`Palette "${dark}" is not in the tokens.`, `Known palettes: ${facetBlocks(root).filter((b) => b.axis === "palette").map((b) => b.id).join(", ")}.`);
    const body = m[1];
    css +=
      `\n/* --dark ${dark}: dark mode without choosing a palette */\n` +
      `:root[data-theme="dark"]:not([data-palette]) {${body}\n}\n` +
      `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]):not([data-palette]) {${body}\n  }\n}\n`;
  }
  return (
    (fonts ? fontsImport(root) + "\n" : "") +
    `/* design-farm tokens @ ${shortSha(root)} — generated by farm tokens_export; do not edit by hand */\n` +
    css.trim() +
    "\n"
  );
}
