/** render: a PNG of a local page, an HTML file, or anything the stage shows (a component, a page, a sheet) in any look. */
import { existsSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op, type Outcome } from "../ops.ts";
import { houseOf, slugOf as slugOfHouse } from "../lib/house.ts";
import { onStage, PART, partNamed } from "../lib/stage.ts";
import { loopbackBrowser, shoot, type Shot } from "../lib/browser.ts";
import { destination } from "../lib/out.ts";
import { AXES, loadRegistry } from "../lib/registry.ts";
import { rel } from "../lib/root.ts";

const CODE = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SHOW = /^(?:component:[A-Za-z0-9]+|page:[A-Za-z0-9_-]+|sheet:[A-Za-z0-9_-]+|all|part:[A-Za-z0-9-]+|parts)$/;
const slugOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "page";
const sameFolder = (a: string, b: string) => (process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b);

/** The page to photograph for a target: a local http URL as given, or an HTML file as a file URL. */
export function targetUrl(root: string, target: string, anyHost = false): { url: string; slug: string } {
  if (/^[a-z][a-z0-9+.-]+:\/\//i.test(target)) {
    let u: URL;
    try { u = new URL(target); } catch { throw new FarmError(`"${target}" is not a valid URL.`, "Give an http://127.0.0.1:<port>/… URL or an HTML file path."); }
    if (!["http:", "https:"].includes(u.protocol) || (!anyHost && !["127.0.0.1", "localhost"].includes(u.hostname)))
      throw new FarmError(`${u.host || target} is not a local address.`, "farm_render photographs local work only: an http://127.0.0.1 or http://localhost URL, or an HTML file on this machine.");
    return { url: u.href, slug: slugOf(`${u.hostname}-${u.port}${u.pathname}`) };
  }
  const file = resolve(root, target);
  if (!existsSync(file) || !statSync(file).isFile()) throw new FarmError(`No file ${file}.`, "Give an absolute path or one relative to the farm root, to an .html file.");
  if (![".html", ".htm"].includes(extname(file).toLowerCase())) throw new FarmError(`${basename(file)} is not an HTML file.`, "Give an .html file, or a local http URL.");
  return { url: pathToFileURL(file).href, slug: slugOf(`${basename(dirname(file))}-${basename(file, extname(file))}`) };
}

/** A Studio server for this root: the one already on the default port when it names the same root, else one for this call. */
async function stageServer(root: string): Promise<{ origin: string; close(): Promise<void> }> {
  const studio = await import("../studio.ts");
  try {
    const res = await fetch(`http://127.0.0.1:${studio.DEFAULT_PORT}/api/studio`, { signal: AbortSignal.timeout(1500) });
    const info = (await res.json()) as { root?: string };
    if (info.root && sameFolder(resolve(info.root), resolve(root))) return { origin: `http://127.0.0.1:${studio.DEFAULT_PORT}`, close: async () => {} };
  } catch { /* none running there */ }
  const started = await studio.startStudio({ root, port: await studio.freePort() });
  return { origin: started.url, close: started.close };
}

/** Check the `show` value against what exists, so a typo is an error and not a picture of an empty note. */
function checkShow(root: string, show: string): void {
  const [kind, name = ""] = show.split(":");
  if (kind === "component") {
    const known = loadRegistry(root).components.map((c) => c.name);
    if (!known.some((n) => n.toLowerCase() === name.toLowerCase())) throw new FarmError(`No component "${name}".`, `Registered components: ${known.slice(0, 60).join(", ")}.`);
  } else if (kind === "page") {
    let pages: string[] = [];
    try { pages = readdirSync(join(CODE, "studio", "rebuilds")).filter((f) => f.endsWith(".tsx")).map((f) => f.replace(/\.tsx$/, "")); } catch { /* none yet */ }
    if (!pages.some((p) => p.toLowerCase() === name.toLowerCase())) throw new FarmError(`No rebuilt page "${name}".`, `Pages: ${pages.join(", ") || "none yet"}.`);
  } else if (kind === "sheet") {
    if (!existsSync(join(CODE, "ui", "components", name))) throw new FarmError(`No component folder "${name}".`, "A sheet is one folder of ui/components: primitives, navigation, widgets, illustrations.");
  }
}

