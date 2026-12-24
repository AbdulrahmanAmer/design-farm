import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { call } from "../ops.ts";
import { compareSheet } from "../ops/check.ts";
import { details } from "../ops/details.ts";
import { render } from "../ops/render.ts";
import { findBrowser } from "../lib/browser.ts";
import { destination, MARK } from "../lib/out.ts";
import { rel } from "../lib/root.ts";
import { makeSandbox, repo } from "./sandbox.ts";

const sandbox = makeSandbox("out");
const root = sandbox.root;
const away = realpathSync.native(mkdtempSync(join(tmpdir(), "farm-out-test-")));
after(() => { sandbox.dispose(); rmSync(away, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); });
const skip = process.env.FARM_TEST_NO_BROWSER === "1" ? "FARM_TEST_NO_BROWSER=1: the browser is not started" : false;

const slashed = (path: string) => path.replace(/\\/g, "/");
const folder = (name: string, files: Record<string, string> = {}) => {
  const dir = join(away, name);
  mkdirSync(dir, { recursive: true });
  for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, file), text);
  return dir;
};
const run = (out: string, files: Record<string, string>, command = "details") => {
  const place = destination(root, out, command);
  try {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(join(place.work, file, ".."), { recursive: true });
      writeFileSync(join(place.work, file), text);
    }
    place.publish();
  } finally { place.dispose(); }
};
const text = (path: string) => readFileSync(path, "utf8");

test("rel shows a path outside the farm whole and a path inside it from the root", () => {
  assert.equal(rel(root, join(root, "shots", "a.png")), "shots/a.png");
  assert.equal(rel(root, join(away, "a.png")), slashed(join(away, "a.png")));
});

test("a full path outside is taken when new or empty, and again by the same command", () => {
  for (const dir of [join(away, "new", "deeper"), folder("empty")]) {
    run(dir, { "report.md": "one", "zoom/01.png": "z" });
    assert.equal(text(join(dir, "zoom", "01.png")), "z");
    run(dir, { "report.md": "two" });
    assert.equal(text(join(dir, "report.md")), "two");
    assert.equal(text(join(dir, "zoom", "01.png")), "z", "nothing is deleted");
  }
});

test("a folder with foreign files, or the result of another command, is refused and left alone", () => {
  const theirs = folder("theirs", { "report.md": "mine, not yours" });
  assert.throws(() => run(theirs, { "report.md": "x" }), /did not write/);
  assert.deepEqual(readdirSync(theirs), ["report.md"]);
  assert.equal(text(join(theirs, "report.md")), "mine, not yours");
  const other = join(away, "other");
  run(other, { "shot.png": "s" }, "render");
  assert.throws(() => run(other, { "report.md": "x" }), /did not write/);
  assert.throws(() => run(join(theirs, "report.md"), { a: "x" }), /not a folder/);
});

test("in an earlier result, a foreign or changed file is never overwritten, and then nothing is written", () => {
  const dir = join(away, "again");
  run(dir, { "report.md": "one" });
  writeFileSync(join(dir, "findings.json"), "theirs");
  assert.throws(() => run(dir, { "a.json": "new", "findings.json": "ours" }), /is already there/);
  assert.equal(text(join(dir, "findings.json")), "theirs");
  assert.equal(existsSync(join(dir, "a.json")), false);
  writeFileSync(join(dir, "report.md"), "one, with a note");
  assert.throws(() => run(dir, { "report.md": "two" }), /is already there/);
  assert.equal(text(join(dir, "report.md")), "one, with a note");
});

test("a file somebody puts there while the results are written is neither deleted nor overwritten, and what was written stays ours", async () => {
  const dir = join(away, "raced");
  const first = join(dir, "f0000.txt");
  const last = join(dir, "f0999.txt");
  const place = destination(root, dir, "details");
  for (let at = 0; at < 1000; at++) writeFileSync(join(place.work, `f${String(at).padStart(4, "0")}.txt`), "ours");
  const other = spawn(process.execPath, ["-e", `const fs = require("fs"); const end = Date.now() + 20000; console.log("ready"); while (!fs.existsSync(process.argv[1]) && Date.now() < end); fs.writeFileSync(process.argv[2], "theirs", { flag: "wx" });`, first, last], { stdio: ["ignore", "pipe", "ignore"] });
  const gone = new Promise<number | null>((ok) => other.once("exit", ok));
  await new Promise((ok) => other.stdout.once("data", ok));
  try { place.publish(); } catch (error) { assert.match((error as Error).message, /is already there/); } finally { place.dispose(); }
  assert.equal(text(last), (await gone) === 0 ? "theirs" : "ours");
  assert.equal(JSON.parse(text(join(dir, MARK))).files["f0000.txt"].length, 64);
});

test("a link inside an earlier result is not followed", () => {
  const dir = join(away, "linked");
  const target = folder("link-target");
  run(dir, { "report.md": "one" });
  symlinkSync(target, join(dir, "zoom"), "junction");
  assert.throws(() => run(dir, { "zoom/01.png": "z" }), /is already there/);
  assert.deepEqual(readdirSync(target), []);
});

