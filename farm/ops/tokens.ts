import * as z from "../lib/schema.ts";
import { defineOp, type Op } from "../ops.ts";
import { AXES } from "../lib/registry.ts";
import { mixRoles, resolveMix, rootBlock } from "../lib/tokens.ts";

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
    "The --ds-* roles of one look, from a recipe and/or a mix of facets (palette, depth, shape, type, density; the first facet of an axis fills what is missing). format json returns { mix, roles } in cascade order (base.css, then palette, depth, shape, type, density, values as written); format css returns one standalone :root block for exactly that look. Use it to read the farm's values; an app takes a look into its house with farm_house_sync; farm_get gives one facet's own roles.",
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
      next: ["farm_contrast: the contrast of this look", "farm_house_sync: take a look into a project's house"],
    };
  },
});

export const tokenOps: Op[] = [tokens];