interface Parts { project: string; config?: string; part?: string; recipe?: string; widths: number[]; scale: number; out_dir?: string }
async function renderParts(root: string, { project, config, part, recipe, widths, scale, out_dir }: Parts): Promise<Outcome> {
  const placed = houseOf(root, project, config);
  const name = part ? partNamed(placed, part) : undefined;
  const place = destination(root, out_dir ?? join("shots", "house", slugOfHouse(placed), name ?? "parts"), "render");
  const dir = place.work;
  try {
    const { themes, langs } = placed.house;
    const files = await onStage(root, placed, { recipe }, (address) => shoot(themes.flatMap((theme) => langs.flatMap((lang) => widths.map((width) => ({ url: address({ ...(name ? { parts: [name] } : {}), theme, lang }), width, height: 300, scale, fullPage: true, out: join(dir, `${[recipe, theme, lang, width].filter(Boolean).join("-")}.png`) })))), { root }));
    place.publish();
    const shown = files.map((file) => ({ path: rel(root, place.shown(file.out)), width: file.width, height: file.height, bytes: file.bytes, clipped: file.clipped }));
    return { summary: `${name ?? "Every part"} of ${placed.house.name}${recipe ? ` in ${recipe}` : ""}: ${shown.length} PNG(s), ${themes.join(" and ")}, ${langs.join(" and ")}: ${shown.map(({ path }) => path).join(", ")}.`, data: { files: shown }, changed: shown.map(({ path }) => path), next: [name ? `farm_details: target part:${name}, the same part measured` : "farm_house_report: all of them measured", "farm_round_try: a better candidate, beside it"] };
  } finally {
    place.dispose();
  }
}

