import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { call } from "../ops.ts";
import { analyse, colourDrift, contrastRatio, deltaE2000, grid4, lab, luminance, rank, verdictOf, type Finding, type PageMap, type Rec } from "../lib/details-checks.ts";
import { details, numbersOf, REPORT_SOFT_CAP, reportOf } from "../ops/details.ts";
import { findOp } from "../ops/index.ts";
import { repo } from "./sandbox.ts";

const skip = process.env.FARM_TEST_NO_BROWSER === "1" ? "FARM_TEST_NO_BROWSER=1: the browser is not started" : false;
if (skip) console.log(`details.test: pages skipped (${skip})`);
const OUT = `details/.test-${process.pid}`;
after(() => rmSync(join(repo, OUT), { recursive: true, force: true }));

type Data = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const rec = (o: Partial<Rec> & { i: number }): Rec => ({
  p: -1, selector: "div", tag: "div", cls: "", x: 0, y: 0, w: 100, h: 40, pad: [0, 0, 0, 0], mar: [0, 0, 0, 0], gap: [null, null],
  rad: { tl: 0, tr: 0, br: 0, bl: 0 }, fs: 16, lh: 24, fw: 400, color: [26, 26, 26, 1], op: 1, bg: [255, 255, 255], bgWhy: null,
  own: null, fill: false, bw: [0, 0, 0, 0], bc: null, shadow: null, disp: "block", dir: "row", ai: "normal", as: "auto", pos: "static",
  ownLen: 0, tl: 0, textBlock: false, lines: 1, cpl: null, base: null, sw: 100, cw: 100, ox: "visible", ell: false, nameish: false,
  clipX: false, dis: false, icon: false, holder: -1, ...o,
});
const page = (recs: Rec[], doc = { sw: 390, cw: 390, sh: 800 }): PageMap => ({ doc, recs, geometry: { radius: [], targets: [], text: [] } });
const of = (check: string, f: Finding[]) => f.filter((x) => x.check === check);
const run = (recs: Rec[], doc?: { sw: number; cw: number; sh: number }) => analyse(390, page(recs, doc));
const parent = (o: Partial<Rec> = {}) => rec({ i: 0, selector: "div.parent", w: 390, h: 400, ...o });
const kid = (i: number, o: Partial<Rec> = {}) => rec({ p: 0, i, selector: `div.k${i}`, cls: "k", ...o });

test("colour maths: luminance, WCAG ratio and CIEDE2000 against published numbers", () => {
  assert.equal(luminance([255, 255, 255]), 1);
  assert.equal(Math.round(contrastRatio([0, 0, 0], [255, 255, 255])), 21);
  assert.ok(Math.abs(contrastRatio([0x77, 0x77, 0x77], [255, 255, 255]) - 4.48) < 0.01);
  assert.ok(Math.abs(contrastRatio([255, 255, 255], [0x4c, 0x94, 0xc8]) - 3.29) < 0.02);
  assert.ok(Math.abs(deltaE2000([50, 2.6772, -79.7751], [50, 0, -82.7485]) - 2.0425) < 1e-3);
  assert.ok(Math.abs(deltaE2000([50, 2.5, 0], [73, 25, -18]) - 27.1492) < 1e-3);
  assert.ok(deltaE2000(lab([0x77, 0x77, 0x77]), lab([0x78, 0x78, 0x78])) < 0.5);
  assert.ok(deltaE2000(lab([0x77, 0x77, 0x77]), lab([0x99, 0x99, 0x99])) > 3);
});

test("1 grid4: a 6 px padding fires once, naming its four sides; 0, 1 px, 4 px multiples, auto and a half pixel do not", () => {
  const f = grid4({ width: 390, recs: [rec({ i: 0, pad: [6, 6, 6, 6], mar: [0, 1, 4, null], gap: [12.4, 8] })], kids: new Map(), byId: new Map() });
  assert.deepEqual(f.map((x) => `${x.property}=${x.value}`), ["padding-top+padding-right+padding-bottom+padding-left=6"]);
  const two = grid4({ width: 390, recs: [rec({ i: 0, pad: [10, 6, 10, 6], mar: [0, 0, 0, 0] })], kids: new Map(), byId: new Map() });
  assert.deepEqual(two.map((x) => `${x.property}=${x.value}`), ["padding-top+padding-bottom=10", "padding-right+padding-left=6"]);
  assert.deepEqual([f[0].off_by, f[0].nearest], [2, [4, 8]]);
  assert.match(f[0].fix, /4 px grid/);
});