test("a link that leads elsewhere is resolved first: from the farm outwards it is an outside folder", () => {
  const target = folder("behind", { "keep.txt": "keep" });
  symlinkSync(target, join(root, "door"), "junction");
  assert.throws(() => destination(root, "door", "details"), /outside the farm/);
  assert.throws(() => destination(root, join(root, "door"), "details"), /did not write/);
  symlinkSync(join(root, "docs"), join(away, "inwards"), "junction");
  assert.equal(destination(root, join(away, "inwards"), "details").work, join(away, "inwards"));
});

test("a relative path that leaves the farm stays refused, even to a new folder", () => {
  assert.throws(() => destination(root, "../nowhere-yet", "details"), /outside the farm/);
  assert.throws(() => destination(root, "..", "render"), /outside the farm/);
});

test("the mark is written by the command itself and names it", () => {
  const dir = join(away, "marked");
  run(dir, { "report.md": "one" });
  assert.equal(JSON.parse(text(join(dir, MARK))).command, "details");
});

const PAGE = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<style>.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; } .gone { opacity: 0; } a { display: block; }
button { width: 20px; height: 20px; padding: 0; }</style>
<a class="sr" href="#main">Skip to content</a><div class="gone"><button>x</button></div><button id="seen">y</button>`;

test("details writes into a folder outside the farm, cut-outs and all, and names it whole", { skip }, async () => {
  const dir = join(away, "project", "details");
  const input = { target: join(repo, "farm/test/fixtures/details/faults.html"), widths: [390], out: dir };
  const r = await call(details, input, { root });
  assert.equal((r.data as { zoom_error?: string }).zoom_error, undefined);
  assert.ok(readdirSync(join(dir, "zoom")).some((f) => f.endsWith(".png")));
  const changed = r.changed ?? [];
  assert.ok(changed.includes(slashed(join(dir, "report.md"))), changed.join("\n"));
  assert.ok(changed.every((f) => existsSync(f)), changed.join("\n"));
  const again = await call(details, input, { root });
  assert.equal((again.data as { total: number }).total, (r.data as { total: number }).total);
  const refused = await call(render, { target: "speck.html", out_dir: dir }, { root });
  assert.equal(refused.ok, false);
});

test("render and compare_sheet write outside the farm too", { skip }, async () => {
  writeFileSync(join(root, "speck.html"), PAGE);
  const dir = join(away, "pictures");
  const r = await call(render, { target: "speck.html", widths: [390], out_dir: dir }, { root });
  assert.ok(r.ok, JSON.stringify(r));
  assert.deepEqual(r.changed, [slashed(join(dir, "shot-390.png"))]);
  assert.ok(existsSync(r.changed[0]));
  const sheet = join(away, "sheet", "a.png");
  const c = await call(compareSheet, { a: r.changed[0], b: r.changed[0], out: sheet }, { root });
  assert.ok(c.ok, JSON.stringify(c));
  assert.ok(existsSync(sheet));
});

test("render takes a running browser with a target only, and only on loopback", async () => {
  const remote = await call(render, { target: "https://example.com", browser: "http://example.com:9555" }, { root });
  assert.equal(remote.ok, false);
  if (!remote.ok) assert.match(remote.error, /not a loopback address/);
  const stage = await call(render, { show: "all", browser: "http://127.0.0.1:9555" }, { root });
  assert.equal(stage.ok, false);
  if (!stage.ok) assert.match(stage.error, /target only/);
  const absent = await call(render, { target: "https://example.com", browser: "http://127.0.0.1:1" }, { root });
  assert.equal(absent.ok, false);
  if (!absent.ok) assert.match(absent.error, /No browser answered/);
});

test("render photographs a page in a browser that is already running, and leaves that browser running", { skip }, async () => {
  writeFileSync(join(root, "speck.html"), PAGE);
  const profile = join(away, "profile");
  const browser = spawn(findBrowser()!, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--disable-gpu", "about:blank"], { stdio: "ignore" });
  try {
    const portFile = join(profile, "DevToolsActivePort");
    for (let i = 0; i < 400 && !(existsSync(portFile) && text(portFile).includes("\n")); i++) await new Promise((ok) => setTimeout(ok, 50));
    const address = `http://127.0.0.1:${text(portFile).split("\n")[0]}`;
    const r = await call(render, { target: "speck.html", widths: [390], out_dir: join(away, "attached"), browser: address }, { root });
    assert.ok(r.ok, JSON.stringify(r));
    assert.ok(existsSync(join(away, "attached", "shot-390.png")));
    assert.ok((await fetch(`${address}/json/version`, { signal: AbortSignal.timeout(5000) })).ok);
  } finally {
    const gone = new Promise((ok) => browser.once("exit", ok));
    if (browser.kill()) await Promise.race([gone, new Promise((ok) => setTimeout(ok, 5000).unref())]);
  }
});
