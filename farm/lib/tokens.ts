/**
 * The token files: which facet lives in which file, and what each sets.
 * A facet is a block `[data-<axis>="<id>"] { --ds-…: …; }` somewhere under tokens/facets/<axis>/.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AXES, type Axis } from "./registry.ts";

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
