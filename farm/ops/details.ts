import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { loopbackBrowser, shoot } from "../lib/browser.ts";
import { analyse, CHECKS, hex, rank, SOFT, TOL, verdictOf, type Box, type CheckName, type Finding, type PageMap, type Rec, type Rgb, type Verdict } from "../lib/details-checks.ts";
import { detailsProbe } from "../lib/details-probe.ts";
import { destination } from "../lib/out.ts";
import { pyJson } from "../lib/py.ts";
import { rel } from "../lib/root.ts";
import { targetUrl } from "./render.ts";
import { atTarget, ofHouse } from "./target.ts";

const SHOT_SCALE = 2;
const ZOOM_PER_WIDTH = 40;
const HEIGHT = 844;
export const REPORT_SOFT_CAP = 12;

export function mapEntry(r: Rec) {
  const side = (v: (number | null)[]) => ({ top: v[0], right: v[1], bottom: v[2], left: v[3] });
  const css = (c: number[]) => (c[3] === 1 ? hex(c.slice(0, 3) as Rgb) : `${hex(c.slice(0, 3) as Rgb)}/${Math.round(c[3] * 100) / 100}`);
  return {
    id: r.i, parent: r.p, selector: r.tag === "body" ? "body" : r.selector, tag: r.tag, class: r.cls,
    box: { x: r.x, y: r.y, w: r.w, h: r.h },
    padding: side(r.pad), margin: side(r.mar), gap: { row: r.gap[0], column: r.gap[1] },
    radius: r.rad,
    font_size: r.fs, line_height: r.lh, font_weight: r.fw,
    color: css(r.color), opacity: r.op,
    background: r.bg ? hex(r.bg) : null, background_unknown: r.bgWhy, own_background: r.own ? css(r.own) : null,
    border: r.bw, shadow: r.shadow,
    display: r.disp, position: r.pos,
    text_length: r.tl, own_text_length: r.ownLen, lines: r.textBlock ? r.lines : null, chars_per_line: r.cpl === null ? null : Math.round(r.cpl * 10) / 10, baseline: r.base,
  };
}

const HIDE = new Set(["zoom", "count", "boxes", "fix", "expected", "check", "severity", "width", "selector", "rows", "culprits", "sizes", "roles", "colors", "uses", "icon", "holder_content", "size", "holder", "kind", "why", "status", "text", "gaps"]);
const num = (v: unknown): string => (typeof v === "number" ? String(Math.round(v * 100) / 100) : String(v));
export function numbersOf(f: Finding): string {
  const parts: string[] = [];
  if (f.kind) parts.push(String(f.kind));
  if (Array.isArray(f.gaps)) parts.push(`gaps=${(f.gaps as number[]).join("/")}`);
  if (Array.isArray(f.sizes)) parts.push(`sizes=${(f.sizes as unknown[]).map((s) => (typeof s === "number" ? s : (s as { size: number }).size)).join(",")}`);
  if (Array.isArray(f.colors)) parts.push(`colours=${(f.colors as string[]).join(" vs ")}`);
  if (f.holder) parts.push(`holder=${f.holder}`);
  if (Array.isArray(f.rows)) parts.push(`rows=${(f.rows as { value: number }[]).map((r) => r.value).join("/")}`);
  for (const [k, v] of Object.entries(f)) {
    if (HIDE.has(k) || v === undefined || v === null) continue;
    if (typeof v === "number" || typeof v === "string") parts.push(`${k}=${num(v)}`);
    else if (Array.isArray(v) && v.every((x) => typeof x === "number")) parts.push(`${k}=${v.map(num).join("/")}`);
  }
  if (f.why) parts.push(String(f.why));
  return parts.join(", ");
}

const stamp = (d = new Date()) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;

export function reportOf(target: string, widths: number[], findings: Finding[], verdict: Verdict, counts: Record<string, number>, maps: Record<number, number>): string {
  const real = findings.filter((f) => f.severity !== "unknown");
  const lines = [
    `# Details: ${target}`, "",
    `Verdict: **${verdict}**. ${real.length} finding(s) above tolerance at ${widths.join(", ")} px; ${findings.length - real.length} unknown (text over an image, not measurable).`,
    `Elements mapped: ${widths.map((w) => `${maps[w]} at ${w}`).join(", ")}. Method and tolerances: guides/details.md.`, "",
    "| check | findings |", "|---|---|",
    ...CHECKS.map((c) => `| ${c} | ${counts[c]} |`), "",
  ];
  for (const check of CHECKS) {
    const group = findings.filter((f) => f.check === check);
    if (!group.length) continue;
    lines.push(`## ${check} (${group.filter((f) => f.severity !== "unknown").length}${group.some((f) => f.severity === "unknown") ? `, ${group.filter((f) => f.severity === "unknown").length} unknown` : ""})`, "");
    const shown = SOFT.has(check) ? group.slice(0, REPORT_SOFT_CAP) : group;
    for (const f of shown) {
      lines.push(`- [${f.width}] \`${f.selector}\`${f.count && (f.count as number) > 1 ? ` x${f.count}` : ""}: ${numbersOf(f)}. Expected ${f.expected}.${f.zoom ? ` Zoom: ${f.zoom}.` : ""}`);
      lines.push(`  Fix: ${f.fix}`);
    }
    if (shown.length < group.length) lines.push(`- ${group.length - shown.length} more ${check} finding(s) in findings.json.`);
    lines.push("");
  }
  if (!real.length && findings.length === 0) lines.push("Nothing above tolerance: every spacing value on the 4 px grid, rows locked, text readable, nothing clipped.", "");
  return lines.join("\n");
}