test("2 rhythm: gaps 16/16/23 fire with the gaps and the stdev; equal gaps and a 1 px wobble do not", () => {
  const stack = (gaps: number[]) => {
    let y = 0;
    const kids = [kid(1, { y, h: 40 })];
    for (const [k, g] of gaps.entries()) { y += 40 + g; kids.push(kid(k + 2, { y, h: 40 })); }
    return [parent(), ...kids];
  };
  const f = of("rhythm", run(stack([16, 16, 23])));
  assert.equal(f.length, 1);
  assert.deepEqual(f[0].gaps, [16, 16, 23]);
  assert.ok(Math.abs((f[0].stdev as number) - 3.29) < 0.01, String(f[0].stdev));
  assert.equal(of("rhythm", run(stack([16, 16, 16]))).length, 0);
  assert.equal(of("rhythm", run(stack([16, 16.5, 16]))).length, 0);
  assert.equal(of("rhythm", run(stack([16, 23]))).length, 1, "three siblings, gaps 16 and 23: stdev 3.5");
  assert.equal(of("rhythm", run(stack([23]))).length, 0, "two siblings are not a rhythm");
});

test("3 near-miss: edges 2 px apart fire; 0, 0.5, 4 and a shared centre do not", () => {
  const two = (b: Partial<Rec>) => [parent(), kid(1, { x: 16, y: 0, w: 200, h: 40, selector: "div.a", cls: "a" }), kid(2, { y: 56, w: 200, h: 40, selector: "div.b", cls: "b", ...b })];
  const hit = of("near-miss", run(two({ x: 18 })));
  assert.equal(hit.length, 1);
  assert.deepEqual([hit[0].what, hit[0].diff], ["left edges", 2]);
  for (const x of [16, 16.5, 20]) assert.equal(of("near-miss", run(two({ x }))).length, 0, `x=${x}`);
  assert.equal(of("near-miss", run(two({ x: 66, w: 100 }))).length, 0);
  const row = (b: Partial<Rec>) => [parent(), kid(1, { x: 0, y: 0, w: 100, h: 40, selector: "div.a", cls: "a" }), kid(2, { x: 120, w: 100, h: 40, selector: "div.b", cls: "b", ...b })];
  assert.deepEqual([of("near-miss", run(row({ y: 2 })))[0]?.what, of("near-miss", run(row({ y: 2 })))[0]?.diff], ["tops", 2]);
  assert.equal(of("near-miss", run(row({ y: 10, h: 20 }))).length, 0, "centres equal");
});

test("4 row-lock: a card whose arch is 30 px lower fires on the arch, the top and the name; equal rows do not", () => {
  const cards = (archOffset: number) => {
    const g = parent({ disp: "grid", selector: "section.plants" });
    const mkCard = (i: number, x: number, off: number) => [
      rec({ i, p: 0, selector: "article.plant", tag: "article", cls: "plant", x, y: 0, w: 180, h: 160 }),
      rec({ i: i + 1, p: i, selector: "div.plant__arch", cls: "plant__arch", x: x + 8, y: 8 + off, w: 164, h: 80 }),
      rec({ i: i + 2, p: i, selector: "h3.plant__name", tag: "h3", cls: "plant__name", x: x + 8, y: 88 + off, w: 164, h: 20, ownLen: 5, base: 100 + off }),
    ];
    return [g, ...mkCard(1, 0, 0), ...mkCard(4, 200, archOffset)];
  };
  const f = of("row-lock", run(cards(30)));
  const arch = f.find((x) => /plant__arch/.test(x.selector))!;
  assert.deepEqual([arch.kind, arch.spread, (arch.rows as { value: number }[]).map((r) => r.value)], ["tops", 30, [8, 38]]);
  const name = f.find((x) => /plant__name/.test(x.selector))!;
  assert.deepEqual([name.kind, name.spread], ["baselines", 30]);
  assert.equal(of("row-lock", run(cards(0))).length, 0);
  assert.equal(of("row-lock", run(cards(1))).length, 0, "1 px is within tolerance");
  const lowered = run(cards(0).map((r) => (r.i === 4 ? { ...r, y: 30 } : r)));
  assert.deepEqual(of("row-lock", lowered).filter((x) => x.selector === "section.plants").map((x) => [x.kind, x.spread]), [["tops", 30]]);
  const centred = [parent({ disp: "flex", ai: "center" }), kid(1, { y: 0, h: 40 }), kid(2, { x: 120, y: 10, h: 20 })];
  assert.equal(of("row-lock", run(centred)).length, 0);
  const tabs = (cur: boolean) => {
    const g = parent({ disp: "flex", selector: "div.tabs" });
    const tab = (i: number, x: number, off: number, c = false) => [
      rec({ i, p: 0, selector: "a.tab", tag: "a", cls: "tab", x, y: 0, w: 60, h: 56, cur: c }),
      rec({ i: i + 1, p: i, selector: "svg.icon", tag: "svg", cls: "icon", x: x + 18, y: 8 + off, w: 24, h: 24 }),
    ];
    return [g, ...tab(1, 0, 0), ...tab(3, 70, -20, cur), ...tab(5, 140, 0)];
  };
  assert.equal(of("row-lock", run(tabs(true))).length, 0, "aria-current tab raised on purpose");
  assert.deepEqual(of("row-lock", run(tabs(false))).map((x) => x.spread), [20]);
});

