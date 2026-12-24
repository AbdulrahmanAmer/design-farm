import { deltaE2000, lab, lin } from "../../houses/react-vite/house/maker/colour.ts";
export { deltaE2000, lab };
import { judge, type Probe } from "../ops/geometry.ts";

export type Box = { x: number; y: number; w: number; h: number };
export type Rgba = [number, number, number, number];
export type Rgb = [number, number, number];
export type Sides = (number | null)[];

export type Rec = {
  i: number; p: number; selector: string; tag: string; cls: string;
  x: number; y: number; w: number; h: number;
  pad: Sides; mar: Sides; gap: Sides;
  rad: { tl: number; tr: number; br: number; bl: number };
  fs: number; lh: number | null; fw: number;
  color: Rgba; op: number;
  bg: Rgb | null; bgWhy: string | null;
  own: Rgba | null; fill: boolean;
  bw: number[]; bc: Rgba | null; shadow: string | null;
  disp: string; dir: string; ai: string; as: string; pos: string;
  ownLen: number; tl: number;
  textBlock: boolean; lines: number; cpl: number | null; base: number | null;
  sw: number; cw: number; ox: string; ell: boolean; nameish: boolean; clipX: boolean; dis: boolean;
  icon: boolean; holder: number;
  cur?: boolean;
};
export type PageMap = { doc: { sw: number; cw: number; sh: number }; recs: Rec[]; geometry: Probe };

export const CHECKS = [
  "row-lock", "overflow", "contrast", "small-target", "small-text", "nested-radius", "optical-centre", "rhythm", "near-miss", "slop-stack",
  "grid4", "line-length", "type-scale", "colour-drift",
] as const;
export type CheckName = (typeof CHECKS)[number];
export type Severity = "hard" | "soft" | "unknown";
export const SOFT = new Set<CheckName>(["grid4", "line-length", "type-scale", "colour-drift"]);

export type Finding = {
  check: CheckName; severity: Severity; width: number; selector: string;
  expected: string; fix: string; boxes: Box[];
  [k: string]: unknown;
};

export const TOL = {
  grid: 4, gridOff: 0.5, hairline: 1,
  rhythmStdev: 1, rhythmMin: 3,
  nearMin: 1, nearMax: 3, aligned: 1,
  rowLock: 1,
  contrast: 4.5, contrastLarge: 3, largePx: 24, largeBoldPx: 18.66,
  scaleMax: 7, scaleStep: 1.05,
  cplMax: 75, cplMin: 30, cplMinLines: 2,
  optical: 1,
  overflow: 1,
  deltaE: 3,
  cardW: 120, cardH: 60,
} as const;

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
const box = (r: Rec): Box => ({ x: r1(r.x), y: r1(r.y), w: r1(r.w), h: r1(r.h) });
const union = (bs: Box[]): Box => {
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
};
const sigOf = (r: Rec) => r.tag + (r.cls ? "." + r.cls : "");
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const stdev = (v: number[]) => Math.sqrt(mean(v.map((x) => (x - mean(v)) ** 2)));

export const luminance = ([r, g, b]: Rgb): number => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export const over = (fg: Rgba, bg: Rgb): Rgb => [0, 1, 2].map((k) => fg[k] * fg[3] + bg[k] * (1 - fg[3])) as Rgb;
export const hex = ([r, g, b]: Rgb): string => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");

type Ctx = { width: number; recs: Rec[]; kids: Map<number, Rec[]>; byId: Map<number, Rec> };
type FindingInput = { check: CheckName; selector: string; expected: string; fix: string; boxes: Box[]; severity?: Severity; [k: string]: unknown };
const mk = (c: Ctx, f: FindingInput): Finding => ({ severity: SOFT.has(f.check) ? "soft" : "hard", width: c.width, ...f });

