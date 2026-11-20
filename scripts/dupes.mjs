#!/usr/bin/env node
/**
 * dupes.mjs: how many lines of the farm are written twice.
 *
 *   node scripts/dupes.mjs [--root <dir>] [--window 5] [--min-chars 100] [--also <dir>]... [--skip <regex>] [--top 15] [--json]
 *
 * Method (fixed, so a before and an after can be compared):
 *   - files: every text file git tracks under --root (plus every file under each --also dir), with the
 *     extensions below, outside the excluded folders;
 *   - a line is trimmed; blank lines are dropped;
 *   - a block is --window consecutive lines with at least --min-chars characters in total;
 *   - a line is "duplicated" when it lies in a block whose exact text occurs at a second place.
 * Prints duplicated lines / counted lines, and the file pairs that share the most.
 * --skip leaves out the files whose path matches, for a second figure beside the plain one: for example the
 * languages farm_language_build generated (kits/<id>/ built from tokens/ and ui/, copies by design, like dist/).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf("--" + name); return i >= 0 ? args[i + 1] : fallback; };
const flags = (name) => args.flatMap((a, i) => (a === "--" + name ? [args[i + 1]] : []));
const root = resolve(flag("root", "."));
const WINDOW = Number(flag("window", 5));
const MIN_CHARS = Number(flag("min-chars", 100));
const TOP = Number(flag("top", 15));
export const EXT = /\.(ts|tsx|mjs|js|css|py|md|html)$/;
export const EXCLUDE = /^(vendor|node_modules|dist|shots|refs|remix)\//;
const SKIP = flag("skip") ? new RegExp(flag("skip")) : null;

const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? (n === "node_modules" || n === ".git" ? [] : walk(p)) : [p];
});
const tracked = execFileSync("git", ["-C", root, "ls-files"], { encoding: "utf8", timeout: 30000 }).split("\n").filter(Boolean)
  .filter((f) => EXT.test(f) && !EXCLUDE.test(f) && !SKIP?.test(f)).map((f) => ({ name: f, path: join(root, f) })).filter((f) => existsSync(f.path));
const extra = flags("also").flatMap((d) => walk(resolve(d)).filter((p) => EXT.test(p))
  .map((p) => ({ name: "+" + relative(resolve(d, ".."), p).replace(/\\/g, "/"), path: p })));

const seen = new Map(); // block hash -> [fileIndex, lineIndex] of its first place
const files = [...tracked, ...extra].map((f) => {
  const lines = readFileSync(f.path, "utf8").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return { ...f, lines, dup: new Uint8Array(lines.length) };
});
const pairs = new Map();
files.forEach((f, fi) => {
  for (let i = 0; i + WINDOW <= f.lines.length; i++) {
    const text = f.lines.slice(i, i + WINDOW).join("\n");
    if (text.length < MIN_CHARS) continue;
    const h = createHash("sha1").update(text).digest("hex");
    const first = seen.get(h);
    if (!first) { seen.set(h, [fi, i]); continue; }
    if (first[0] === fi && Math.abs(first[1] - i) < WINDOW) continue; // overlaps itself
    for (let k = 0; k < WINDOW; k++) { f.dup[i + k] = 1; files[first[0]].dup[first[1] + k] = 1; }
    const key = [files[first[0]].name, f.name].sort().join("  <->  ");
    pairs.set(key, (pairs.get(key) ?? 0) + 1);
  }
});
const total = files.reduce((n, f) => n + f.lines.length, 0);
const dup = files.reduce((n, f) => n + f.dup.reduce((a, b) => a + b, 0), 0);
const result = {
  settings: { window: WINDOW, minChars: MIN_CHARS, ext: EXT.source, exclude: EXCLUDE.source, also: flags("also"), skip: SKIP?.source ?? null },
  files: files.length, lines: total, duplicated: dup, percent: Number(((100 * dup) / Math.max(total, 1)).toFixed(2)),
  pairs: [...pairs].sort((a, b) => b[1] - a[1]).slice(0, TOP).map(([pair, blocks]) => ({ pair, blocks })),
};
if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
else {
  console.log(`dupes: ${dup} duplicated lines of ${total} (${result.percent}%) in ${files.length} files  [window ${WINDOW}, min-chars ${MIN_CHARS}]`);
  for (const p of result.pairs) console.log(`  ${String(p.blocks).padStart(4)} blocks  ${p.pair}`);
}