export const details = defineOp({
  name: "details",
  title: "Measure the small details of a page",
  description:
    `The measured detail pass. Loads a page (an HTML file, a local URL, or with project a real part of that house, part:<name>) in the farm's browser at each width (device scale 2), maps every visible element from the real layout (box, padding, margin, gap, radius per corner, font size, line height, weight, colour, the effective background) and runs twelve checks, each a number against a rule: 1 grid4 (spacing off the 4 px grid), 2 rhythm (uneven gaps in a stack, stdev over ${TOL.rhythmStdev} px), 3 near-miss (edges ${TOL.nearMin} to ${TOL.nearMax} px apart), 4 row-lock (cards in a row whose tops, baselines or matching parts differ by over ${TOL.rowLock} px), 5 nested-radius, small-target and small-text (farm_geometry's), 6 contrast (WCAG ${TOL.contrast}:1, ${TOL.contrastLarge}:1 large), 7 type-scale (more than ${TOL.scaleMax} sizes, steps under ${TOL.scaleStep}), 8 line-length (over ${TOL.cplMax} or under ${TOL.cplMin} characters per line), 9 optical-centre (icon off its holder's centre by over ${TOL.optical} px), 10 overflow (sideways scroll, clipped text, an ellipsis on a name), 11 colour-drift (CIEDE2000 under ${TOL.deltaE}), 12 slop-stack (border, shadow, fill and radius on one card). Every finding has the numbers, the rule and the fix, and a raster cut-out of the screenshot magnified 4x with a pixel grid, the boxes and the numbers drawn on it. Writes map-<width>.json, shot-<width>@2x.png, findings.json, report.md and zoom/<nn>-<check>.png into the out folder (default details/<page>-<yyyymmdd-hhmm>/, kept out of git). The answer is ok: false (the CLI exits 1) when anything is above tolerance, so it gates; data.verdict is clean, minor (only the soft checks: grid4, line-length, type-scale, colour-drift) or slop. With browser (the DevTools address of an already running Edge or Chrome, loopback only, for example http://127.0.0.1:9555) nothing is started: each page opens in a new tab of that browser, so it shares its cookies and sign-in, target may be any http(s) URL, only the tabs it opened are closed and the browser keeps running. Use farm_geometry for the three render checks alone, farm_slop_audit for the static signs.`,
  kind: "write",
  overwrites: true,
  jobs: [1, 2, 7, 8],
  input: z.strictObject({
    target: z.string().min(1).describe("An HTML file (absolute or relative to the farm root) or an http://127.0.0.1 / http://localhost URL; with project: part:<name>"),
    ...ofHouse,
    widths: z.array(z.number().int().min(200).max(4000)).min(1).max(4).default([390, 820, 1440]).describe("Viewport widths in CSS pixels"),
    select: z.string().optional().describe("A CSS selector: map and check only these elements and what is inside them (the sideways-scroll check still reads the whole page)"),
    out: z.string().optional().describe("The folder to write into (default details/<page>-<yyyymmdd-hhmm>): inside the farm, or the full path of a folder outside it that is new, empty or written by an earlier details run"),
    browser: z.string().optional().describe("The DevTools address of a browser that is already running (http://127.0.0.1:9555, loopback only): attach to it instead of starting one, so signed-in pages can be measured; target may then be an https URL"),
  }),
  example: { target: "guides/snippets/details-example.html", widths: [390] },
  async run({ target, project, config, theme, lang, widths, select, out, browser }, { root }) {
    const absRoot = resolve(root);
    if (browser) loopbackBrowser(browser);
    const { url, slug } = project ? { url: `${project} ${target}`, slug: target.replace(/[^a-z0-9]+/gi, "-").toLowerCase() } : targetUrl(absRoot, target, Boolean(browser));
    const wanted = out ?? join("details", `${slug}-${stamp()}`);
    if (resolve(absRoot, wanted) === absRoot) throw new FarmError("out is the farm folder itself, not a folder outside the farm or in it.", "Give a folder for the results, for example details/mine.");
    const place = destination(absRoot, wanted, "details");
    const dir = place.work;
    const named = (path: string) => rel(absRoot, place.shown(path));
    try {
      mkdirSync(join(dir, "zoom"), { recursive: true });
      const t0 = Date.now();
      const read = (at: string) => shoot(widths.map((width) => ({ url: at, width, height: HEIGHT, out: join(dir, `shot-${width}@2x.png`), fullPage: true, scale: SHOT_SCALE, probe: detailsProbe(select) })), { root: absRoot, browser });
      const done = project ? await atTarget(absRoot, { target, project, config, theme, lang }, read) : await read(url);

      const changed: string[] = [];
      const wrote = (path: string, text: string) => { writeFileSync(path, text); changed.push(named(path)); };
      const all: Finding[] = [];
      const mapped: Record<number, number> = {};
      const scales: Record<number, number> = {};
      for (const [i, width] of widths.entries()) {
        const d = done[i];
        const page = d?.probe as (PageMap & { error?: string }) | undefined;
        if (!page || typeof page !== "object") throw new FarmError("The page could not be read.", "Check that the page loads in a browser, then try again.");
        if (page.error) throw new FarmError(page.error, "Check the selector against the page, or leave select out.");
        mapped[width] = page.recs.length;
        scales[width] = d.width / width;
        wrote(join(dir, `map-${width}.json`), JSON.stringify({ target, url, width, scale: scales[width], document: page.doc, elements: page.recs.map(mapEntry) }, null, 1));
        changed.push(named(d.out));
        all.push(...analyse(width, page));
      }

      const findings = rank(all);
      const counts = Object.fromEntries(CHECKS.map((c) => [c, findings.filter((f) => f.check === c && f.severity !== "unknown").length])) as Record<CheckName, number>;
      const unknown = findings.filter((f) => f.severity === "unknown").length;
      let zoomError: string | undefined;
      const jobs: { width: number; list: { f: Finding; out: string }[] }[] = widths.map((width) => ({ width, list: [] }));
      let n = 0;
      for (const f of findings) {
        const slot = jobs.find((j) => j.width === f.width)!;
        if (slot.list.length >= ZOOM_PER_WIDTH || !f.boxes.length) continue;
        const file = `zoom/${String(++n).padStart(2, "0")}-${f.check}.png`;
        slot.list.push({ f, out: file });
        f.zoom = file;
      }
      for (const { width, list } of jobs) {
        if (!list.length) continue;
        const spec = {
          image: join(dir, `shot-${width}@2x.png`), scale: scales[width], pad: 16, up: 4, max_side: 2400,
          jobs: list.map(({ f, out: file }) => ({
            out: join(dir, file), boxes: f.boxes as Box[],
            title: `${f.check} | ${width} px | ${f.selector}`,
            lines: [numbersOf(f), `expected: ${f.expected}`],
          })),
        };
        const specFile = join(dir, "zoom", `.job-${width}.json`);
        writeFileSync(specFile, JSON.stringify(spec));
        try {
          const r = pyJson<{ ok: boolean; files: { out: string; error?: string }[]; error?: string }>(absRoot, "zoom.py", [specFile], 180000);
          for (const [k, file] of r.value.files.entries()) {
            if (file.error) { zoomError = `${list[k].out}: ${file.error}`; delete list[k].f.zoom; } else changed.push(named(join(dir, list[k].out)));
          }
          if (r.value.error) zoomError = r.value.error;
        } catch (e) {
          zoomError = (e as Error).message;
          for (const { f } of list) delete f.zoom;
        } finally {
          try { (await import("node:fs")).rmSync(specFile, { force: true }); } catch {  }
        }
      }

      const verdict = verdictOf(findings);
      const report = reportOf(target, widths, findings, verdict, counts, mapped);
      wrote(join(dir, "report.md"), report);
      wrote(join(dir, "findings.json"), JSON.stringify({ target, url, widths, verdict, counts, unknown, findings }, null, 1));
      place.publish();
      const outRel = named(dir);
      const real = findings.length - unknown;
      const worst = findings.find((f) => f.severity !== "unknown");
      const summary = real
        ? `${real} detail finding(s) above tolerance in ${target} at ${widths.join(", ")} px (verdict ${verdict}): ${CHECKS.filter((c) => counts[c]).map((c) => `${counts[c]} ${c}`).join(", ")}. Worst: ${worst!.check} at ${worst!.selector}, ${numbersOf(worst!)}. Report: ${outRel}/report.md.${zoomError ? ` Zoom cut-outs incomplete: ${zoomError}` : ""}`
        : `${target} at ${widths.join(", ")} px: nothing above tolerance (${Object.values(mapped).reduce((a, b) => a + b, 0)} elements measured)${unknown ? `; ${unknown} text colour(s) over an image could not be measured` : ""}. Report: ${outRel}/report.md.${zoomError ? ` Zoom cut-outs incomplete: ${zoomError}` : ""}`;
      return {
        summary,
        failed: real > 0,
        data: { widths, counts, unknown, findings: findings.slice(0, 50), total: findings.length, report: `${outRel}/report.md`, out: outRel, verdict, ms: Date.now() - t0, ...(zoomError ? { zoom_error: zoomError } : {}) },
        changed,
        next: real
          ? [`Read ${outRel}/report.md (worst first) and look at the zoom/ PNGs of the worst findings`, "Fix each finding from its numbers, then farm_details again: the count must reach 0", "farm_render: look at it"]
          : ["farm_slop_audit: the static signs", "farm_render: look at it"],
      };
    } finally {
      place.dispose();
    }
  },
});

export const detailsOps: Op[] = [details];