export function grid4(c: Ctx): Finding[] {
  const groups = new Map<string, { f: Finding; n: number }>();
  const names = { pad: ["padding-top", "padding-right", "padding-bottom", "padding-left"], mar: ["margin-top", "margin-right", "margin-bottom", "margin-left"], gap: ["row-gap", "column-gap"] } as const;
  for (const r of c.recs) {
    for (const kind of ["pad", "mar", "gap"] as const) {
      const sides = new Map<number, string[]>();
      r[kind].forEach((v, k) => {
        if (v === null || Math.abs(v) <= TOL.hairline) return;
        if (kind === "gap" && k === 1 && r.gap[0] === v) return;
        const a = Math.abs(v), d = a % TOL.grid, off = Math.min(d, TOL.grid - d);
        if (off <= TOL.gridOff) return;
        const l = sides.get(r2(v)) ?? [];
        l.push(names[kind][k]);
        sides.set(r2(v), l);
      });
      for (const [v, props] of sides) {
        const property = props.join("+");
        const key = `${r.selector}|${property}|${v}`;
        const seen = groups.get(key);
        if (seen) { seen.n++; continue; }
        const a = Math.abs(v), d = a % TOL.grid, off = Math.min(d, TOL.grid - d);
        const lo = Math.floor(a / TOL.grid) * TOL.grid, hi = lo + TOL.grid;
        const sign = v < 0 ? -1 : 1;
        groups.set(key, { n: 1, f: mk(c, { check: "grid4", selector: r.selector, property, value: v, off_by: r2(off), nearest: [sign * lo, sign * hi], count: 1, expected: `a multiple of ${TOL.grid} px (${sign * lo} or ${sign * hi})`, fix: `Set ${props.join(", ")} to ${sign * (a - lo < hi - a ? lo : hi)} px, the nearest step of the ${TOL.grid} px grid (use the --ds-space-* scale), or write down why this one is off the grid.`, boxes: [box(r)] }) });
      }
    }
  }
  return [...groups.values()].map(({ f, n }) => ({ ...f, count: n }));
}

const flowKids = (c: Ctx, parent: number): Rec[] => (c.kids.get(parent) ?? []).filter((k) => k.pos !== "absolute" && k.pos !== "fixed" && k.disp !== "inline" && k.disp !== "contents" && k.w > 0 && k.h > 0);

export function rhythm(c: Ctx): Finding[] {
  const out: Finding[] = [];
  for (const [pid, all] of c.kids) {
    const parent = c.byId.get(pid);
    const kids = flowKids(c, pid).sort((a, b) => a.y - b.y || a.x - b.x);
    if (kids.length < TOL.rhythmMin) continue;
    const explicit = parent && (parent.disp.includes("grid") || (parent.disp.includes("flex") && parent.dir.startsWith("column")));
    const runs: Rec[][] = [];
    if (explicit) runs.push(kids);
    else for (const k of kids) { const run = runs.at(-1); if (run && sigOf(run[0]) === sigOf(k)) run.push(k); else runs.push([k]); }
    for (const run of runs) {
      if (run.length < TOL.rhythmMin) continue;
      let stack = true;
      for (let i = 0; i + 1 < run.length; i++) if (run[i + 1].y < run[i].y + run[i].h - 0.5) stack = false;
      if (!stack) continue;
      const gaps = run.slice(0, -1).map((k, i) => r2(run[i + 1].y - (k.y + k.h)));
      const sd = stdev(gaps);
      if (sd <= TOL.rhythmStdev) continue;
      const m = r2(mean(gaps));
      const common = r2(gaps.sort((a, b) => gaps.filter((v) => v === b).length - gaps.filter((v) => v === a).length)[0]);
      out.push(mk(c, { check: "rhythm", selector: `${parent?.selector ?? "body"} > ${sigOf(run[0])}`, gaps: run.slice(0, -1).map((k, i) => r2(run[i + 1].y - (k.y + k.h))), mean: m, stdev: r2(sd), items: run.length, expected: `one gap (stdev of the gaps at most ${TOL.rhythmStdev} px)`, fix: `Give the ${run.length} items one gap: set gap: ${Math.round(common / 4) * 4}px on the parent (a flex or grid column) and remove the margins that make ${[...new Set(gaps)].join(", ")} px.`, boxes: [union(run.map(box))] }));
      void all;
    }
  }
  return out;
}