test("6 contrast: white on #4C94C8 at 13 px fires at 3.29; large text needs 3; text over an image is unknown, not a pass", () => {
  const text = (o: Partial<Rec>) => [parent(), kid(1, { ownLen: 10, selector: "p.low", ...o })];
  const f = of("contrast", run(text({ color: [255, 255, 255, 1], bg: [0x4c, 0x94, 0xc8], fs: 13 })));
  assert.equal(f.length, 1);
  assert.ok(Math.abs((f[0].ratio as number) - 3.29) < 0.02, String(f[0].ratio));
  assert.equal(f[0].background, "#4c94c8");
  assert.equal(of("contrast", run(text({ color: [255, 255, 255, 1], bg: [0x4c, 0x94, 0xc8], fs: 24 }))).length, 0, "24 px counts as large: 3.29 >= 3");
  assert.equal(of("contrast", run(text({ color: [255, 255, 255, 1], bg: [0x4c, 0x94, 0xc8], fs: 19, fw: 700 }))).length, 0, "18.66 px bold is large");
  assert.equal(of("contrast", run(text({ color: [255, 255, 255, 1], bg: [0x4c, 0x94, 0xc8], fs: 19, fw: 400 }))).length, 1);
  assert.equal(of("contrast", run(text({ color: [26, 26, 26, 1] }))).length, 0);
  assert.equal(of("contrast", run(text({ color: [255, 255, 255, 0] }))).length, 0, "transparent text is skipped");
  const unknown = of("contrast", run(text({ color: [255, 255, 255, 1], bg: null, bgWhy: "an image" })));
  assert.deepEqual([unknown[0].severity, unknown[0].status], ["unknown", "unknown"]);
  assert.equal(verdictOf(unknown), "clean", "an unknown is not a finding above tolerance");
  assert.equal(of("contrast", run(text({ color: [0, 0, 0, 0.4], bg: [255, 255, 255] }))).length, 1);
});

test("7 type-scale: eight sizes fire; 16 and 16.5 are too close; a clean scale does not", () => {
  const sizes = (list: number[]) => [parent(), ...list.map((s, k) => kid(k + 1, { fs: s, ownLen: 4, selector: `p.s${s}` }))];
  const many = of("type-scale", run(sizes([11, 12, 14, 16, 18, 20, 24, 32])));
  assert.deepEqual(many.map((x) => [x.kind, x.distinct]), [["distinct sizes", 8]]);
  const close = of("type-scale", run(sizes([12, 16, 16.5, 24])));
  assert.deepEqual(close.map((x) => [x.kind, x.ratio]), [["steps too close", 1.03]]);
  assert.equal(of("type-scale", run(sizes([12, 14, 16, 20, 24, 32, 40]))).length, 0, "seven sizes, every step 1.14 or more");
});

