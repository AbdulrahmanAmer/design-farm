/** Operations that measure work against the farm's rules: slop, lint, contrast, an image's numbers, how far two renders are apart, curve geometry. */
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { firstAt, DEFAULT_CAP, railInset, round2 } from "../lib/curve.ts";
import { collectFiles, contrastOf, lintFiles, shown, type ContrastPair } from "../lib/lint.ts";
import { houseOf } from "../lib/house.ts";
import { destination } from "../lib/out.ts";
import { pyJson } from "../lib/py.ts";
import { loadRegistry } from "../lib/registry.ts";
import { leaves, rel } from "../lib/root.ts";
import { paginate } from "../lib/search.ts";
import { auditText, LIGHT_MAX, RULES, SIGNS, verdictOf } from "../lib/slop.ts";
import { facetBlocks } from "../lib/tokens.ts";
import { FILE } from "../../houses/react-vite/house/maker/config.ts";
import { treeOf } from "../../houses/react-vite/house/maker/tree.ts";

const absOf = (root: string, p: string) => (isAbsolute(p) ? p : resolve(root, p));
const page = { limit: z.number().int().min(1).max(200).default(100).describe("Findings per page"), offset: z.number().int().min(0).default(0).describe("Findings to skip, from next_offset of the last page") };

// ---- slop_audit -----------------------------------------------------------------------------------------------

const SLOP_EXTS = [".html", ".css", ".tsx", ".jsx", ".ts", ".js", ".vue", ".svelte"];

function houseFiles(root: string, path: string): string[] {
  const placed = houseOf(root, path);
  const { parts, pages, loose } = treeOf(placed);
  return [...parts.flatMap(({ files }) => files), ...pages.map(({ file }) => file), ...loose.map(({ file }) => file)].filter((file) => SLOP_EXTS.includes(extname(file))).map((file) => resolve(placed.root, file));
}

export const slopAudit = defineOp({
  name: "slop_audit",
  title: "Audit a screen for AI slop",
  description:
    `The signs of AI slop in a file or folder (.html .css .tsx .jsx .ts .js .vue .svelte; node_modules, dist and vendor are skipped): ${RULES.length} rules over ten signs (colour, icons, copy, type, spacing, layout, details, visuals, motion), each finding with rule, sign, file, line, the text and the fix. Also files_scanned, total, by_sign and a verdict: none (0 findings), light (1 to ${LIGHT_MAX}), heavy (more than ${LIGHT_MAX}). It reports signs; it does not judge taste, so a sign the owner approved on purpose is skipped with allow (for example glass). Use farm_lint for the farm's own CSS and TSX rules.`,
  kind: "check",
  jobs: [1],
  input: z.strictObject({
    path: z.string().min(1).describe("A file or a folder, absolute or relative to the farm root; a project's folder with a house.json: its parts and pages"),
    allow: z.array(z.string()).optional().describe('Rule ids to skip, e.g. ["glass"]'),
    ...page,
  }),
  example: { path: "ui/components/primitives" },
  run({ path, allow, limit, offset }, { root }) {
    const unknown = (allow ?? []).filter((id) => !RULES.some((r) => r.id === id));
    if (unknown.length) throw new FarmError(`Unknown rule id(s): ${unknown.join(", ")}.`, `Rule ids: ${RULES.map((r) => r.id).join(", ")}.`);
    const own = existsSync(resolve(absOf(root, path), FILE)) ? houseFiles(root, path) : null;
    const files = own ?? collectFiles(root, [path], SLOP_EXTS);
    const wrong = files.find((f) => !SLOP_EXTS.includes(extname(f).toLowerCase()));
    if (wrong) throw new FarmError(`${path} is not a file type the audit reads.`, `Give a ${SLOP_EXTS.join(" ")} file or a folder.`);
    if (!files.length) throw new FarmError(`No ${SLOP_EXTS.join(" ")} files under ${path}.`, "Give the page or source folder of the screen.");
    const rules = RULES.filter((r) => !allow?.includes(r.id));
    const all = files.flatMap((f) => auditText(readFileSync(f, "utf8"), shown(root, f), rules));
    const by_sign = Object.fromEntries(SIGNS.map((s) => [s, all.filter((f) => f.sign === s).length]));
    const verdict = verdictOf(all.length);
    const { items, ...paging } = paginate(all, limit, offset);
    return {
      summary: `${all.length} finding(s) in ${files.length} file(s): verdict ${verdict}.`,
      data: { files_scanned: files.length, by_sign, verdict, ...paging, findings: items },
      next: verdict === "none" ? ["farm_get / farm_search: refine with the farm's values (no slop found)"] : ["farm_guide: job unslop, the nine passes", "farm_slop_audit: again after the fixes; the count must fall"],
    };
  },
});