export function nearMiss(c: Ctx): Finding[] {
  const seen = new Map<string, Finding>();
  for (const pid of c.kids.keys()) {
    const kids = flowKids(c, pid).slice(0, 30);
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i], b = kids[j];
      const pairs: { axis: string; v: [string, number][] }[] = [];
      if (a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5)
        pairs.push({ axis: "x", v: [["left edges", Math.abs(a.x - b.x)], ["right edges", Math.abs(a.x + a.w - (b.x + b.w))], ["centres", Math.abs(a.x + a.w / 2 - (b.x + b.w / 2))]] });
      if (a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5)
        pairs.push({ axis: "y", v: [["tops", Math.abs(a.y - b.y)], ["bottoms", Math.abs(a.y + a.h - (b.y + b.h))], ["centres", Math.abs(a.y + a.h / 2 - (b.y + b.h / 2))]] });
      for (const { axis, v } of pairs) {
        if (v.some(([, d]) => d < TOL.aligned)) continue;
        const [what, diff] = v.reduce((m, x) => (x[1] < m[1] ? x : m));
        if (diff < TOL.nearMin || diff > TOL.nearMax) continue;
        const key = `${a.selector}|${b.selector}|${axis}|${what}|${r1(diff)}`;
        if (seen.has(key)) { (seen.get(key)!.count as number)++; continue; }
        seen.set(key, mk(c, { check: "near-miss", selector: `${a.selector} / ${b.selector}`, axis, what, diff: r2(diff), a: axis === "x" ? r1(a.x) : r1(a.y), b: axis === "x" ? r1(b.x) : r1(b.y), count: 1, expected: `the ${what} equal (0 px) or clearly apart (over ${TOL.nearMax} px)`, fix: `Make the ${what} of the two the same: ${axis === "x" ? "give both the same left padding or margin, or the same width" : "align them (align-items on the row), or give both the same height"}. ${r2(diff)} px apart reads as a mistake, not a choice.`, boxes: [box(a), box(b)] }));
      }
    }
  }
  return [...seen.values()];
}

export function rowLock(c: Ctx): Finding[] {
  const out: Finding[] = [];
  const descendants = (k: Rec): Map<string, Rec> => {
    const found = new Map<string, Rec>();
    const walk = (r: Rec, path: string, depth: number) => {
      if (depth > 4 || found.size > 60) return;
      const counts = new Map<string, number>();
      for (const d of c.kids.get(r.i) ?? []) {
        const n = (counts.get(sigOf(d)) ?? 0) + 1;
        counts.set(sigOf(d), n);
        const p = `${path} > ${sigOf(d)}${n > 1 ? `#${n}` : ""}`;
        found.set(p, d);
        walk(d, p, depth + 1);
      }
    };
    walk(k, "", 0);
    return found;
  };
  for (const [pid] of c.kids) {
    const parent = c.byId.get(pid);
    if (!parent || !(parent.disp.includes("flex") && !parent.dir.startsWith("column")) && !parent.disp.includes("grid")) continue;
    const kids = flowKids(c, pid).sort((a, b) => a.y - b.y || a.x - b.x);
    const rows: Rec[][] = [];
    for (const k of kids) {
      const row = rows.find((r) => Math.abs(k.y - r[0].y) < 0.5 * Math.min(k.h, r[0].h) && (k.x >= r.at(-1)!.x + r.at(-1)!.w - 0.5 || k.x + k.w <= r[0].x + 0.5));
      if (row) row.push(k); else rows.push([k]);
    }
    for (const row of rows) {
      if (row.length < 2) continue;
      const align = parent.ai;
      const ys = (k: Rec) => (align === "center" ? k.y + k.h / 2 : /end/.test(align) ? k.y + k.h : k.y);
      const word = align === "center" ? "centres" : /end/.test(align) ? "bottoms" : "tops";
      const locked = row.filter((k) => (k.as === "auto" || k.as === "normal") && !k.cur);
      if (!/baseline/.test(align) && locked.length > 1) {
        const v = locked.map(ys), spread = Math.max(...v) - Math.min(...v);
        if (spread > TOL.rowLock) out.push(mk(c, { check: "row-lock", selector: parent.selector, kind: word, spread: r2(spread), rows: locked.map((k) => ({ selector: k.selector, value: r1(ys(k)) })), expected: `${word} of one row within ${TOL.rowLock} px`, fix: `The ${locked.length} items of this row do not sit on one line (${r2(spread)} px apart). Look for a margin or offset on one item, or align-items that differs; give the row one alignment.`, boxes: locked.map(box) }));
      }
      const sig = sigOf(row[0]);
      const peers = row.filter((k) => sigOf(k) === sig && !k.cur);
      if (peers.length < 2) continue;
      const maps = peers.map(descendants);
      for (const path of maps[0].keys()) {
        const found = peers.map((_, i) => maps[i].get(path)).filter((d): d is Rec => !!d);
        if (found.length < 2) continue;
        const useBase = found.every((d) => d.base !== null);
        const v = found.map((d) => (useBase ? d.base! : d.y)), spread = Math.max(...v) - Math.min(...v);
        if (spread > TOL.rowLock) out.push(mk(c, { check: "row-lock", selector: `${parent.selector} > ${sig}${path}`, kind: useBase ? "baselines" : "tops", spread: r2(spread), rows: found.map((d, i) => ({ selector: d.selector, value: r1(v[i]) })), expected: `the same ${useBase ? "baseline" : "top"} in every ${sig} of the row (within ${TOL.rowLock} px)`, fix: `In each ${sig} of this row the same part starts at a different height (${r2(spread)} px spread). Give the parts one height or one offset (a shared grid-template-rows with subgrid, or the same margin and fixed heights) so a row of cards reads as one line.`, boxes: found.map(box) }));
      }
    }
  }
  return out;
}

