import { strict as assert } from "node:assert";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { call } from "../ops.ts";
import { details } from "../ops/details.ts";
import { geometry, judge } from "../ops/geometry.ts";
import { findOp } from "../ops/index.ts";
import { repo } from "./sandbox.ts";

const root = join(process.env.FARM_TEST_TMP ?? join(repo, "..", ".farm-test"), `geometry-${process.pid}-${Date.now()}`);
mkdirSync(root, { recursive: true });
after(() => rmSync(root, { recursive: true, force: true }));
const skip = process.env.FARM_TEST_NO_BROWSER === "1" ? "FARM_TEST_NO_BROWSER=1: the browser is not started" : false;
if (skip) console.log(`geometry.test: pages skipped (${skip})`);

type Data = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const page = (name: string, css: string, body: string) => {
  writeFileSync(join(root, name), `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font:16px/1.4 sans-serif}${css}</style></head><body>${body}</body></html>`);
  return name;
};

test("judge: a nested radius off by more than 2 px, a target under 44 px, text under 11 px; the near misses pass", () => {
  const f = judge(390, {
    radius: [
      { selector: "div.in", parent: "div.card", corner: "tl", radius: 24, parent_radius: 24, inset: 8 },
      { selector: "div.ok", parent: "div.card", corner: "tl", radius: 17, parent_radius: 24, inset: 8 },
    ],
    targets: [{ selector: "button.a", w: 80, h: 32, text: "Go" }, { selector: "button.b", w: 44, h: 44, text: "Ok" }],
    text: [{ selector: "small.a", size: 9, text: "tiny" }, { selector: "small.a", size: 9, text: "tiny 2" }, { selector: "p", size: 11, text: "fine" }],
  });
  assert.deepEqual(f.map((x) => `${x.check}:${x.selector}`), ["nested-radius:div.in", "small-target:button.a", "small-text:small.a"]);
  const r = f[0] as Data;
  assert.deepEqual([r.radius, r.parent_radius, r.inset, r.expected], [24, 24, 8, 16]);
  assert.equal((f[2] as Data).count, 2);
  for (const x of f) assert.match(x.fix, /^Stop:/);
});

test("geometry is in the operation table and refuses a page that is not local", async () => {
  assert.equal(findOp("geometry"), geometry);
  const r = await call(geometry, { target: "https://example.com" }, { root });
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.error, /not a local address/);
  const missing = await call(geometry, { target: "no/such.html" }, { root });
  assert.equal(missing.ok, false);
});

const BAD_CSS = `
.card { margin: 16px; padding: 8px; border-radius: 24px; background: #eee; }
.card__photo { height: 120px; border-radius: 24px; background: #888; }
.btn { height: 32px; padding: 0 16px; border: 0; border-radius: 8px; background: #333; color: #fff; font-size: 14px; }
.tiny { font-size: 9px; }`;
const CLEAN_CSS = `
.card { margin: 16px; padding: 8px; border-radius: 24px; background: #eee; }
.card__photo { height: 120px; border-radius: 16px; background: #888; }
.btn { min-width: 44px; height: 44px; padding: 0 16px; border: 0; border-radius: 8px; background: #333; color: #fff; font-size: 14px; }
.small { font-size: 12px; }
p a { color: #036; }`;
const BODY = (tiny: string) => `<div class="card"><div class="card__photo"></div><button class="btn">Book</button><p class="${tiny}">Next visit</p></div>`;

test("geometry on a page with a wrong nested radius, a 32 px button and 9 px text reports each, with numbers", { skip }, async () => {
  const r = await call(geometry, { target: page("bad.html", BAD_CSS, BODY("tiny")), widths: [390] }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  const d = r.data as Data;
  const radius = d.findings.find((f: Data) => f.check === "nested-radius" && /card__photo/.test(f.selector));
  assert.ok(radius, JSON.stringify(d.findings));
  assert.deepEqual([radius.radius, radius.parent_radius, radius.inset, radius.expected], [24, 24, 8, 16]);
  const target = d.findings.find((f: Data) => f.check === "small-target");
  assert.ok(target && target.h === 32 && /btn/.test(target.selector), JSON.stringify(d.findings));
  const text = d.findings.find((f: Data) => f.check === "small-text");
  assert.ok(text && text.size === 9 && /tiny/.test(text.selector), JSON.stringify(d.findings));
  assert.deepEqual(d.by_check, { "nested-radius": 2, "small-target": 1, "small-text": 1 });
});

test("geometry on the corrected page finds nothing", { skip }, async () => {
  const r = await call(geometry, { target: page("clean.html", CLEAN_CSS, BODY("small") + '<p>Read the <a href="#">notes</a></p>'), widths: [390] }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal((r.data as Data).total, 0, JSON.stringify((r.data as Data).findings));
  assert.match(r.summary, /nested radii follow their parents/);
});

test("corner-shape: a squircle is judged by the curve it draws (0.4 x its radius); a bevel is not an arc and is not judged", { skip }, async () => {
  const body = '<div class="p"><div class="c"></div></div>';
  const css = (shape: string) => `.p{position:absolute;left:20px;top:20px;width:300px;height:200px;border-radius:22px;background:#eee}.c{position:absolute;left:14px;top:14px;width:120px;height:80px;border-radius:33px;${shape};background:#0a0}`;
  const total = async (name: string, shape: string) => {
    const r = await call(geometry, { target: join(root, page(name, css(shape), body)), widths: [400] }, { root });
    assert.ok(r.ok, JSON.stringify(r));
    return (r.data as Data).total as number;
  };
  assert.ok((await total("shape-round.html", "corner-shape:round")) > 0, "a round 33 is flagged");
  const sq = await total("shape-squircle.html", "corner-shape:squircle");
  const bv = await total("shape-bevel.html", "corner-shape:bevel");
  const known = await total("shape-probe.html", "") >= 0;
  assert.ok(known);
  assert.equal(sq, 0, "a squircle 33 draws 13.2 and follows the rule");
  assert.equal(bv, 0, "a bevel is not an arc and is not judged");
});

test("geometry and details count the same small targets: not the 1 px link, not what is faded away", { skip }, async () => {
  const target = page("speck.html", ".sr { position: absolute; width: 1px; height: 1px; overflow: hidden; } .gone { opacity: 0; } a { display: block; } button { width: 20px; height: 20px; padding: 0; }", '<a class="sr" href="#main">Skip to content</a><div class="gone"><button>x</button></div><button>y</button>');
  const out = `details/.speck-${process.pid}`;
  try {
    const g = await call(geometry, { target: join(root, target), widths: [390] }, { root: repo });
    const d = await call(details, { target: join(root, target), widths: [390], out }, { root: repo });
    assert.equal((g.data as Data).by_check["small-target"], 1, JSON.stringify(g.data));
    assert.equal((d.data as Data).counts["small-target"], 1, JSON.stringify(d.data));
  } finally {
    rmSync(join(repo, out), { recursive: true, force: true });
  }
});