// ---- lint -----------------------------------------------------------------------------------------------------

export const lint = defineOp({
  name: "lint",
  title: "Lint against the farm's rules",
  description:
    "The farm's rules on CSS and TSX files or folders: component CSS reads only --ds-* roles (no raw colours, no [data-…] selectors), classes are ds- BEM (ds-block, ds-block__element, ds-block--modifier, is-state), TSX className uses only ds-/is- classes, no raw colour in an inline style, and an IconButton has a label. Returns files, findings (file, line, rule, the text, the fix) and total. Files under tokens/ are refused: raw colours belong there (use farm_contrast for a palette). Use farm_slop_audit for the look of a whole screen.",
  kind: "check",
  jobs: [2, 3, 4, 5],
  input: z.strictObject({ files: z.array(z.string().min(1)).min(1).describe("Files or folders (.css and .tsx), absolute or relative to the farm root"), ...page }),
  example: { files: ["ui/components/primitives"] },
  run({ files, limit, offset }, { root }) {
    const r = lintFiles(root, files);
    const { items, ...paging } = paginate(r.findings, limit, offset);
    return {
      summary: r.total ? `${r.total} finding(s) in ${r.files.length} file(s).` : `${r.files.length} file(s) lint clean.`,
      data: { files: r.files, ...paging, findings: items },
      next: r.total ? ["farm_lint: again after the fixes"] : ["farm_render: look at it under several mixes"],
    };
  },
});

// ---- contrast -------------------------------------------------------------------------------------------------

function lookOf(root: string, project: string): string {
  const { root: at, house } = houseOf(root, project);
  if (!house.look) throw new FarmError(`${house.name} has a look of its own, without the farm's roles.`, "Its contrast is measured on the drawn parts: farm_details with project and target part:<name>, or farm_house_report.");
  return resolve(at, house.look.file);
}

export const contrast = defineOp({
  name: "contrast",
  title: "Contrast of a palette or look",
  description:
    "WCAG contrast of the farm's text and ground pairs for one palette facet (palette/ink), one recipe, or one CSS file that sets the roles. Returns every pair with its ratio, its minimum and whether it is a must; worst is the pair closest to failing; ok is false when a must pair fails. A ratio is null where a role is not a plain hex colour (the summary counts them). Use it after writing facet CSS; use farm_tokens to read the roles themselves.",
  kind: "check",
  jobs: [3, 4],
  input: z.strictObject({
    facet: z.string().optional().describe('A facet as axis/id, e.g. "palette/ink"'),
    recipe: z.string().optional().describe("A recipe name"),
    file: z.string().optional().describe("A CSS file that sets the roles, absolute or relative to the farm root"),
    project: z.string().optional().describe("A project whose house takes its look from the farm: that look, as it lies there"),
  }),
  example: { facet: "palette/ink" },
  run({ facet, recipe, file: asked, project }, { root }) {
    const file = project ? lookOf(root, project) : asked;
    const given = [facet, recipe, file].filter((v) => v !== undefined);
    if (given.length !== 1) throw new FarmError("Give exactly one of facet, recipe, file or project.", 'For example { "facet": "palette/ink" } or { "recipe": "quiet-ink" }.');
    const blocks = facetBlocks(root);
    const fileOf = (axis: string, id: string) => {
      const b = blocks.find((x) => x.axis === axis && x.id === id);
      if (!b) throw new FarmError(`No ${axis} facet "${id}".`, `Known ${axis} facets: ${blocks.filter((x) => x.axis === axis).map((x) => x.id).join(", ")}.`);
      return b.file;
    };
    let files: string[];
    let what: string;
    if (facet) {
      const [axis, id] = facet.split("/");
      if (!id) throw new FarmError(`"${facet}" is not axis/id.`, 'Write it like "palette/ink".');
      files = [fileOf(axis, id), "tokens/base.css"];
      what = facet;
    } else if (recipe) {
      const r = loadRegistry(root).recipes[recipe];
      if (!r) throw new FarmError(`No recipe "${recipe}".`, `Known recipes: ${Object.keys(loadRegistry(root).recipes).join(", ")}.`);
      files = [fileOf("depth", r.depth), fileOf("palette", r.palette), "tokens/base.css"]; // first file to set a role wins: later in the cascade first
      what = `recipe ${recipe}`;
    } else {
      if (!existsSync(absOf(root, file!))) throw new FarmError(`${file} does not exist.`, "Give a CSS file, absolute or relative to the farm root.");
      files = [file!];
      what = file!;
    }
    const pairs: ContrastPair[] = contrastOf(root, files.map((f) => absOf(root, f)));
    const measured = pairs.filter((p) => p.ratio !== null);
    const unmeasured = pairs.length - measured.length;
    const worst = measured.sort((a, b) => a.ratio! / a.min - b.ratio! / b.min)[0] ?? null;
    const ok = !pairs.some((p) => p.must && p.ok === false);
    return {
      summary: `${what}: ${ok ? "every must pair passes" : "a must pair FAILS"}; worst ${worst ? `${worst.text} on ${worst.ground} ${worst.ratio}:1 (min ${worst.min})` : "none measured"}${unmeasured ? `; ${unmeasured} pair(s) have no ratio because a role is not a plain hex colour` : ""}.`,
      data: { source: files, ok, worst, unmeasured, pairs },
      next: ok ? [] : ["farm_tokens: read the roles, then change the failing one in the facet file"],
    };
  },
});

