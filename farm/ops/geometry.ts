import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { shoot } from "../lib/browser.ts";
import { paginate } from "../lib/search.ts";
import { atTarget, ofHouse } from "./target.ts";

export const TARGET_MIN = 44;
export const TEXT_MIN = 11;
export const RADIUS_TOLERANCE = 2;

export type GeometryFinding =
  | { check: "nested-radius"; width: number; selector: string; parent: string; corner: string; radius: number; parent_radius: number; inset: number; expected: number; fix: string }
  | { check: "small-target"; width: number; selector: string; w: number; h: number; text: string; fix: string }
  | { check: "small-text"; width: number; selector: string; size: number; text: string; count: number; fix: string };

const FIX = {
  "nested-radius": "Stop: a nested corner follows its parent. Measured rule (guides/standards.md section 2): inner = max(outer - inset, 0.6 x outer); take the --ds-radius-* step nearest that number (never a calc on a radius). A piece of 60 px or less may take its own size rule instead: 0.28 x its side, or a circle.",
  "small-target": `Stop: a control under ${TARGET_MIN} x ${TARGET_MIN} px is too small to touch. Give it min-width and min-height ${TARGET_MIN}px (padding or a larger hit area), keeping the measured visual size of the reference (guides/standards.md).`,
  "small-text": `Stop: text under ${TEXT_MIN} px does not read on a phone. Use the type facet's smallest step (--ds-text-2xs or larger), at least ${TEXT_MIN} px (guides/standards.md).`,
};

export const PROBE_HELPERS = `
  const name = (el) => {
    const parts = [];
    for (let e = el, i = 0; e && e !== document.body && i < 3; e = e.parentElement, i++) {
      const cls = [...e.classList].filter((c) => !c.startsWith("is-")).slice(0, 1);
      parts.unshift(e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (cls.length ? "." + cls[0] : ""));
      if (e.id) break;
    }
    return parts.join(" > ");
  };
  const visible = (el, r, s) => r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0;
  const fadedCache = new Map();
  const faded = (el) => {
    if (!el || el.nodeType !== 1) return false;
    if (fadedCache.has(el)) return fadedCache.get(el);
    const v = Number(getComputedStyle(el).opacity) === 0 || faded(el.parentElement);
    fadedCache.set(el, v);
    return v;
  };
  const away = new Map();
  const facesAway = (el) => {
    let a = el;
    while (a && a.nodeType === 1 && getComputedStyle(a).backfaceVisibility !== "hidden") a = a.parentElement;
    if (!a || a.nodeType !== 1) return false;
    if (away.has(a)) return away.get(a);
    let m = new DOMMatrix();
    for (let e = a; e && e.nodeType === 1; e = e.parentElement) { const t = getComputedStyle(e).transform; if (t && t !== "none") m = new DOMMatrix(t).multiply(m); }
    const v = m.m33 < 0;
    away.set(a, v);
    return v;
  };
  const shown = (el, r, s) => visible(el, r, s) && !(r.width <= 1 && r.height <= 1) && !faded(el) && !facesAway(el);
  const px = (v, along) => { const p = String(v).trim().split(/\\s+/)[0]; return p.endsWith("%") ? (parseFloat(p) / 100) * along : parseFloat(p) || 0; };
  const radii = (s, r) => {
    const raw = { tl: s.borderTopLeftRadius, tr: s.borderTopRightRadius, br: s.borderBottomRightRadius, bl: s.borderBottomLeftRadius };
    const v = {};
    for (const k in raw) { const parts = String(raw[k]).trim().split(/\\s+/); v[k] = Math.min(px(parts[0], r.width), px(parts[1] ?? parts[0], r.height)); }
    const f = Math.min(1, r.width / (v.tl + v.tr || 1), r.width / (v.bl + v.br || 1), r.height / (v.tl + v.bl || 1), r.height / (v.tr + v.br || 1));
    for (const k in v) v[k] = v[k] * f;
    return v;
  };
  const hairline = (s) => (s.backgroundColor === "rgba(0, 0, 0, 0)" || s.backgroundColor === "transparent") && s.backgroundImage === "none" &&
    [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].every((w) => parseFloat(w) <= 1) &&
    (!s.boxShadow || s.boxShadow === "none" || s.boxShadow.split(/,(?![^(]*\\))/).every((p) => /inset/.test(p) && (p.match(/-?\\d+(\\.\\d+)?px/g) || []).slice(0, 4).every((v) => Math.abs(parseFloat(v)) <= 1)));
  const draws = (el, s) => !hairline(s) && (el.tagName === "IMG" || el.tagName === "VIDEO" || el.tagName === "CANVAS" || el.tagName === "PICTURE" ||
    (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent") || s.backgroundImage !== "none" ||
    parseFloat(s.borderTopWidth) > 0 || (s.boxShadow && s.boxShadow !== "none"));
  const shapeFactor = (s, k) => {
    const prop = { tl: "cornerTopLeftShape", tr: "cornerTopRightShape", br: "cornerBottomRightShape", bl: "cornerBottomLeftShape" }[k];
    const v = String(s[prop] || s.cornerShape || "round").trim().split(/\\s+/)[0];
    if (!v || v === "round") return 1;
    if (v === "squircle") return 0.4;
    const m = /^superellipse\\(\\s*(-?[\\d.]+|infinity)\\s*\\)$/.exec(v);
    if (m) { const kk = m[1] === "infinity" ? Infinity : parseFloat(m[1]); if (!Number.isFinite(kk) || kk < 1) return null; if (kk === 1) return 1; return kk >= 2 ? 0.4 : 1 - 0.6 * (kk - 1); }
    return null;
  };
`;