test("8 line-length: 120 characters per line fires, 12 over 4 lines fires, 66 does not; a short label never", () => {
  const block = (o: Partial<Rec>) => [parent(), kid(1, { textBlock: true, tl: 240, selector: "p.body", ...o })];
  assert.deepEqual(of("line-length", run(block({ cpl: 120, lines: 2, w: 900 }))).map((x) => x.kind), ["too long"]);
  assert.deepEqual(of("line-length", run(block({ cpl: 12, lines: 4, w: 100 }))).map((x) => x.kind), ["too short"]);
  assert.equal(of("line-length", run(block({ cpl: 12, lines: 2, w: 100 }))).length, 0, "two lines or fewer is not a paragraph");
  assert.equal(of("line-length", run(block({ cpl: 66, lines: 4 }))).length, 0);
  assert.equal(of("line-length", run(block({ cpl: 12, lines: 4, tl: 12 }))).length, 0);
});

test("9 optical-centre: an icon 3 px right of its holder's content-box centre fires; padding moves the centre", () => {
  const icon = (x: number, holder: Partial<Rec> = {}) => [rec({ i: 0, selector: "div.ring", w: 44, h: 44, ...holder }), rec({ i: 1, p: 0, selector: "svg", tag: "svg", x, y: 12, w: 20, h: 20, icon: true, holder: 0 })];
  const f = of("optical-centre", run(icon(15)));
  assert.deepEqual([f[0].dx, f[0].dy], [3, 0]);
  assert.equal(of("optical-centre", run(icon(12))).length, 0);
  assert.equal(of("optical-centre", run(icon(12.9))).length, 0, "under 1 px");
  assert.equal(of("optical-centre", run(icon(8, { pad: [0, 8, 0, 0] }))).length, 0, "8 px of right padding moves the content centre 4 px left, to 18: the icon is centred at x 8");
  assert.equal(of("optical-centre", run(icon(12, { pad: [0, 8, 0, 0] }))).length, 1);
});

test("10 overflow: sideways scroll, clipped text and an ellipsis on a name fire; an ellipsis on a plain line does not", () => {
  const f = run([parent(), kid(1, { x: 0, w: 900 })], { sw: 900, cw: 390, sh: 800 });
  const side = of("overflow", f).find((x) => x.kind === "sideways scroll")!;
  assert.deepEqual([side.scroll_width, side.client_width, side.excess], [900, 390, 510]);
  assert.equal(of("overflow", run([parent(), kid(1)])).length, 0);
  const ell = (o: Partial<Rec>) => of("overflow", run([parent(), kid(1, { ox: "hidden", ell: true, ownLen: 20, sw: 240, cw: 100, ...o })]));
  assert.deepEqual(ell({ nameish: true }).map((x) => [x.kind, x.hidden_px]), [["ellipsis on a name", 140]]);
  assert.equal(ell({ nameish: false }).length, 0);
  assert.deepEqual(ell({ ell: false }).map((x) => x.kind), ["clipped text"]);
  assert.equal(ell({ ox: "auto", ell: false }).length, 0, "a scroller is a choice");
});

test("11 colour-drift: #777 and #787878 are one colour twice; #777 and #999 are two", () => {
  const colours = (...c: number[]) => ({ width: 390, recs: c.map((v, k) => rec({ i: k, selector: `p.c${k}`, ownLen: 5, color: [v, v, v, 1] })), kids: new Map(), byId: new Map() });
  const f = colourDrift(colours(0x77, 0x78));
  assert.equal(f.length, 1);
  assert.ok((f[0].delta_e as number) < 0.5);
  assert.deepEqual(f[0].colors, ["#777777", "#787878"]);
  assert.equal(colourDrift(colours(0x77, 0x99)).length, 0);
  assert.equal(colourDrift(colours(0x77, 0x77)).length, 0, "equal is not a near-miss");
});

test("12 slop-stack: border, shadow, fill and radius on a card of text fire; dropping any one does not; a small chip does not", () => {
  const card = (o: Partial<Rec> = {}) => rec({ i: 0, w: 358, h: 80, tl: 20, bw: [1, 1, 1, 1], bc: [204, 204, 204, 1], shadow: "0px 2px 8px rgba(0, 0, 0, 0.1)", fill: true, own: [255, 255, 255, 1], rad: { tl: 12, tr: 12, br: 12, bl: 12 }, ...o });
  assert.equal(of("slop-stack", run([card()])).length, 1);
  for (const o of [{ bw: [0, 0, 0, 0] }, { shadow: null }, { fill: false, own: null }, { rad: { tl: 0, tr: 0, br: 0, bl: 0 } }, { w: 100 }, { h: 40 }, { tl: 0 }])
    assert.equal(of("slop-stack", run([card(o)])).length, 0, JSON.stringify(o));
});