// ---- measure_image and compare --------------------------------------------------------------------------------

type Swatch = { hex: string; share: number; hue: number; sat: number; lum: number };
type PaletteJson = { colors: Swatch[]; fills: Swatch[]; roles: Record<string, string> };
type Fingerprint = {
  image: string; size: number[]; metrics: Record<string, number | null>;
  hue_families: { share: number; hue: number }[]; surface: { w: number; hex: string }[]; accent: { w: number; hex: string }[];
};
const trim = (s: Swatch) => ({ hex: s.hex, share: s.share, hue: s.hue, sat: s.sat, lum: s.lum });

function imageAt(root: string, p: string): string {
  const abs = absOf(root, p);
  if (!existsSync(abs)) throw new FarmError(`${p} does not exist.`, "Give an image file, absolute or relative to the farm root. Reference images under refs/ are local only: they are not in a fresh clone.");
  return abs;
}

export const measureImage = defineOp({
  name: "measure_image",
  title: "An image in numbers",
  description:
    "A reference image or render in numbers: the palette (colours by pixel share, accent fills per hue family, suggested roles) and its character (accent_share, accent_hues, quiet, tone, contrast_span, hue families, ground and accent clusters). Long lists are trimmed to the strongest entries. crop limits the palette to a region x,y,w,h in source pixels. Use it on a reference before writing facet CSS; use farm_compare to set two images against each other.",
  kind: "check",
  jobs: [3, 4],
  input: z.strictObject({
    image: z.string().min(1).describe("An image file (png, jpg, webp, gif), absolute or relative to the farm root"),
    colors: z.number().int().min(2).max(24).optional().describe("How many palette colours to quantize to; 12 when left out"),
    crop: z.string().regex(/^\d+,\d+,\d+,\d+$/, "x,y,w,h in whole pixels").optional().describe('A region for the palette, "x,y,w,h" in source pixels'),
  }),
  example: { image: "remix/001-farm-home/directions/ledger/shot-1360.png" },
  run({ image, colors, crop }, { root }) {
    const abs = imageAt(root, image);
    const args = [abs, "--json", ...(colors ? ["--colors", String(colors)] : []), ...(crop ? ["--crop", crop] : [])];
    const palette = pyJson<PaletteJson>(root, "palette.py", args).value;
    const fp = pyJson<Fingerprint>(root, "remix.py", ["fingerprint", abs]).value;
    return {
      summary: `${fp.image} ${fp.size.join("x")}: accent share ${fp.metrics.accent_share}, ${fp.metrics.accent_hues} accent hue(s), tone ${fp.metrics.tone}, quiet ${fp.metrics.quiet}; ${palette.colors.length} palette colours.`,
      data: {
        image: shown(root, abs), size: fp.size,
        palette: { colors: palette.colors.slice(0, 10).map(trim), fills: palette.fills.slice(0, 6).map(trim), roles: palette.roles },
        character: { ...fp.metrics, hue_families: fp.hue_families.slice(0, 4), surface: fp.surface.slice(0, 6), accent: fp.accent.slice(0, 4) },
      },
      next: ["farm_facet_add: turn the roles into a palette facet (after you write the CSS)", "farm_compare: set it against another image"],
    };
  },
});