export const GEOMETRY_SCAN = `
  const scanGeometry = (el, s, r, acc) => {
    if (draws(el, s)) {
      const mine = radii(s, r);
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ps = getComputedStyle(p);
        const pr = p.getBoundingClientRect();
        const theirs = radii(ps, pr);
        const clips = ps.overflow !== "visible" || ps.overflowX !== "visible";
        if (!(draws(p, ps) || clips) || !Object.values(theirs).some((x) => x > 0)) continue;
        const corners = { tl: [r.left - pr.left, r.top - pr.top], tr: [pr.right - r.right, r.top - pr.top], br: [pr.right - r.right, pr.bottom - r.bottom], bl: [r.left - pr.left, pr.bottom - r.bottom] };
        for (const k in corners) {
          const [dx, dy] = corners[k];
          const R = theirs[k];
          if (R <= 0 || dx < -0.5 || dy < -0.5 || Math.abs(dx - dy) > 2) continue;
          const inset = (dx + dy) / 2;
          if (inset >= R) continue;
          if (inset < 0.5 && clips) continue;
          const fMine = shapeFactor(s, k), fTheirs = shapeFactor(ps, k);
          if (fMine === null || fTheirs === null) continue;
          acc.radius.push({ selector: name(el), parent: name(p), corner: k, radius: Math.round(mine[k] * fMine * 10) / 10, parent_radius: Math.round(R * fTheirs * 10) / 10, inset: Math.round(inset * 10) / 10, side: Math.round(Math.min(r.width, r.height) * 10) / 10 });
        }
        break;
      }
    }
    const control = el.matches("button, [role=button], [role=tab], [role=switch], [role=menuitem], [role=checkbox], [role=radio], select, summary, input:not([type=hidden])") ||
      (el.matches("a[href]") && s.display !== "inline");
    const inLabel = el.matches("input, select") && el.closest("label");
    if (control && !inLabel && !el.closest("[aria-hidden=true]") && !(el.parentElement && el.parentElement.closest("button, a[href], [role=button], [role=tab]"))) {
      acc.targets.push({ selector: name(el), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, text: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40) });
    }
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(" ");
    if (own) acc.text.push({ selector: name(el), size: parseFloat(s.fontSize), text: own.slice(0, 40) });
  };
`;

const PROBE = `(() => {${PROBE_HELPERS}${GEOMETRY_SCAN}
  const acc = { radius: [], targets: [], text: [] };
  for (const el of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (!shown(el, r, s)) continue;
    scanGeometry(el, s, r, acc);
  }
  return acc;
})()`;

export type Probe = {
  radius: { selector: string; parent: string; corner: string; radius: number; parent_radius: number; inset: number }[];
  targets: { selector: string; w: number; h: number; text: string }[];
  text: { selector: string; size: number; text: string }[];
};