test("the findings are ranked hard before soft, in the checks' order, and the verdict follows the worst", () => {
  const mix = [
    { check: "grid4", severity: "soft" }, { check: "contrast", severity: "hard" }, { check: "row-lock", severity: "hard" },
  ].map((f) => ({ ...f, width: 390, selector: "x", expected: "", fix: "", boxes: [] })) as Finding[];
  assert.deepEqual(rank(mix).map((f) => f.check), ["row-lock", "contrast", "grid4"]);
  assert.equal(verdictOf(mix), "slop");
  assert.equal(verdictOf([mix[0]]), "minor");
  assert.equal(verdictOf([]), "clean");
});

test("the report lists every finding worst first with its numbers and its fix", () => {
  const f = run([parent({ pad: [6, 0, 0, 0] }), kid(1, { x: 0, w: 900, pad: [0, 0, 0, 0] })], { sw: 900, cw: 390, sh: 800 });
  const ranked = rank(f);
  const counts = Object.fromEntries(["row-lock", "overflow", "contrast", "small-target", "small-text", "nested-radius", "optical-centre", "rhythm", "near-miss", "slop-stack", "grid4", "line-length", "type-scale", "colour-drift"].map((c) => [c, ranked.filter((x) => x.check === c).length]));
  const text = reportOf("t.html", [390], ranked, verdictOf(ranked), counts, { 390: 2 });
  assert.match(text, /Verdict: \*\*slop\*\*/);
  assert.ok(text.indexOf("## overflow") < text.indexOf("## grid4"), "hard checks come first");
  assert.match(text, /scroll_width=900, client_width=390, excess=510/);
  assert.match(text, /property=padding-top, value=6/);
  assert.match(numbersOf(ranked[0]), /\d/);
  const many = rank(run([parent(), ...Array.from({ length: 20 }, (_, k) => kid(k + 1, { selector: `div.g${k}`, x: 0, y: k * 50, pad: [6, 0, 0, 0] }))]));
  const grid = many.filter((x) => x.check === "grid4");
  assert.equal(grid.length, 20);
  const capped = reportOf("t.html", [390], many, verdictOf(many), { ...counts, grid4: 20 }, { 390: 21 });
  assert.equal((capped.match(/^- \[390\] `div\.g/gm) ?? []).length, REPORT_SOFT_CAP);
  assert.match(capped, new RegExp(`- ${20 - REPORT_SOFT_CAP} more grid4 finding\\(s\\) in findings.json`));
});

test("details is in the operation table, writes (so the Studio does not run it), and refuses a page that is not local", async () => {
  assert.equal(findOp("details"), details);
  assert.equal(details.kind, "write");
  const r = await call(details, { target: "https://example.com" }, { root: repo });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /not a local address/);
  assert.equal((await call(details, { target: "no/such.html" }, { root: repo })).ok, false);
  const outside = await call(details, { target: "farm/test/fixtures/details/clean.html", out: ".." }, { root: repo });
  assert.equal(outside.ok, false);
  if (!outside.ok) assert.match(outside.error, /outside the farm/);
});

test("the example page of the operation is the clean fixture, byte for byte", () => {
  assert.equal(readFileSync(join(repo, details.example.target as string), "utf8"), readFileSync(join(repo, "farm/test/fixtures/details/clean.html"), "utf8"));
});

const FAULTS = join(repo, "farm/test/fixtures/details/faults.html");
const CLEAN = join(repo, "farm/test/fixtures/details/clean.html");

test("the command line gates: the page with seeded faults exits 1 and every check fires with the right numbers", { skip }, () => {
  const out = `${OUT}/faults`;
  const r = spawnSync(process.execPath, [join(repo, "bin/farm.mjs"), "details", "--target", FAULTS, "--widths", "390", "--out", out], { cwd: repo, encoding: "utf8", timeout: 240000, maxBuffer: 64 << 20 });
  assert.equal(r.status, 1, r.stderr + r.stdout.slice(0, 500));
  const res = JSON.parse(r.stdout);
  assert.equal(res.ok, false);
  assert.equal(res.data.verdict, "slop");
  const file = JSON.parse(readFileSync(join(repo, out, "findings.json"), "utf8"));
  const all = file.findings as Finding[];
  const pick = (check: string, test?: (f: Finding) => boolean) => all.filter((f) => f.check === check && (!test || test(f)));
  const one = (check: string, test: (f: Finding) => boolean) => { const f = pick(check, test)[0]; assert.ok(f, `${check} did not fire as expected: ${JSON.stringify(pick(check)).slice(0, 600)}`); return f; };

  const g = one("grid4", (f) => f.value === 6 && /pad6/.test(f.selector));
  assert.deepEqual([g.property, g.off_by], ["padding-top+padding-right+padding-bottom+padding-left", 2]);
  const rh = one("rhythm", (f) => /div\.item/.test(f.selector));
  assert.deepEqual(rh.gaps, [16, 16, 23]);
  const nm = one("near-miss", (f) => /nm__a/.test(f.selector));
  assert.deepEqual([nm.what, nm.diff], ["left edges", 2]);
  const rl = one("row-lock", (f) => /plant__arch/.test(f.selector));
  assert.deepEqual([rl.kind, rl.spread], ["tops", 30]);
  one("row-lock", (f) => /plant__name/.test(f.selector));
  const nr = one("nested-radius", (f) => /inner/.test(f.selector));
  assert.deepEqual([nr.radius, nr.parent_radius, nr.inset], [24, 24, 8]);
  const st = one("small-target", (f) => /small/.test(f.selector));
  assert.deepEqual([st.w, st.h], [120, 36]);
  assert.equal(one("small-text", (f) => /tiny/.test(f.selector)).size, 9);
  const c = one("contrast", (f) => /low/.test(f.selector));
  assert.ok(Math.abs((c.ratio as number) - 3.29) < 0.02 && c.size === 13 && c.color === "#ffffff" && c.background === "#4c94c8", JSON.stringify(c));
  const over = pick("contrast").filter((f) => /over/.test(f.selector));
  assert.deepEqual(over.map((f) => [f.severity, f.status]), [["unknown", "unknown"]], "text over an image is unknown, not a 1:1 failure and not a pass: " + JSON.stringify(over));
  assert.equal(res.data.unknown, 1);
  const ts = pick("type-scale");
  assert.ok(ts.some((f) => f.kind === "distinct sizes" && (f.distinct as number) > 7), JSON.stringify(ts));
  assert.ok(ts.some((f) => f.kind === "steps too close" && JSON.stringify(f.sizes) === "[16,16.5]"), JSON.stringify(ts));
  const ll = pick("line-length");
  assert.ok(ll.some((f) => f.kind === "too long" && /wide/.test(f.selector) && (f.chars_per_line as number) > 75), JSON.stringify(ll));
  assert.ok(ll.some((f) => f.kind === "too short" && /narrow/.test(f.selector) && (f.chars_per_line as number) < 30), JSON.stringify(ll));
  const oc = one("optical-centre", (f) => /svg/.test(f.selector));
  assert.deepEqual([oc.dx, oc.dy], [3, 0]);
  const ov = pick("overflow");
  assert.ok(ov.some((f) => f.kind === "sideways scroll" && f.scroll_width === 916 && f.client_width === 390), JSON.stringify(ov));
  assert.ok(ov.some((f) => f.kind === "ellipsis on a name" && /title/.test(f.selector)), JSON.stringify(ov));
  const cd = one("colour-drift", (f) => JSON.stringify(f.colors) === '["#777777","#787878"]' || JSON.stringify(f.colors) === '["#787878","#777777"]');
  assert.ok((cd.delta_e as number) < 1);
  one("slop-stack", (f) => /stacked/.test(f.selector));

  for (const name of ["map-390.json", "shot-390@2x.png", "findings.json", "report.md"]) assert.ok(existsSync(join(repo, out, name)), name);
  const png = readFileSync(join(repo, out, "shot-390@2x.png"));
  assert.equal(png.readUInt32BE(16), 780, "device scale 2: 390 CSS px are 780 px");
  const zooms = all.filter((f) => f.zoom).map((f) => f.zoom as string);
  assert.ok(zooms.length >= 14 && zooms.every((z) => /^zoom\/\d\d-[a-z0-9-]+\.png$/.test(z) && existsSync(join(repo, out, z))), zooms.join(","));
  const map = JSON.parse(readFileSync(join(repo, out, "map-390.json"), "utf8"));
  const el = map.elements.find((e: Data) => e.selector === "section.pad6");
  assert.deepEqual([el.padding.top, el.padding.left, el.box.w, el.font_size, el.font_weight], [6, 6, 358, 16, 400]);
  assert.match(readFileSync(join(repo, out, "report.md"), "utf8"), /## row-lock[\s\S]*## grid4/);
  assert.ok(res.changed.includes(`${out}/report.md`));
  assert.ok(res.data.findings.length <= 50 && res.data.report === `${out}/report.md` && res.data.out === out);
  for (const k of ["row-lock", "overflow", "contrast", "small-target", "small-text", "nested-radius", "optical-centre", "rhythm", "near-miss", "slop-stack", "grid4", "line-length", "type-scale", "colour-drift"]) assert.ok(res.data.counts[k] > 0, `${k} has no finding`);
});

test("the clean page gives no finding at 390 and 820, ok true, verdict clean", { skip }, async () => {
  const r = await call(details, { target: CLEAN, widths: [390, 820], out: `${OUT}/clean` }, { root: repo });
  assert.ok(r.ok, JSON.stringify(r).slice(0, 2500));
  const d = r.data as Data;
  assert.equal(d.verdict, "clean");
  assert.equal(d.total, 0, JSON.stringify(d.findings).slice(0, 1500));
  assert.match(r.summary, /nothing above tolerance/);
});

test("--select maps only the part asked for; a selector that matches nothing is refused", { skip }, async () => {
  const r = await call(details, { target: FAULTS, widths: [390], select: "section.pad6", out: `${OUT}/select` }, { root: repo });
  const d = r.ok ? (r.data as Data) : (r as unknown as { data: Data }).data;
  assert.ok(d.findings.every((f: Finding) => f.check === "overflow" || /pad6/.test(f.selector)), JSON.stringify(d.findings.map((f: Finding) => f.selector)));
  assert.ok(d.findings.some((f: Finding) => f.check === "grid4" && /pad6/.test(f.selector)));
  const map = JSON.parse(readFileSync(join(repo, OUT, "select", "map-390.json"), "utf8"));
  assert.equal(map.elements.length, 1);
  const none = await call(details, { target: FAULTS, widths: [390], select: ".nothing-here", out: `${OUT}/none` }, { root: repo });
  assert.equal(none.ok, false);
  if (!none.ok) assert.match(none.error, /matched nothing/);
});

test("browser: only loopback DevTools addresses are accepted; the socket URL comes from /json/version and must be loopback too", async () => {
  const { createServer } = await import("node:http");
  const { browserSocketUrl, loopbackBrowser } = await import("../lib/browser.ts");
  for (const ok of ["http://127.0.0.1:9555", "http://localhost:9555/", "http://[::1]:9555"]) assert.doesNotThrow(() => loopbackBrowser(ok), ok);
  for (const bad of ["http://example.com:9555", "http://192.168.1.5:9555", "http://127.0.0.1.evil.com:9555", "file:///x", "not a url"]) assert.throws(() => loopbackBrowser(bad), /not a loopback address|not a valid browser address/, bad);
  let answer: unknown = {};
  const hits: string[] = [];
  const server = createServer((req, res) => { hits.push(req.url ?? ""); res.setHeader("content-type", "application/json"); res.end(JSON.stringify(answer)); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  try {
    answer = { webSocketDebuggerUrl: "ws://127.0.0.1:9555/devtools/browser/abc" };
    assert.equal(await browserSocketUrl(base), "ws://127.0.0.1:9555/devtools/browser/abc");
    assert.deepEqual(hits, ["/json/version"]);
    answer = { webSocketDebuggerUrl: "ws://evil.example/devtools/browser/abc" };
    await assert.rejects(browserSocketUrl(base), /not a loopback address/);
    answer = {};
    await assert.rejects(browserSocketUrl(base), /no webSocketDebuggerUrl/);
  } finally { server.close(); }
  await assert.rejects(browserSocketUrl("http://127.0.0.1:1"), /No browser answered/);
  const remote = await call(details, { target: "https://example.com", browser: "http://example.com:9555" }, { root: repo });
  assert.equal(remote.ok, false);
  if (!remote.ok) assert.match(remote.error, /not a loopback address/);
  const nobrowser = await call(details, { target: "https://example.com", browser: "http://127.0.0.1:1" }, { root: repo });
  assert.equal(nobrowser.ok, false);
  if (!nobrowser.ok) assert.match(nobrowser.error, /No browser answered/, "a remote https target gets past the local check when browser is given");
});
