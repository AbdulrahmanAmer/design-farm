/** The token operations: a look's roles as JSON or CSS, and the flat CSS file for projects that cannot import the farm. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { AXES } from "../lib/registry.ts";
import { exportTokensCss, mixRoles, resolveMix, rootBlock } from "../lib/tokens.ts";
import { shown } from "../lib/lint.ts";

const mixShape = z.strictObject({
  palette: z.string().optional(),
  depth: z.string().optional(),
  shape: z.string().optional(),
  type: z.string().optional(),
  density: z.string().optional(),
});

export const tokens = defineOp({
  name: "tokens",
  title: "Tokens of a look",
  description:
    "The --ds-* roles of one look, from a recipe and/or a mix of facets (palette, depth, shape, type, density; the first facet of an axis fills what is missing). format json returns { mix, roles } in cascade order (base.css, then palette, depth, shape, type, density, values as written); format css returns one standalone :root block for exactly that look. Use it to build on the farm's values; use farm_tokens_export for the whole token set as a file, farm_get for one facet's own roles.",
  kind: "read",
  jobs: [2, 3, 4, 5],
  input: z.strictObject({
    recipe: z.string().optional().describe('A recipe name, e.g. "quiet-ink"'),
    mix: mixShape.optional().describe("Facets to put on top of the recipe, by axis"),
    format: z.enum(["json", "css"]).default("json").describe("json: roles as an object; css: a :root block"),
  }),
  example: { recipe: "quiet-ink" },
  run({ recipe, mix, format }, { root }) {
    const look = resolveMix(root, recipe, mix);
    const roles = mixRoles(root, look);
    const n = Object.keys(roles).length;
    return {
      summary: `${n} roles for ${AXES.map((a) => look[a]).join(" · ")} as ${format}.`,
      data: format === "css" ? { mix: look, css: rootBlock(roles) } : { mix: look, roles },
      next: ["farm_contrast: the contrast of this look", "farm_tokens_export: every facet as one CSS file for another project"],
    };
  },
});

const HEADER = "design-farm tokens @";

export const tokensExport = defineOp({
  name: "tokens_export",
  title: "Export tokens as one CSS file",
  description:
    "Write every token file flattened into one self-contained CSS file for a project that cannot import the farm (static HTML, another stack). All facets stay, so data-palette, data-depth, data-shape, data-type and data-density still remix the page at runtime. fonts adds the Google Fonts @import (from the type facets' fonts in the registry), dark sets a palette for dark mode without choosing one, strip drops comments. Writes only `out`; it replaces an earlier export of its own and refuses any other file. Use farm_tokens to read the roles of one look instead.",
  kind: "write",
  overwrites: true,
  jobs: [3, 4],
  input: z.strictObject({
    out: z.string().min(1).describe("File to write, absolute or relative to the farm root"),
    fonts: z.boolean().optional().describe("Prepend the web fonts @import (must stay first in a stylesheet)"),
    dark: z.string().optional().describe('A palette id to use for dark mode, e.g. "violet-night"'),
    strip: z.boolean().optional().describe("Drop comments"),
  }),
  example: { out: "exports/tokens.css", fonts: true },
  run({ out, fonts, dark, strip }, { root }) {
    const abs = isAbsolute(out) ? out : resolve(root, out);
    const css = exportTokensCss(root, { fonts, dark, strip });
    const inside = shown(root, abs);
    const where = isAbsolute(inside) ? out : inside; // as given when outside the root
    if (existsSync(abs)) {
      const old = readFileSync(abs, "utf8");
      if (old === css) return { summary: `${where} already holds this export; nothing written.`, changed: [] };
      if (!old.includes(HEADER)) throw new FarmError(`${where} exists and is not a farm export.`, "Choose another out path, or remove the file yourself if it is yours to replace.");
    }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, css, "utf8");
    return { summary: `Wrote ${where} (${css.length} characters, ${css.split("\n").length} lines).`, changed: [where], next: ["farm_tokens: the roles of one look, as JSON"] };
  },
});

export const tokenOps: Op[] = [tokens, tokensExport];
