/**
 * Operations through which the farm grows: sync, a recipe, a facet, a reference. Component scaffolds,
 * remix runs and the registry merge are in component.ts, remix.ts and merge.ts; this file assembles the list.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { abs, addRecipe, existingBlock, ID, knownRoles, needRef, rawBlocks, sameRoles, today, type GrowRegistry } from "../lib/grow.ts";
import { contrastOf } from "../lib/lint.ts";
import { AXES, loadRegistry, saveRegistry, type Facet } from "../lib/registry.ts";
import { syncFiles } from "../lib/sync.ts";
import { parseFacets } from "../lib/tokens.ts";
import { componentOps } from "./component.ts";
import { mergeOps } from "./merge.ts";
import { remixOps } from "./remix.ts";
import { drift } from "./read.ts";

const status = z.enum(["candidate", "picked"]).optional().describe('"candidate" until the owner picks it, then "picked"');

export const sync = defineOp({
  name: "sync",
  title: "Regenerate derived files",
  description:
    "Regenerates what is derived from registry.json: tokens/index.css (one @import per facet file, in axis and registry order), the Google Fonts link in studio/index.html and studio/stage.html (from the fonts field of the type facets), and the built files of every language made by farm_language_build that are missing or stale (they are build output and are not committed: a fresh copy of the farm has none until this runs). Returns the drift findings before and after, and the files regenerated. With check true it writes nothing and only reports what would change. Facet, remix and merge operations call it themselves; call it after editing registry.json or a facet file by hand.",
  kind: "write",
  overwrites: true,
  jobs: [3, 4],
  input: z.strictObject({ check: z.boolean().optional().describe("Report what would change; write nothing") }),
  example: {},
  async run({ check }, { root }) {
    const before = drift(root);
    const { regenerated } = syncFiles(root, { check });
    const languages = await (await import("./language.ts")).buildLanguages(root, { check });
    regenerated.push(...languages.flatMap((l) => l.files));
    const after = check ? before : drift(root);
    const none = regenerated.length === 0;
    return {
      summary: check
        ? `${none ? "Derived files are in sync" : `Would regenerate ${regenerated.join(", ")}`}; nothing written. ${before.length} drift finding(s).`
        : `${none ? "Derived files already in sync" : `Regenerated ${regenerated.join(", ")}`}; drift ${before.length} before, ${after.length} after.`,
      data: { drift_before: before, drift_after: after, regenerated, languages: languages.map((l) => l.id) },
      changed: check ? [] : regenerated,
      next: after.length ? ["farm_status: the drift findings that sync cannot fix by itself"] : [],
    };
  },
});

export const recipeAdd = defineOp({
  name: "recipe_add",
  title: "Name a mix of facets",
  description:
    "Adds a named recipe (one facet of each axis: palette, depth, shape, type, density) to the registry. Every facet id must exist; the error lists the valid ids of the axis. A name is never overwritten; the same call again changes nothing. Optional ref, remix, note and status (candidate or picked) are recorded with it. Use farm_facet_add first when a facet is new; farm_remix_bank adds the recipe of a remix direction itself.",
  kind: "write",
  jobs: [3, 4],
  input: z.strictObject({
    name: z.string().regex(ID).describe("New recipe name, lowercase with hyphens"),
    palette: z.string(), depth: z.string(), shape: z.string(), type: z.string(), density: z.string(),
    ref: z.string().optional().describe("Reference id the recipe comes from"),
    remix: z.string().optional().describe("Remix run id, when it came from one"),
    note: z.string().optional(),
    status,
  }),
  example: { name: "example-mix", palette: "ink", depth: "flat", shape: "crisp", type: "urbanist", density: "comfortable" },
  run(input, { root }) {
    const reg = loadRegistry(root) as GrowRegistry;
    needRef(reg, input.ref);
    const done = addRecipe(reg, input);
    if (done === "same") return { summary: `Recipe "${input.name}" is already there with these facets; nothing changed.`, data: { name: input.name }, changed: [] };
    return {
      summary: `${done === "added" ? "Added" : "Updated"} recipe "${input.name}": ${AXES.map((a) => input[a]).join(" · ")}.`,
      data: { name: input.name, facets: Object.fromEntries(AXES.map((a) => [a, input[a]])) },
      changed: [saveRegistry(root, reg)],
      next: ["farm_render: see the recipe on a page (?recipe=" + input.name + ")"],
    };
  },
});

const pairText = (p: { text: string; ground: string; ratio: number | null; min: number }) => `${p.text} on ${p.ground} is ${p.ratio} (needs ${p.min})`;

export const facetAdd = defineOp({
  name: "facet_add",
  title: "Add a facet to an axis",
  description:
    "Checks a CSS file you wrote that holds the block [data-<axis>=\"<id>\"] { --ds-…: …; }, then copies it to tokens/facets/<axis>/<id>.css, registers the facet and regenerates tokens/index.css. Refuses with a hint when the id exists, the block is missing, a palette lacks roles that violet sets, a depth lacks roles that lifted sets, or a palette fails a must contrast pair (the pairs are listed). Returns the contrast pairs and new_roles (roles no other file sets: give them a default in tokens/base.css). Use farm_remix_bank for a facet that came from a remix direction.",
  kind: "write",
  jobs: [3, 4],
  input: z.strictObject({
    axis: z.enum(AXES),
    id: z.string().regex(ID).describe("The facet id, lowercase with hyphens; the same as in the block's selector"),
    file: z.string().describe("CSS file that holds the block; absolute or relative to the farm root"),
    ref: z.string().optional().describe("Reference id it was taken from"),
    derived: z.boolean().optional().describe("True when it was not measured from a reference"),
    remix: z.string().optional(), note: z.string().optional(), status,
    fonts: z.string().optional().describe('Type facets: the Google Fonts css2 query, e.g. "family=Manrope:wght@400;500;600;700"'),
    blend: z.array(z.string()).optional().describe("Reference ids this facet blends, when it was drawn from several (each must be registered)"),
  }),
  example: { axis: "shape", id: "crisp", file: "tokens/facets/shape/crisp.css" },
  run({ axis, id, file, ref, derived, remix, note, status, fonts, blend }, { root }) {
    const reg = loadRegistry(root) as GrowRegistry;
    const src = abs(root, file);
    if (!existsSync(src)) throw new FarmError(`${file} does not exist.`, "Write the facet CSS to a file first, then pass its path (absolute, or relative to the farm root).");
    const css = readFileSync(src, "utf8");
    const blocks = rawBlocks(css);
    const block = blocks.find((b) => b.axis === axis && b.id === id);
    if (!block) {
      throw new FarmError(
        `${file} has no block [data-${axis}="${id}"] { … }.`,
        `It holds: ${blocks.map((b) => `${b.axis}/${b.id}`).join(", ") || "no facet block"}. The selector must be exactly [data-${axis}="${id}"].`,
      );
    }
    const roles = parseFacets(block.text, file)[0].roles;
    const dest = `tokens/facets/${axis}/${id}.css`;
    const body = blocks.length === 1 ? css : block.text + "\n";
    const old = reg.facets[axis].find((f) => f.id === id);
    if (old) {
      const have = existingBlock(root, axis, id);
      if (have && sameRoles(have.roles, roles)) return { summary: `${axis} facet "${id}" is already there with these roles; nothing changed.`, data: { axis, id, file: have.file, contrast: [], new_roles: [] }, changed: [] };
      throw new FarmError(`${axis} facet "${id}" already exists with other content.`, "A facet is never overwritten. Use a new id (a variant of it: add a suffix), then farm_recipe_add to mix it in.");
    }
    if (existsSync(join(root, dest)) && readFileSync(join(root, dest), "utf8") !== body) {
      throw new FarmError(`${dest} already exists but is not registered.`, "Pick another id, or remove the stray file after checking it with farm_status.");
    }
    needRef(reg, ref);
    for (const b of blend ?? []) needRef(reg, b);
    const model = axis === "palette" ? "violet" : axis === "depth" ? "lifted" : null;
    if (model) {
      const have = existingBlock(root, axis, model);
      const missing = have ? Object.keys(have.roles).filter((r) => !(r in roles)) : [];
      if (missing.length) throw new FarmError(`${axis} "${id}" does not set ${missing.length} role(s) that ${model} sets: ${missing.join(", ")}.`, `Add them to the block. Every facet must work with every other, so a ${axis} fills the same roles as ${model} (tokens/facets/${axis}/${model}.css).`);
    }
    const known = knownRoles(root);
    const newRoles = Object.keys(roles).filter((r) => !known.has(r));
    const target = join(root, dest);
    const fresh = !existsSync(target);
    mkdirSync(dirname(target), { recursive: true });
    if (fresh) writeFileSync(target, body);
    const undo = () => { if (fresh && existsSync(target)) unlinkSync(target); };
    try {
      const pairs = axis === "palette" ? contrastOf(root, [dest]) : [];
      const bad = pairs.filter((p) => p.must && p.ok === false);
      if (bad.length) throw new FarmError(`palette "${id}" fails ${bad.length} contrast pair(s) that must hold: ${bad.map(pairText).join("; ")}.`, "Darken or lighten the roles named, then call again. Nothing was written.");
      const entry: Facet = { id };
      if (ref) entry.ref = ref;
      if (blend?.length) entry.blend = blend;
      if (derived) entry.derived = true;
      if (remix) entry.remix = remix;
      if (status) entry.status = status;
      if (fonts) entry.fonts = fonts;
      if (note) entry.note = note;
      reg.facets[axis].push(entry);
      const changed = [dest, saveRegistry(root, reg), ...syncFiles(root).regenerated];
      return {
        summary: `Added ${axis} facet "${id}" (${Object.keys(roles).length} roles) and regenerated ${changed.slice(2).join(", ") || "nothing"}.${newRoles.length ? ` ${newRoles.length} new role(s) have no default elsewhere.` : ""}`,
        data: { axis, id, file: dest, contrast: pairs, new_roles: newRoles },
        changed,
        next: [
          ...(newRoles.length ? [`Give the new roles (${newRoles.join(", ")}) a default in tokens/base.css so every other look still resolves`] : []),
          "farm_recipe_add: mix it with the other axes",
        ],
      };
    } catch (e) {
      undo();
      throw e;
    }
  },
});

const IMAGES = [".png", ".jpg", ".jpeg", ".webp", ".gif"];

export const refAdd = defineOp({
  name: "ref_add",
  title: "Take a reference image in",
  description:
    "Takes a reference image into the farm: picks the next free number NNN, copies the image to refs/NNN-<slug>/reference.<ext> (png, jpg, jpeg, webp or gif), writes refs/NNN-<slug>/notes.md with empty sections (Measured, Reused, Added, Deviations) and registers the reference with today's date. The image is gitignored (other people's work stays local); notes.md is committed. The same slug with the same image again changes nothing. Next: farm_measure_image on the new image.",
  kind: "write",
  jobs: [3, 4],
  input: z.strictObject({
    image: z.string().describe("Image file; absolute, or relative to the farm root"),
    slug: z.string().regex(ID).describe('Short name, lowercase with hyphens, e.g. "planify-dashboard"'),
    title: z.string().min(1),
    origin: z.string().min(1).describe("Where it came from: a URL, an app, a person's work"),
  }),
  example: { image: "remix/001-farm-home/directions/ledger/shot-390.png", slug: "example-shot", title: "Example reference", origin: "A screenshot of the farm's own remix run" },
  run({ image, slug, title, origin }, { root }) {
    const src = abs(root, image);
    const ext = extname(src).toLowerCase();
    if (!IMAGES.includes(ext)) throw new FarmError(`${image} is not an image the farm takes (${ext || "no extension"}).`, `Use one of: ${IMAGES.join(", ")}. Convert it first if needed.`);
    if (!existsSync(src)) throw new FarmError(`${image} does not exist.`, "Pass the image's absolute path, or a path relative to the farm root.");
    const reg = loadRegistry(root);
    const same = reg.refs.find((r) => r.id.replace(/^\d+-/, "") === slug);
    if (same) {
      const have = join(root, same.file);
      if (existsSync(have) && readFileSync(have).equals(readFileSync(src))) return { summary: `Reference ${same.id} already holds this image; nothing changed.`, data: { id: same.id, file: same.file }, changed: [] };
      throw new FarmError(`A reference with the slug "${slug}" exists (${same.id}) with other content.`, "Use a new slug: a reference is never overwritten.");
    }
    const numbers = [...reg.refs.map((r) => r.id), ...(existsSync(join(root, "refs")) ? readdirSync(join(root, "refs")) : [])].map((n) => /^(\d+)-/.exec(n)?.[1]).filter(Boolean).map(Number);
    const id = `${String(Math.max(0, ...numbers) + 1).padStart(3, "0")}-${slug}`;
    const dir = join(root, "refs", id);
    mkdirSync(dir, { recursive: true });
    const file = `refs/${id}/reference${ext}`;
    copyFileSync(src, join(root, file));
    const notes = [`# ${id.split("-")[0]} · ${title}`, "", `Harvested ${today()}. Origin: ${origin}`, "", ...["Measured", "Reused", "Added", "Deviations"].flatMap((s) => [`## ${s}`, "", ""])].join("\n").replace(/\n+$/, "\n");
    writeFileSync(join(dir, "notes.md"), notes);
    reg.refs.push({ id, title, file, origin, harvested: today() });
    return {
      summary: `Added reference ${id}. The image stays on this machine (gitignored, other people's work); notes.md is committed.`,
      data: { id, file, notes: `refs/${id}/notes.md` },
      changed: [file, `refs/${id}/notes.md`, saveRegistry(root, reg)],
      next: [`farm_measure_image: the palette, accent share and tone of ${file}`],
    };
  },
});

export const writeOps: Op[] = [...componentOps, refAdd, facetAdd, recipeAdd, ...remixOps, sync, ...mergeOps];
