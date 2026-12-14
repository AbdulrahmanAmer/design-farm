/**
 * farm_render against a throwaway copy of the farm: the refusals need no browser; the shots do (one browser behind
 * the lock wrapper when it exists). FARM_TEST_NO_BROWSER=1 skips the shots and says why.
 */
import { strict as assert } from "node:assert";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { call } from "../ops.ts";
import { render } from "../ops/render.ts";
import { findLockWrapper } from "../lib/browser.ts";
import { makeSandbox } from "./sandbox.ts";

const sandbox = makeSandbox("render");
after(() => sandbox.dispose());
const skip = process.env.FARM_TEST_NO_BROWSER === "1" ? "FARM_TEST_NO_BROWSER=1: the browser is not started" : false;
if (skip) console.log(`render.test: shots skipped (${skip})`);

const png = (path: string) => {
  const b = readFileSync(join(sandbox.root, path));
  assert.deepEqual([...b.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${path} is a PNG`);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};
const refused = async (input: object) => {
  const r = await call(render, input, { root: sandbox.root });
  assert.equal(r.ok, false, JSON.stringify(input));
  return r as { ok: false; error: string; hint: string };
};

test("under the browser lock already (HL_BROWSER_PROFILE set by the wrapper), render does not take the lock again", () => {
  const dir = makeSandbox("lockwrap").root;
  writeFileSync(join(dir, "browser.mjs"), "// stand-in for the lock wrapper\n");
  writeFileSync(join(dir, "browser.cmd"), "@echo off\n");
  writeFileSync(join(dir, "browser"), "#!/bin/sh\n");
  assert.equal(findLockWrapper({ PATH: dir }), join(dir, "browser.mjs"), "a wrapper on PATH is found");
  assert.equal(findLockWrapper({ PATH: dir, HL_BROWSER_PROFILE: join(dir, "profile") }), undefined, "inside the wrapper it would wait for its own lock");
});

test("a host that is not local is refused, with the hint", async () => {
  const r = await refused({ target: "https://example.com" });
  assert.match(r.error, /example\.com is not a local address/);
  assert.match(r.hint, /127\.0\.0\.1/);
  assert.match((await refused({ target: "http://192.168.0.5:8080/" })).error, /not a local address/);
  assert.match((await refused({ target: "http://127.0.0.1.evil.test/" })).error, /not a local address/);
  assert.match((await refused({ target: "file:///C:/Windows/win.ini" })).error, /not a local address|not a valid/);
});

test("exactly one of target and show; look flags only with show", async () => {
  assert.match((await refused({})).error, /Neither target nor show/);
  assert.match((await refused({ target: "x.html", show: "all" })).error, /Both target and show/);
  assert.match((await refused({ target: "x.html", recipe: "quiet-ink" })).error, /apply to show only/);
});

test("a missing file, a file that is not HTML, an unknown recipe or component, an out_dir outside the farm", async () => {
  assert.match((await refused({ target: "no/such/page.html" })).error, /No file/);
  assert.match((await refused({ target: "registry.json" })).error, /not an HTML file/);
  assert.match((await refused({ show: "all", recipe: "no-such-recipe" })).hint, /Known recipes/);
  assert.match((await refused({ show: "component:NoSuchThing" })).hint, /Registered components/);
  assert.match((await refused({ show: "all", mix: { palette: "no-such" } })).hint, /Known palette facets/);
  assert.match((await refused({ target: "remix/001-farm-home/directions/ledger/page.html", out_dir: ".." })).error, /outside the farm/);
  assert.equal((await call(render, { target: "remix/001-farm-home/directions/ledger/page.html", widths: [100] }, { root: sandbox.root })).ok, false, "a width under 200 is refused");
});

test("the example shot is a PNG of 1360 by 900", { skip }, async () => {
  const r = await call(render, render.example, { root: sandbox.root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(r.changed.length, 1);
  assert.match(r.changed[0], /^shots\/ledger-page\/ledger-page-1360\.png$/);
  assert.deepEqual(png(r.changed[0]), { width: 1360, height: 900 });
});

test("a remix direction is written as shot-1360.png and shot-390.png next to its page", { skip }, async () => {
  const dir = "remix/001-farm-home/directions/ledger";
  const wide = await call(render, { target: `${dir}/page.html`, widths: [1360], height: 900, out_dir: dir }, { root: sandbox.root });
  const narrow = await call(render, { target: `${dir}/page.html`, widths: [390], height: 844, out_dir: dir }, { root: sandbox.root });
  assert.ok(wide.ok && narrow.ok);
  assert.deepEqual(wide.changed, [`${dir}/shot-1360.png`]);
  assert.deepEqual(narrow.changed, [`${dir}/shot-390.png`]);
  assert.deepEqual(png(`${dir}/shot-390.png`), { width: 390, height: 844 });
});

test("two widths and a scale come out of one call, the whole page taller than the viewport", { skip }, async () => {
  const r = await call(render, { target: "remix/001-farm-home/directions/ledger/page.html", widths: [800, 400], height: 300, scale: 2, full_page: true }, { root: sandbox.root });
  assert.ok(r.ok, JSON.stringify(r));
  const [a, b] = (r.data as { files: { path: string; width: number; height: number }[] }).files;
  assert.equal(a.width, 1600);
  assert.equal(b.width, 800);
  assert.ok(a.height > 600, `a full page of ${a.height} px is taller than the 300 px viewport at scale 2`);
});

test("the stage shows a component in a look (a Studio server for the call, closed after)", { skip }, async () => {
  const r = await call(render, { show: "component:Badge", recipe: "quiet-ink", widths: [600], height: 400 }, { root: sandbox.root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.match(r.changed[0], /^shots\/component-badge-quiet-ink\//);
  assert.deepEqual(png(r.changed[0]), { width: 600, height: 400 });
});

test("an unreachable local URL is an error that says so, not a hang", { skip }, async () => {
  const r = await refused({ target: "http://127.0.0.1:9/", widths: [400] });
  assert.match(r.error, /did not load|did not finish|failed/i);
  assert.ok(!existsSync(join(sandbox.root, "shots", "127-0-0-1-9")), "no PNG for a page that did not load");
});

test("a local page that sends the browser to another address is refused, with no PNG", { skip }, async () => {
  mkdirSync(join(sandbox.root, "shots-in"), { recursive: true });
  writeFileSync(join(sandbox.root, "shots-in/away.html"), `<!doctype html><title>away</title><script>location.replace("http://0.0.0.0:9/elsewhere");</script>`);
  const r = await refused({ target: "shots-in/away.html", widths: [400], height: 300 });
  assert.match(r.error, /went on to .* not local/);
  assert.ok(!existsSync(join(sandbox.root, "shots", "shots-in-away")), "no PNG of a page that is not local");
});

test("a box that scrolls inside the page is named, with what the picture does not show", { skip }, async () => {
  mkdirSync(join(sandbox.root, "shots-in"), { recursive: true });
  const page = (box: string) => `<!doctype html><html><body style="margin:0"><h1>Page</h1><div id="list" class="rows" style="${box}"><div style="height:500px">rows</div></div></body></html>`;
  writeFileSync(join(sandbox.root, "shots-in/scrolls.html"), page("height:100px;overflow:auto"));
  writeFileSync(join(sandbox.root, "shots-in/whole.html"), page(""));
  const cut = await call(render, { target: "shots-in/scrolls.html", widths: [400], height: 300, full_page: true }, { root: sandbox.root });
  assert.ok(cut.ok, JSON.stringify(cut));
  assert.deepEqual((cut.data as { files: { clipped: unknown[] }[] }).files[0].clipped, [{ what: "div#list.rows", hidden: 400, across: 0 }]);
  assert.match(cut.summary, /Not all of it is in the picture: div#list\.rows scrolls and hides 400 px down\./);
  writeFileSync(join(sandbox.root, "shots-in/sideways.html"), `<!doctype html><html><body style="margin:0"><pre id="code" style="width:200px;overflow-x:auto;margin:0"><span style="display:inline-block;width:900px">a long line</span></pre></body></html>`);
  const side = await call(render, { target: "shots-in/sideways.html", widths: [400], height: 300 }, { root: sandbox.root });
  assert.ok(side.ok, JSON.stringify(side));
  assert.deepEqual((side.data as { files: { clipped: unknown[] }[] }).files[0].clipped, [{ what: "pre#code", hidden: 0, across: 700 }]);
  assert.match(side.summary, /pre#code scrolls and hides 700 px across\./);
  const whole = await call(render, { target: "shots-in/whole.html", widths: [400], height: 300, full_page: true }, { root: sandbox.root });
  assert.ok(whole.ok, JSON.stringify(whole));
  assert.deepEqual((whole.data as { files: { clipped: unknown[] }[] }).files[0].clipped, []);
  assert.doesNotMatch(whole.summary, /Not all of it/);
});