type Distance = {
  structure: number; edges_sim: number; ink_sim: number; mirrored_closer: boolean; accent: number; hue_gap: number | null; surface: number;
  structure_far: boolean; palette_far: boolean; verdict: string; pixel_diff: number; thresholds: { structure: number; accent: number; hue_gap: number; surface: number };
};

const VERDICTS: Record<string, string> = {
  NEW: "structure and palette are both far from a: a new design",
  RESKIN: "the structure is close to a, only the palette moved: the same page in other colours",
  "PALETTE-LIFT": "the structure moved but the palette is close to a: the colours were lifted",
  COPY: "structure and palette are both close to a: a copy",
};

export const compare = defineOp({
  name: "compare",
  title: "How far two renders are apart",
  description:
    "How far image b is from image a (the original or reference) in structure and palette, with the verdict NEW, RESKIN, PALETTE-LIFT or COPY and the thresholds that draw the line: structure at or above the threshold is far; palette is far when the accent distance and the hue gap both reach theirs (surface distance when neither has an accent). Use it on first-viewport screenshots; use farm_measure_image for one image's own numbers.",
  kind: "check",
  jobs: [4],
  input: z.strictObject({
    a: z.string().min(1).describe("The original or reference image"),
    b: z.string().min(1).describe("The candidate image"),
  }),
  example: { a: "remix/001-farm-home/directions/ledger/shot-1360.png", b: "remix/001-farm-home/directions/marquee/shot-1360.png" },
  run({ a, b }, { root }) {
    const d = pyJson<Distance>(root, "remix.py", ["distance", imageAt(root, a), imageAt(root, b)]).value;
    return {
      summary: `${d.verdict}: structure ${d.structure} (far from ${d.thresholds.structure}), accent ${d.accent}, hue gap ${d.hue_gap ?? "n/a"}, surface ${d.surface}.`,
      data: {
        a, b, verdict: d.verdict, reading: VERDICTS[d.verdict] ?? d.verdict,
        structure: d.structure, structure_far: d.structure_far, edges_sim: d.edges_sim, ink_sim: d.ink_sim, mirrored_closer: d.mirrored_closer,
        palette: { accent: d.accent, hue_gap: d.hue_gap, surface: d.surface, far: d.palette_far },
        pixel_diff: d.pixel_diff, thresholds: d.thresholds,
      },
      next: d.verdict === "NEW" ? [] : ["Change what is close: the layout for RESKIN or COPY, the palette for PALETTE-LIFT or COPY, then compare again"],
    };
  },
});