export function geometryFindings(c: Ctx, probe: Probe): Finding[] {
  const out: Finding[] = [];
  const boxOf = (sel: string): Box[] => { const r = c.recs.find((x) => x.selector === sel); return r ? [box(r)] : []; };
  const groups = new Map<string, Finding>();
  for (const f of judge(c.width, probe)) {
    const { check, selector, width: _w, fix, ...rest } = f as typeof f & Record<string, unknown>;
    void _w;
    const expected = check === "nested-radius" ? `${(f as { expected: number }).expected} px (parent radius minus inset, at least 0.6 of it)` : check === "small-target" ? "at least 44 x 44 px" : "at least 11 px";
    const key = `${check}|${selector}|${JSON.stringify({ ...rest, expected: undefined })}`;
    const seen = groups.get(key);
    if (seen) { seen.count = (seen.count as number) + 1; continue; }
    groups.set(key, mk(c, { check, selector, ...rest, count: (rest as { count?: number }).count ?? 1, expected, fix, boxes: boxOf(selector) } as unknown as FindingInput));
  }
  out.push(...groups.values());
  return out;
}

export function contrast(c: Ctx): Finding[] {
  const groups = new Map<string, Finding>();
  for (const r of c.recs) {
    if (r.ownLen === 0 || r.dis) continue;
    const alpha = r.color[3] * r.op;
    if (alpha < 0.02) continue;
    const large = r.fs >= TOL.largePx || (r.fs >= TOL.largeBoldPx && r.fw >= 700);
    const need = large ? TOL.contrastLarge : TOL.contrast;
    if (!r.bg) {
      const key = `u|${r.selector}|${r.bgWhy}`;
      const seen = groups.get(key);
      if (seen) { seen.count = (seen.count as number) + 1; continue; }
      groups.set(key, mk(c, { check: "contrast", severity: "unknown", selector: r.selector, status: "unknown", why: `text over ${r.bgWhy ?? "an image"}`, color: hex(r.color as unknown as Rgb), size: r.fs, count: 1, expected: `${need}:1 (not measurable here)`, fix: `Check by eye on the zoom, or put a solid scrim of the page colour under the text: the maths needs one flat backdrop.`, boxes: [box(r)] }));
      continue;
    }
    const fg = over([r.color[0], r.color[1], r.color[2], alpha], r.bg);
    const ratio = contrastRatio(fg, r.bg);
    if (ratio >= need) continue;
    const key = `${r.selector}|${hex(fg)}|${hex(r.bg)}|${r.fs}`;
    const seen = groups.get(key);
    if (seen) { seen.count = (seen.count as number) + 1; continue; }
    groups.set(key, mk(c, { check: "contrast", selector: r.selector, ratio: r2(ratio), color: hex(fg), background: hex(r.bg), size: r.fs, weight: r.fw, large, count: 1, expected: `${need}:1 or more${large ? " (large text)" : ""}`, fix: `Text ${hex(fg)} on ${hex(r.bg)} is ${r2(ratio)}:1, under ${need}:1. Darken the text or lighten the backdrop until it reaches ${need}:1 (a role pair from the palette facet that passes), or make the text large (24 px, or 18.66 px bold) where 3:1 is allowed.`, boxes: [box(r)] }));
  }
  return [...groups.values()];
}

