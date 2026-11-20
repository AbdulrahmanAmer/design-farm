/**
 * What is derived from the registry: tokens/index.css (the import list) and the Google Fonts <link> in
 * studio/index.html and studio/stage.html. One function renders each; syncFiles() writes them (or only reports, with check).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { AXES, loadRegistry, type Registry } from "./registry.ts";
import { facetBlocks, fontsUrl } from "./tokens.ts";

export const INDEX_HEADER = "/* design-farm tokens. Order matters: depth may override palette surfaces. */";
/** The two pages that carry the fonts, each between <!-- farm:fonts … --> and <!-- /farm:fonts -->. */
export const FONT_PAGES = ["studio/index.html", "studio/stage.html"];
const FONTS_BLOCK = /^([ \t]*)(<!-- farm:fonts[^>]*-->)[\s\S]*?<!-- \/farm:fonts -->/m;

/** tokens/index.css: base.css, then each facet file once, per axis in AXES order and in registry order. */
export function renderIndex(root: string, reg: Registry): string {
  const blocks = facetBlocks(root);
  const files: string[] = [];
  for (const axis of AXES) {
    for (const f of reg.facets[axis] ?? []) {
      const file = blocks.find((b) => b.axis === axis && b.id === f.id)?.file;
      if (file && !files.includes(file)) files.push(file);
    }
  }
  const lines = [INDEX_HEADER, '@import "./base.css";', ...files.map((f) => `@import "./${f.replace(/^tokens\//, "")}";`)];
  return lines.join("\n") + "\n";
}


/** A page with what sits between its font markers rebuilt: preconnects and one stylesheet, or nothing when no facet has fonts. A page without markers is returned unchanged. */
export function renderFontsPage(html: string, reg: Registry): string {
  const url = fontsUrl(reg);
  return html.replace(FONTS_BLOCK, (_all, indent: string, open: string) => {
    const lines = url
      ? [
          '<link rel="preconnect" href="https://fonts.googleapis.com" />',
          '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
          `<link rel="stylesheet" href="${url}" />`,
        ]
      : [];
    return [indent + open, ...lines.map((l) => indent + l), indent + "<!-- /farm:fonts -->"].join("\n");
  });
}

export type SyncResult = { regenerated: string[]; written: boolean };

/** Regenerate the derived files. With check, nothing is written and `regenerated` lists what would change. */
export function syncFiles(root: string, opts: { check?: boolean } = {}): SyncResult {
  const reg = loadRegistry(root);
  const wanted: [string, string][] = [["tokens/index.css", renderIndex(root, reg)]];
  for (const page of FONT_PAGES) {
    if (existsSync(join(root, page))) wanted.push([page, renderFontsPage(readFileSync(join(root, page), "utf8"), reg)]);
  }
  const regenerated: string[] = [];
  for (const [path, text] of wanted) {
    const now = existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : null;
    if (now === text) continue;
    regenerated.push(path);
    if (!opts.check) writeFileSync(join(root, path), text);
  }
  return { regenerated, written: !opts.check };
}