export const render = defineOp({
  name: "render",
  title: "Render a PNG",
  description:
    "A PNG of anything the farm can show, at the widths asked, one browser for all of them. Give exactly one of target (an http://127.0.0.1 or http://localhost URL, or an HTML file such as a remix direction's page.html; any other host is refused) or show (component:<Name>, page:<name>, sheet:<folder> or all: the stage, in the look given by recipe or mix; with project: part:<name> or parts, the real parts of that project's house in each of its themes and languages, with recipe in a look of the farm it has not taken). Writes shots/<slug>/<slug>-<width>.png, or shot-<width>.png in out_dir (the remix step 4: widths 1360 and 390 beside the page). Returns each file's path, pixel size and bytes, and clipped: the boxes and frames that scroll inside the page, with the pixels of each the picture does not show. Use farm_compare to measure two renders; look at the PNG yourself to judge it.",
  kind: "write",
  overwrites: true,
  jobs: [1, 2, 3, 4, 5, 8],
  input: z.strictObject({
    target: z.string().min(1).optional().describe("A local URL (http://127.0.0.1:… or http://localhost:…) or an HTML file, absolute or relative to the farm root"),
    show: z.string().regex(SHOW, 'component:<Name>, page:<name>, sheet:<folder>, all, part:<name> or parts').optional().describe("What the stage shows, in any look: component:Button, page:dashboard, sheet:widgets, all; with project: part:<name> or parts"),
    project: z.string().min(1).optional().describe("A project with a house (its folder or a file in it): show then names its real parts, drawn in every theme and language of the house"),
    config: z.string().min(1).optional().describe("With project: a house.json that lies elsewhere, reading only"),
    recipe: z.string().optional().describe("With show: the recipe to wear, e.g. quiet-ink"),
    mix: z.strictObject({
      palette: z.string().optional(), depth: z.string().optional(), shape: z.string().optional(), type: z.string().optional(), density: z.string().optional(),
    }).optional().describe("With show: facets that override the recipe, per axis"),
    widths: z.array(z.number().int().min(200).max(4000)).min(1).max(8).default([1280]).describe("Viewport widths in CSS pixels, one PNG each"),
    height: z.number().int().min(100).max(4000).default(900).describe("Viewport height in CSS pixels"),
    full_page: z.boolean().default(false).describe("The whole scrolling page instead of one viewport"),
    scale: z.number().min(1).max(3).default(1).describe("Device pixel ratio: 2 doubles the PNG's pixels"),
    out_dir: z.string().optional().describe("Where to write: inside the farm root, or the full path of a folder outside it that is new, empty or written by an earlier render; files are then named shot-<width>.png"),
    browser: z.string().optional().describe("With target: the DevTools address of a browser that is already running (http://127.0.0.1:9555, loopback only): attach to it instead of starting one, so signed-in pages can be photographed; target may then be an https URL"),
  }),
  example: { target: "remix/001-farm-home/directions/ledger/page.html", widths: [1360] },
  async run({ target, show, recipe, mix, widths, height, full_page, scale, out_dir, project, config, browser }, { root }) {
    if (browser !== undefined) {
      if (!target || show || project) throw new FarmError("browser goes with target only.", "Give the address of the page the signed-in browser can open as target, without show or project.");
      loopbackBrowser(browser);
    }
    if (project !== undefined || /^parts?(?::|$)/.test(show ?? "")) {
      if (!project || !show || !/^parts?(?::|$)/.test(show) || target || mix) throw new FarmError("A part of a house needs project and show part:<name> or parts.", 'For example { "project": "../app", "show": "part:button" }; recipe tries another look of the farm on it.');
      return renderParts(resolve(root), { project, config, part: PART.exec(show)?.[1], recipe, widths, scale, out_dir });
    }
    if (!target === !show) throw new FarmError(target ? "Both target and show were given." : "Neither target nor show was given.", "Give exactly one: target for a URL or an HTML file, show for a component, page or sheet on the stage.");
    if (target && (recipe || mix)) throw new FarmError("recipe and mix apply to show only.", "A target page wears its own look; to see a component in a look, use show.");
    const reg = loadRegistry(root);
    if (recipe && !reg.recipes[recipe]) throw new FarmError(`No recipe "${recipe}".`, `Known recipes: ${Object.keys(reg.recipes).join(", ")}.`);
    for (const axis of AXES) {
      const id = mix?.[axis];
      if (id && !reg.facets[axis].some((f) => f.id === id)) throw new FarmError(`No ${axis} facet "${id}".`, `Known ${axis} facets: ${reg.facets[axis].map((f) => f.id).join(", ")}.`);
    }
    const absRoot = resolve(root);
    const place = out_dir ? destination(absRoot, out_dir, "render") : undefined;
    const dir = place?.work;

    const t0 = Date.now();
    let url: string;
    let slug: string;
    let waitFor: string | undefined;
    let stage: { close(): Promise<void> } | undefined;
    try {
      if (target) ({ url, slug } = targetUrl(absRoot, target, Boolean(browser)));
      else {
        checkShow(absRoot, show!);
        const s = await stageServer(absRoot);
        stage = s;
        const q = new URLSearchParams({ show: show! });
        if (recipe) q.set("recipe", recipe);
        for (const axis of AXES) if (mix?.[axis]) q.set(axis, mix[axis]!);
        url = `${s.origin}/stage.html?${q}`;
        slug = slugOf([show, recipe, ...AXES.map((a) => mix?.[a])].filter(Boolean).join("-"));
        waitFor = show!.startsWith("page:") ? "#root > *" : ".ds-stage-block, .ds-stage-note";
      }
      const base = dir ?? join(absRoot, "shots", slug);
      const shots: Shot[] = widths.map((width) => ({
        url, width, height, scale, fullPage: full_page, waitFor,
        out: join(base, dir ? `shot-${width}.png` : `${slug}-${width}.png`),
      }));
      const done = await shoot(shots, { root: absRoot, browser });
      place?.publish();
      const files = done.map((f) => ({ path: rel(absRoot, place?.shown(f.out) ?? f.out), width: f.width, height: f.height, bytes: f.bytes, clipped: f.clipped }));
      const hides = files.filter((f) => f.clipped.length);
      const capped = full_page ? files.filter((f) => f.height >= 16000 * scale) : [];
      const ms = Date.now() - t0;
      return {
        summary:
          `${files.length} PNG${files.length === 1 ? "" : "s"} of ${target ?? show} in ${ms} ms: ${files.map((f) => `${f.path} (${f.width}x${f.height})`).join(", ")}.` +
          (hides.length ? ` Not all of it is in the picture: ${hides[0].clipped.slice(0, 4).map((c) => `${c.what} scrolls and hides ${[c.hidden ? `${c.hidden} px down` : "", c.across ? `${c.across} px across` : ""].filter(Boolean).join(" and ")}`).join("; ")}${hides[0].clipped.length > 4 ? "; …" : ""}.` : "") +
          (capped.length ? " The page is taller than 16000 px; the picture stops there." : ""),
        data: { files, ms },
        changed: files.map((f) => f.path),
        next: [hides.length ? "Each file's clipped lists the boxes that scroll: photograph their content alone (a frame's own URL), or make them fit" : "", "Look at the PNG, then farm_slop_audit or farm_compare as the job needs"].filter(Boolean),
      };
    } finally {
      place?.dispose();
      await stage?.close();
    }
  },
});

export const renderOps: Op[] = [render];