export function typeScale(c: Ctx): Finding[] {
  const out: Finding[] = [];
  const uses = new Map<number, { n: number; rec: Rec }>();
  for (const r of c.recs) if (r.ownLen > 0 && r.fs > 0) { const k = r1(r.fs); const u = uses.get(k); if (u) u.n++; else uses.set(k, { n: 1, rec: r }); }
  const sizes = [...uses.keys()].sort((a, b) => a - b);
  if (sizes.length > TOL.scaleMax)
    out.push(mk(c, { check: "type-scale", selector: "(page)", kind: "distinct sizes", distinct: sizes.length, sizes: sizes.map((s) => ({ size: s, uses: uses.get(s)!.n })), expected: `at most ${TOL.scaleMax} distinct font sizes`, fix: `${sizes.length} font sizes are in use (${sizes.join(", ")} px). Fold them into one scale of at most ${TOL.scaleMax} steps (the type facet's --ds-text-* roles).`, boxes: [box(uses.get(sizes[0])!.rec)] }));
  for (let i = 0; i + 1 < sizes.length; i++) {
    const ratio = sizes[i + 1] / sizes[i];
    if (ratio >= TOL.scaleStep) continue;
    out.push(mk(c, { check: "type-scale", selector: `${uses.get(sizes[i])!.rec.selector} / ${uses.get(sizes[i + 1])!.rec.selector}`, kind: "steps too close", sizes: [sizes[i], sizes[i + 1]], ratio: r2(ratio), expected: `a ratio of at least ${TOL.scaleStep} between neighbouring sizes`, fix: `${sizes[i]} px and ${sizes[i + 1]} px differ by ${r2((ratio - 1) * 100)} %: the eye reads one size drawn badly, not two steps. Use one of them for both.`, boxes: [box(uses.get(sizes[i])!.rec), box(uses.get(sizes[i + 1])!.rec)] }));
  }
  return out;
}

export function lineLength(c: Ctx): Finding[] {
  const out: Finding[] = [];
  const seen = new Set<string>();
  for (const r of c.recs) {
    if (!r.textBlock || r.cpl === null || r.tl < 20) continue;
    const tooLong = r.cpl > TOL.cplMax, tooShort = r.cpl < TOL.cplMin && r.lines > TOL.cplMinLines;
    if (!tooLong && !tooShort) continue;
    const key = `${r.selector}|${tooLong}|${Math.round(r.cpl)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const per = r.w / Math.max(r.cpl, 1);
    out.push(mk(c, { check: "line-length", selector: r.selector, kind: tooLong ? "too long" : "too short", chars_per_line: r1(r.cpl), lines: r.lines, text_length: r.tl, box_width: r1(r.w), font_size: r.fs, expected: `${TOL.cplMin} to ${TOL.cplMax} characters per line`, fix: tooLong ? `${r1(r.cpl)} characters per line is too long to track. Set max-width: 66ch (about ${Math.round(per * 66)} px here).` : `${r1(r.cpl)} characters per line over ${r.lines} lines is a column too narrow for a paragraph. Widen it to about ${Math.round(per * 45)} px (45 characters), or set the text in a shorter block.`, boxes: [box(r)] }));
  }
  return out;
}

export function opticalCentre(c: Ctx): Finding[] {
  const out: Finding[] = [];
  for (const r of c.recs) {
    if (!r.icon || r.holder < 0) continue;
    const h = c.byId.get(r.holder);
    if (!h) continue;
    const n = (v: number | null | undefined) => v ?? 0;
    const cb = { x: h.x + h.bw[3] + n(h.pad[3]), y: h.y + h.bw[0] + n(h.pad[0]), w: 0, h: 0 };
    cb.w = h.w - h.bw[3] - h.bw[1] - n(h.pad[3]) - n(h.pad[1]);
    cb.h = h.h - h.bw[0] - h.bw[2] - n(h.pad[0]) - n(h.pad[2]);
    const dx = r.x + r.w / 2 - (cb.x + cb.w / 2), dy = r.y + r.h / 2 - (cb.y + cb.h / 2);
    if (Math.abs(dx) <= TOL.optical && Math.abs(dy) <= TOL.optical) continue;
    out.push(mk(c, { check: "optical-centre", selector: r.selector, holder: h.selector, dx: r2(dx), dy: r2(dy), icon: { w: r1(r.w), h: r1(r.h) }, holder_content: { x: r1(cb.x), y: r1(cb.y), w: r1(cb.w), h: r1(cb.h) }, expected: `icon centre within ${TOL.optical} px of the holder's content-box centre`, fix: `The icon sits ${r2(dx)} px across and ${r2(dy)} px down from the centre of its holder. Centre it: display:grid; place-items:center on the holder, and remove margins or offsets on the icon.`, boxes: [box(r), box(h)] }));
  }
  return out;
}