export function judge(width: number, p: Probe): GeometryFinding[] {
  const out: GeometryFinding[] = [];
  for (const r of p.radius) {
    const { side, ...rest } = r as typeof r & { side: number };
    const expected = Math.round(Math.max(r.parent_radius - r.inset, 0.6 * r.parent_radius) * 10) / 10;
    const ownSize = side <= 60 && (Math.abs(r.radius - 0.28 * side) <= RADIUS_TOLERANCE || r.radius >= side / 2 - 1);
    if (Math.abs(r.radius - expected) > RADIUS_TOLERANCE && !ownSize) out.push({ check: "nested-radius", width, ...rest, expected, fix: FIX["nested-radius"] });
  }
  for (const t of p.targets) if (t.w < TARGET_MIN - 0.5 || t.h < TARGET_MIN - 0.5) out.push({ check: "small-target", width, ...t, fix: FIX["small-target"] });
  const small = new Map<string, GeometryFinding & { check: "small-text" }>();
  for (const t of p.text) {
    if (!(t.size < TEXT_MIN - 0.01)) continue;
    const key = `${t.selector}|${t.size}`;
    const seen = small.get(key);
    if (seen) seen.count++;
    else small.set(key, { check: "small-text", width, selector: t.selector, size: t.size, text: t.text, count: 1, fix: FIX["small-text"] });
  }
  return [...out, ...small.values()];
}

export const geometry = defineOp({
  name: "geometry",
  title: "Check a page's geometry",
  description:
    `The render-time design guard: loads a page (an HTML file or a local URL) in the farm's browser at each width and reports nested-radius (a child inside a rounded parent whose corner radius is not max(parent radius - inset, 0.6 x parent radius) and not its own small-piece size rule, tolerance ${RADIUS_TOLERANCE} px), small-target (a button, tab, switch, form control or link laid out as a control under ${TARGET_MIN} x ${TARGET_MIN} px) and small-text (text under ${TEXT_MIN} px). Each finding has the selector, the numbers and the fix. Writes nothing. With project the target may be part:<name>, a real part of that house on its own stage. Use farm_slop_audit for the static signs (its defaults sign catches the habits a file shows without a browser).`,
  kind: "check",
  jobs: [1, 2, 4, 5, 8],
  input: z.strictObject({
    target: z.string().min(1).describe("An HTML file (absolute or relative to the farm root) or an http://127.0.0.1 / http://localhost URL; with project: part:<name>"),
    ...ofHouse,
    widths: z.array(z.number().int().min(200).max(4000)).min(1).max(4).default([390]).describe("Viewport widths in CSS pixels"),
    height: z.number().int().min(100).max(4000).default(844).describe("Viewport height in CSS pixels"),
    limit: z.number().int().min(1).max(200).default(100).describe("Findings per page"),
    offset: z.number().int().min(0).default(0).describe("Findings to skip, from next_offset of the last page"),
  }),
  example: { target: "remix/001-farm-home/directions/ledger/page.html", widths: [390] },
  async run({ target, project, config, theme, lang, widths, height, limit, offset }, { root }) {
    const read = (url: string) => shoot(widths.map((width) => ({ url, width, height, out: "", probe: PROBE, noImage: true })), { root });
    const done = await atTarget(root, { target, project, config, theme, lang }, read);
    const all = done.flatMap((d, i) => {
      if (!d.probe || typeof d.probe !== "object") throw new FarmError("The page could not be read.", "Check that the page loads in a browser, then try again.");
      return judge(widths[i], d.probe as Probe);
    });
    const by_check = { "nested-radius": 0, "small-target": 0, "small-text": 0 };
    for (const f of all) by_check[f.check]++;
    const { items, ...paging } = paginate(all, limit, offset);
    return {
      summary: all.length
        ? `${all.length} geometry finding(s) in ${target} at ${widths.join(", ")} px: ${by_check["nested-radius"]} nested radius, ${by_check["small-target"]} small target, ${by_check["small-text"]} small text.`
        : `${target} at ${widths.join(", ")} px: nested radii follow their parents, every control is at least ${TARGET_MIN} px, no text under ${TEXT_MIN} px.`,
      data: { target, widths, by_check, ...paging, findings: items },
      next: all.length ? ["Fix each finding from its numbers, then farm_geometry again; the count must reach 0", "farm_render: look at it"] : ["farm_slop_audit: the static signs", "farm_render: look at it"],
    };
  },
});

export const geometryOps: Op[] = [geometry];