export const compareSheet = defineOp({
  name: "compare_sheet",
  title: "Two renders side by side",
  description:
    "One PNG with image a (the original or reference) on the left, image b (your render) on the right, both at one scale and cut to the same height so positions can be compared, and their distance above: the verdict, structure, accent, hue gap, surface and pixel difference of farm_compare. For the last step of a rebuild or a remix: look at both at once. A sheet that shows a reference shows other people's work, so when a or b lies under refs/ the sheet must be written into that same refs/<id>/ folder, where images are never committed; any other out is refused.",
  kind: "write",
  overwrites: true,
  jobs: [3, 4],
  input: z.strictObject({
    a: z.string().min(1).describe("The original or reference image"),
    b: z.string().min(1).describe("The candidate image, e.g. a farm_render of the rebuilt page"),
    out: z.string().min(1).describe("The PNG to write: inside the farm, e.g. \"refs/012-name/rebuild-compare.png\", or the full path of a file in a folder outside it that is new, empty or written by an earlier compare_sheet"),
  }),
  example: { a: "remix/001-farm-home/directions/ledger/shot-1360.png", b: "remix/001-farm-home/directions/marquee/shot-1360.png", out: "shots/compare/ledger-marquee.png" },
  run({ a, b, out }, { root }) {
    const file = resolve(root, out);
    const where = rel(resolve(root), file);
    if (leaves(root, file) && !isAbsolute(out)) throw new FarmError(`${out} is outside the farm.`, "Give a path inside the farm root, e.g. shots/compare/name.png, or a full path in a new or empty folder.");
    if (!where.toLowerCase().endsWith(".png")) throw new FarmError(`${out} is not a .png.`, "The sheet is a PNG: end the name in .png.");
    // Letter case does not matter to the file system here, so it does not matter to the rule either; and the sheet
    // must sit directly in refs/<id>/, the only depth that .gitignore's refs/*/*.png keeps out of git.
    const refDir = [a, b].map((p) => /^refs\/[^/]+\//i.exec(relative(resolve(root), resolve(root, p)).split(sep).join("/"))?.[0]).find(Boolean);
    const inRefDir = (w: string, d: string) => w.toLowerCase().startsWith(d.toLowerCase()) && !w.slice(d.length).includes("/");
    if (refDir && !inRefDir(where, refDir)) throw new FarmError(`The sheet would show a reference (${refDir}) outside its folder.`, `References are other people's work and their images are never committed: write the sheet to ${refDir}<name>.png.`);
    const images = [imageAt(root, a), imageAt(root, b)];
    const place = destination(root, dirname(file), "compare_sheet");
    let d: Distance;
    try {
      d = pyJson<Distance>(root, "remix.py", ["distance", ...images, "--sheet", join(place.work, basename(file))]).value;
      place.publish();
    } finally {
      place.dispose();
    }
    return {
      summary: `${where}: a and b side by side; ${d.verdict}, structure ${d.structure} (far from ${d.thresholds.structure}), accent ${d.accent}, hue gap ${d.hue_gap ?? "n/a"}, pixel difference ${d.pixel_diff}.${refDir ? " It shows a reference: it stays on this machine." : ""}`,
      data: { a, b, sheet: where, local_only: Boolean(refDir), verdict: d.verdict, structure: d.structure, palette: { accent: d.accent, hue_gap: d.hue_gap, surface: d.surface }, pixel_diff: d.pixel_diff },
      changed: [where],
      next: ["Look at the sheet and list the concrete differences; fix, render again, compare again"],
    };
  },
});

// ---- curve ----------------------------------------------------------------------------------------------------

export const curve = defineOp({
  name: "curve",
  title: "SVG curve geometry",
  description:
    "Solve cubic-Bézier geometry for a hand-written SVG path (absolute M, L, C commands) instead of guessing offsets. at-x: the y where the path first reaches x; at-y: the x at height y; rail: how far down a wave cap content must start so a centred item of width item clears the curve by clearance px (cap drawn in a 100 x 150 box, rendered at width px; path defaults to the farm's rail cap), as a fraction of the cap and in px, with the CSS for --ds-rail-inset.",
  kind: "check",
  faces: ["cli"],
  jobs: [3],
  input: z.strictObject({
    command: z.enum(["at-x", "at-y", "rail"]).describe("at-x, at-y or rail"),
    path: z.string().optional().describe("The SVG path data; required for at-x and at-y"),
    value: z.number().optional().describe("The x (at-x) or y (at-y) to solve for"),
    width: z.number().positive().optional().describe("rail: the rail's width in px, 104 when left out"),
    item: z.number().positive().optional().describe("rail: the item's width in px, 44 when left out"),
    clearance: z.number().min(0).optional().describe("rail: space between item and curve in px, 6 when left out"),
  }),
  example: { command: "rail" },
  run({ command, path, value, width, item, clearance }) {
    if (command === "rail") {
      let r;
      try {
        r = railInset({ width, item, clearance, path: path ?? DEFAULT_CAP });
      } catch (e) {
        throw new FarmError((e as Error).message, "Use a narrower item, a wider rail or another path.");
      }
      const cap = Math.ceil(r.fraction * 100) / 100;
      return {
        summary: `inset = ${round2(r.fraction * 100)}% of the cap = ${round2(r.insetPx)}px (cap ${round2(r.capPx)}px).`,
        data: { need_x_units: round2(r.needXUnits), y_units: round2(r.yUnits), fraction: r.fraction, inset_percent: round2(r.fraction * 100), inset_px: round2(r.insetPx), cap_px: round2(r.capPx), css: `--ds-rail-inset: calc(var(--ds-rail-cap) * ${cap});` },
      };
    }
    if (!path || value === undefined) throw new FarmError(`${command} needs path and value.`, `For example { "command": "${command}", "path": "M0 0 C0 50 26 62 56 74", "value": 30 }.`);
    const hit = firstAt(path, command === "at-x" ? 0 : 1, value);
    if (!hit) return { summary: "The path never reaches that value.", data: { x: null, y: null } };
    return { summary: `At ${command === "at-x" ? "x" : "y"} ${value}: x ${round2(hit[0])}, y ${round2(hit[1])}.`, data: { x: round2(hit[0]), y: round2(hit[1]) } };
  },
});

export const checkOps: Op[] = [slopAudit, lint, contrast, measureImage, compare, curve];