export function overflow(c: Ctx, doc: PageMap["doc"]): Finding[] {
  const out: Finding[] = [];
  if (doc.sw > doc.cw + TOL.overflow) {
    const culprits = c.recs.filter((r) => !r.clipX && r.x + r.w > doc.cw + TOL.overflow).sort((a, b) => b.x + b.w - (a.x + a.w)).slice(0, 3);
    out.push(mk(c, { check: "overflow", selector: "(document)", kind: "sideways scroll", scroll_width: doc.sw, client_width: doc.cw, excess: doc.sw - doc.cw, culprits: culprits.map((r) => ({ selector: r.selector, right: r1(r.x + r.w) })), expected: "scrollWidth equal to clientWidth (no sideways scroll)", fix: `The page scrolls sideways by ${doc.sw - doc.cw} px at ${c.width} px wide. ${culprits.length ? `The widest box is ${culprits[0].selector}, ${r1(culprits[0].x + culprits[0].w)} px from the left.` : ""} Give it max-width: 100% and min-width: 0, or wrap what must be wide in its own scroller.`, boxes: culprits.length ? [box(culprits[0])] : [{ x: 0, y: 0, w: doc.cw, h: Math.min(doc.sh, 400) }] }));
  }
  const seen = new Set<string>();
  for (const r of c.recs) {
    if (r.sw <= r.cw + TOL.overflow || r.cw <= 0) continue;
    const hidden = r.ox === "hidden" || r.ox === "clip";
    if (r.ell && hidden && r.nameish && r.ownLen > 0) {
      if (seen.has(`e|${r.selector}`)) continue;
      seen.add(`e|${r.selector}`);
      out.push(mk(c, { check: "overflow", selector: r.selector, kind: "ellipsis on a name", scroll_width: r.sw, client_width: r.cw, hidden_px: r.sw - r.cw, expected: "a name or title shown whole", fix: `A name is cut with an ellipsis: ${r.sw - r.cw} px of it are hidden. Let it wrap (white-space: normal, a line clamp of 2) or widen its box; a name is not a place to save room.`, boxes: [box(r)] }));
    } else if (hidden && !r.ell && r.ownLen > 0) {
      if (seen.has(`c|${r.selector}`)) continue;
      seen.add(`c|${r.selector}`);
      out.push(mk(c, { check: "overflow", selector: r.selector, kind: "clipped text", scroll_width: r.sw, client_width: r.cw, hidden_px: r.sw - r.cw, expected: "no text cut off by its own box", fix: `Text is clipped by its box: ${r.sw - r.cw} px lie outside (overflow: ${r.ox}). Widen the box or let the text wrap.`, boxes: [box(r)] }));
    }
  }
  return out;
}

