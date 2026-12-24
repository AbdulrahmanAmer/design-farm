import { GEOMETRY_SCAN, PROBE_HELPERS } from "../ops/geometry.ts";

export function detailsProbe(select?: string): string {
  return String.raw`(() => {${PROBE_HELPERS}${GEOMETRY_SCAN}
  const SELECT = ${JSON.stringify(select ?? null)};
  const roots = SELECT ? [...document.querySelectorAll(SELECT)] : [document.body];
  if (!roots.length) return { error: "The selector " + SELECT + " matched nothing on the page." };
  const set = new Set();
  for (const root of roots) { if (root !== document.body) set.add(root); for (const el of root.querySelectorAll("*")) set.add(el); }
  const SKIP = /^(script|style|link|meta|head|noscript|template|title|base)$/i;
  const sx = window.scrollX, sy = window.scrollY;
  const rnd = (n) => Math.round(n * 100) / 100;

  const cv = document.createElement("canvas"); cv.width = cv.height = 1;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const cache = new Map();
  const rgba = (str) => {
    if (cache.has(str)) return cache.get(str);
    let v;
    const m = /^rgba?\(([^)]*)\)$/.exec(str);
    const parts = m ? m[1].split(",").map((x) => parseFloat(x)) : [];
    if (m && parts.length >= 3 && parts.every((x) => Number.isFinite(x))) v = [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
    else { g.clearRect(0, 0, 1, 1); g.fillStyle = "#000"; g.fillStyle = str; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], rnd(d[3] / 255)]; }
    cache.set(str, v);
    return v;
  };
  const upx = (el, prop) => {
    try { const v = el.computedStyleMap().get(prop); return v && (v.unit === "px" || v.unit === "number") ? rnd(v.value) : null; }
    catch (e) { const f = parseFloat(getComputedStyle(el).getPropertyValue(prop)); return Number.isFinite(f) ? rnd(f) : null; }
  };
  const backdrop = (el, s) => {
    const layers = [];
    let opaque = null;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const es = e === el ? s : getComputedStyle(e);
      if (es.backgroundImage !== "none") return { why: /gradient/.test(es.backgroundImage) ? "a gradient" : "an image" };
      const c = rgba(es.backgroundColor);
      if (c[3] >= 0.999) { opaque = c; break; }
      if (c[3] > 0) layers.push(c);
    }
    let base = opaque ? [opaque[0], opaque[1], opaque[2]] : [255, 255, 255];
    for (const c of layers.reverse()) base = [0, 1, 2].map((k) => c[k] * c[3] + base[k] * (1 - c[3]));
    return { rgb: base.map((v) => Math.round(v * 10) / 10) };
  };
  const clipCache = new WeakMap();
  const clipsX = (el) => {
    if (!el || el === document.documentElement) return false;
    if (clipCache.has(el)) return clipCache.get(el);
    const v = (el !== document.body && getComputedStyle(el).overflowX !== "visible") || clipsX(el.parentElement);
    clipCache.set(el, v);
    return v;
  };
  const metrics = new Map();
  const fontMetrics = (s) => {
    const font = s.fontStyle + " " + s.fontWeight + " " + s.fontSize + " " + s.fontFamily;
    if (!metrics.has(font)) { g.font = font; const m = g.measureText("Hg"); metrics.set(font, [m.fontBoundingBoxAscent || parseFloat(s.fontSize) * 0.9, m.fontBoundingBoxDescent || parseFloat(s.fontSize) * 0.25]); }
    return metrics.get(font);
  };
  const BLOCKISH = /^(block|flow-root|list-item|table-cell)$/;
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

  const recs = [], idx = new Map(), els = [], acc = { radius: [], targets: [], text: [] };
  for (const el of set) {
    if (SKIP.test(el.tagName)) continue;
    if (el.tagName.toLowerCase() !== "svg" && el.closest("svg")) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (!visible(el, r, s) || (r.width <= 1 && r.height <= 1) || faded(el) || facesAway(el)) continue;
    scanGeometry(el, s, r, acc);
    let p = -1;
    for (let a = el.parentElement; a; a = a.parentElement) if (idx.has(a)) { p = idx.get(a); break; }
    const inline = s.display === "inline";
    const flexGrid = /flex|grid/.test(s.display);
    const sides = (names, drop) => names.map((n, k) => (drop && inline && (k === 0 || k === 2) ? null : upx(el, n)));
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(" ");
    const lhPx = /^[\d.]+px$/.test(s.lineHeight) ? parseFloat(s.lineHeight) : null;
    const fs = parseFloat(s.fontSize);
    const bw = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].map((v) => parseFloat(v) || 0);
    const bside = ["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor"][Math.max(0, bw.findIndex((w) => w > 0))];
    const ownBg = rgba(s.backgroundColor);
    const shadowParts = s.boxShadow && s.boxShadow !== "none" ? s.boxShadow.split(/,(?![^(]*\))/).filter((x) => !/inset/.test(x)) : [];
    const rec = {
      i: recs.length, p, selector: name(el), tag: el.tagName.toLowerCase(), cls: [...el.classList].find((c) => !c.startsWith("is-")) || "",
      x: rnd(r.left + sx), y: rnd(r.top + sy), w: rnd(r.width), h: rnd(r.height),
      pad: sides(["padding-top", "padding-right", "padding-bottom", "padding-left"], true), mar: sides(["margin-top", "margin-right", "margin-bottom", "margin-left"], true),
      gap: flexGrid ? [upx(el, "row-gap"), upx(el, "column-gap")] : [null, null],
      rad: radii(s, r), fs, lh: lhPx, fw: parseInt(s.fontWeight, 10) || 400,
      color: rgba(s.color), op: 1, bg: null, bgWhy: null,
      own: ownBg[3] > 0 ? ownBg : null, fill: ownBg[3] > 0 || s.backgroundImage !== "none",
      bw, bc: bw.some((w) => w > 0) ? rgba(s[bside]) : null, shadow: shadowParts.length ? shadowParts.join(",").trim().slice(0, 80) : null,
      disp: s.display, dir: s.flexDirection, ai: s.alignItems, as: s.alignSelf, pos: s.position,
      ownLen: own.length, tl: Math.min(5000, el.textContent.trim().length), textBlock: false, lines: 1, cpl: null, base: null,
      sw: el.scrollWidth, cw: el.clientWidth, ox: s.overflowX, ell: s.textOverflow === "ellipsis",
      nameish: /^h[1-6]$/i.test(el.tagName) || el.getAttribute("role") === "heading" || /name|title|heading|headline/i.test(el.getAttribute("class") || ""),
      clipX: clipsX(el.parentElement), dis: !!el.closest(":disabled, [aria-disabled=true]"),
      icon: false, holder: -1,
      cur: el.matches('[aria-current]:not([aria-current="false"]), [aria-selected="true"], [aria-pressed="true"], .is-active, .active'),
    };
    for (const a of ["pad", "mar"]) rec[a] = rec[a].map((v) => v);
    for (const k in rec.rad) rec.rad[k] = rnd(rec.rad[k]);
    if (own) {
      let o = 1;
      for (let a = el; a && a.nodeType === 1; a = a.parentElement) o *= Number(getComputedStyle(a).opacity);
      rec.op = rnd(o);
      const b = backdrop(el, s);
      if (b.rgb) rec.bg = b.rgb; else rec.bgWhy = b.why;
      const [asc, desc] = fontMetrics(s);
      const line = lhPx ?? asc + desc;
      rec.base = rnd(rec.y + (inline ? asc : bw[0] + (rec.pad[0] || 0) + (line - (asc + desc)) / 2 + asc));
    }
    if (BLOCKISH.test(s.display) && own && [...el.children].every((c) => /^inline/.test(getComputedStyle(c).display) || c.tagName === "BR")) {
      const text = (el.innerText || "").replace(/\s+/g, " ").trim();
      const rg = document.createRange(); rg.selectNodeContents(el);
      const mids = [...rg.getClientRects()].filter((q) => q.width > 0).map((q) => (q.top + q.bottom) / 2).sort((a, b) => a - b);
      let lines = 0, last = -1e9;
      for (const m of mids) if (m - last > 0.5 * (lhPx ?? fs * 1.2)) { lines++; last = m; }
      rec.textBlock = text.length > 0;
      rec.tl = text.length;
      rec.lines = Math.max(1, lines);
      rec.cpl = text.length / rec.lines;
    }
    if (r.width <= 64 && r.height <= 64 && !own && (el.tagName.toLowerCase() === "svg" || el.tagName === "IMG" || /(^|[-_ ])icon($|[-_ ])/i.test(el.getAttribute("class") || ""))) rec.icon = true;
    idx.set(el, rec.i);
    recs.push(rec);
    els.push(el);
  }
  for (const rec of recs) {
    if (!rec.icon) continue;
    const el = els[rec.i];
    for (let a = el.parentElement, d = 0; a && a !== document.body && d < 2; a = a.parentElement, d++) {
      if (!idx.has(a)) continue;
      const as = getComputedStyle(a), ar = a.getBoundingClientRect();
      const surface = a.matches("button, a, [role=button], summary") || draws(a, as);
      if (!surface) continue;
      if (ar.width <= 160 && ar.height <= 160 && (a.innerText || "").trim() === "" && a.querySelectorAll("svg, img, [class*=icon]").length <= 1) rec.holder = idx.get(a);
      break;
    }
  }
  const own = recs.filter((r) => r.ownLen > 0 && r.bg);
  own.sort((a, b) => a.y - b.y);
  for (const rec of own) {
    const el = els[rec.i];
    const cx = Math.min(Math.max(rec.x + rec.w / 2 - sx, 0), innerWidth - 1);
    let cy = rec.y + rec.h / 2 - sy;
    if (cy >= innerHeight || cy < 0) { window.scrollTo(0, Math.max(0, rec.y + rec.h / 2 - innerHeight / 2)); cy = rec.y + rec.h / 2 - window.scrollY; }
    let below = false;
    for (const e of document.elementsFromPoint(cx, cy)) {
      const es = getComputedStyle(e);
      if (!below) { if (e === el) below = true; else continue; }
      if (e !== el && !e.contains(el) && (e.tagName === "IMG" || e.tagName === "VIDEO" || e.tagName === "CANVAS" || e.tagName === "PICTURE")) { rec.bg = null; rec.bgWhy = "an image"; break; }
      if (es.backgroundImage !== "none") { rec.bg = null; rec.bgWhy = /gradient/.test(es.backgroundImage) ? "a gradient" : "an image"; break; }
      if (rgba(es.backgroundColor)[3] >= 0.999) break;
    }
  }
  window.scrollTo(sx, sy);
  const d = document.documentElement;
  return { doc: { sw: d.scrollWidth, cw: d.clientWidth, sh: d.scrollHeight }, recs, geometry: acc };
})()`;
}