export function colourDrift(c: Ctx): Finding[] {
  const uses = new Map<string, { rgb: Rgb; n: number; roles: Set<string>; sel: string[] }>();
  const add = (rgb: Rgb, role: string, sel: string) => {
    const k = hex(rgb);
    const u = uses.get(k) ?? { rgb, n: 0, roles: new Set<string>(), sel: [] };
    u.n++; u.roles.add(role); if (u.sel.length < 3 && !u.sel.includes(sel)) u.sel.push(sel);
    uses.set(k, u);
  };
  for (const r of c.recs) {
    if (r.ownLen > 0 && r.color[3] * r.op >= 0.99) add([r.color[0], r.color[1], r.color[2]], "text", r.selector);
    if (r.own && r.own[3] >= 0.99) add([r.own[0], r.own[1], r.own[2]], "background", r.selector);
    if (r.bc && r.bc[3] >= 0.99 && r.bw.some((w) => w > 0)) add([r.bc[0], r.bc[1], r.bc[2]], "border", r.selector);
  }
  const list = [...uses.entries()].map(([h, u]) => ({ h, ...u, lab: lab(u.rgb) }));
  const out: Finding[] = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const d = deltaE2000(list[i].lab, list[j].lab);
    if (d >= TOL.deltaE) continue;
    const [keep, drop] = list[i].n >= list[j].n ? [list[i], list[j]] : [list[j], list[i]];
    const find = (u: { sel: string[] }) => c.recs.find((r) => r.selector === u.sel[0]);
    out.push(mk(c, { check: "colour-drift", selector: `${keep.sel[0]} / ${drop.sel[0]}`, colors: [keep.h, drop.h], delta_e: r2(d), uses: [keep.n, drop.n], roles: [[...keep.roles], [...drop.roles]], expected: `colours at least ${TOL.deltaE} delta E apart, or equal`, fix: `${drop.h} (${drop.n} uses) and ${keep.h} (${keep.n} uses) differ by delta E ${r2(d)}: nobody sees two colours. Use ${keep.h} for both, as one palette role.`, boxes: [find(keep), find(drop)].filter((r): r is Rec => !!r).map(box) }));
  }
  return out;
}

export function slopStack(c: Ctx): Finding[] {
  const out: Finding[] = [];
  const seen = new Set<string>();
  for (const r of c.recs) {
    const maxR = Math.max(r.rad.tl, r.rad.tr, r.rad.br, r.rad.bl);
    const border = r.bw.some((w) => w > 0) && !!r.bc && r.bc[3] > 0;
    if (!(border && r.shadow && r.fill && maxR > 0 && r.tl > 0 && r.w > TOL.cardW && r.h > TOL.cardH)) continue;
    if (seen.has(r.selector)) continue;
    seen.add(r.selector);
    out.push(mk(c, { check: "slop-stack", selector: r.selector, border: r1(Math.max(...r.bw)), shadow: r.shadow, fill: r.own ? hex([r.own[0], r.own[1], r.own[2]]) : "image", radius: r1(maxR), size: { w: r1(r.w), h: r1(r.h) }, expected: "a card separated by one device: a fill, or a border, or a shadow", fix: `This card is drawn four ways at once (a ${r1(Math.max(...r.bw))} px border, a shadow, a fill and ${r1(maxR)} px corners). Keep the fill and the radius; drop the border and the shadow, or keep one of them (guides/standards.md).`, boxes: [box(r)] }));
  }
  return out;
}

export function analyse(width: number, page: PageMap): Finding[] {
  const kids = new Map<number, Rec[]>();
  const byId = new Map<number, Rec>();
  for (const r of page.recs) { byId.set(r.i, r); const l = kids.get(r.p) ?? []; l.push(r); kids.set(r.p, l); }
  const c: Ctx = { width, recs: page.recs, kids, byId };
  return [...rowLock(c), ...overflow(c, page.doc), ...contrast(c), ...geometryFindings(c, page.geometry), ...opticalCentre(c), ...rhythm(c), ...nearMiss(c), ...slopStack(c), ...grid4(c), ...lineLength(c), ...typeScale(c), ...colourDrift(c)];
}

export function rank(findings: Finding[]): Finding[] {
  const magnitude = (f: Finding): number => Number((f.spread ?? f.excess ?? f.diff ?? (typeof f.ratio === "number" ? 21 - f.ratio : undefined) ?? f.stdev ?? f.off_by ?? f.delta_e ?? f.count) || 0);
  return [...findings].sort((a, b) => Number(a.severity === "unknown") - Number(b.severity === "unknown") || CHECKS.indexOf(a.check) - CHECKS.indexOf(b.check) || magnitude(b) - magnitude(a));
}

export type Verdict = "clean" | "minor" | "slop";
export function verdictOf(findings: Finding[]): Verdict {
  const real = findings.filter((f) => f.severity !== "unknown");
  return real.length === 0 ? "clean" : real.some((f) => f.severity === "hard") ? "slop" : "minor";
}
