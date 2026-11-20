#!/usr/bin/env node
/**
 * supply-check.mjs: check the lockfile before anything new is installed.
 *
 *   npm install --package-lock-only --ignore-scripts <pkg>@<version>     # change the lock, install nothing
 *   node scripts/supply-check.mjs [--base <git-ref>] [--days 7]            # check what the lock gained
 *   npm ci --ignore-scripts                                              # only when the check passes
 *
 * For every package version in package-lock.json that --base (default HEAD) did not have: its publish date
 * from the npm registry (younger than --days fails) and its advisories from osv.dev (any id fails; MAL- is
 * malware). Prints name, version, age, integrity hash. Exit 1 when anything fails.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes("--" + name) ? args[args.indexOf("--" + name) + 1] : fallback);
const days = Number(flag("days", 7));
const base = flag("base", "HEAD");

const entries = (lock) => new Map(Object.entries(lock.packages ?? {}).filter(([path, p]) => path && p.version && !p.link)
  .map(([path, p]) => [path.replace(/^.*node_modules\//, "") + "@" + p.version, p]));
const now = entries(JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")));
let before = new Map();
try {
  before = entries(JSON.parse(execFileSync("git", ["-C", root, "show", base + ":package-lock.json"], { encoding: "utf8", timeout: 30000, maxBuffer: 64 << 20 })));
} catch { /* no lockfile at the base: everything is new */ }
const added = [...now.keys()].filter((k) => !before.has(k)).sort();
if (!added.length) { console.log("supply-check: the lockfile gained nothing since " + base); process.exit(0); }

const split = (key) => { const i = key.lastIndexOf("@"); return [key.slice(0, i), key.slice(i + 1)]; };
const get = async (url, init) => {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(url + " answered " + r.status);
  return r.json();
};
const osv = await get("https://api.osv.dev/v1/querybatch", {
  method: "POST", headers: { "content-type": "application/json" },
  body: JSON.stringify({ queries: added.map((k) => ({ package: { ecosystem: "npm", name: split(k)[0] }, version: split(k)[1] })) }),
});
let failed = 0;
for (const [i, key] of added.entries()) {
  const [name, version] = split(key);
  const meta = await get("https://registry.npmjs.org/" + name.replace("/", "%2F"));
  const published = meta.time?.[version];
  const age = published ? (Date.now() - Date.parse(published)) / 864e5 : NaN;
  const ids = (osv.results?.[i]?.vulns ?? []).map((v) => v.id);
  const bad = !(age >= days) || ids.length > 0;
  if (bad) failed++;
  console.log(`${bad ? "FAIL" : "ok  "} ${key}  published ${published?.slice(0, 10) ?? "unknown"} (${Number.isNaN(age) ? "?" : Math.floor(age)} days)  osv: ${ids.join(",") || "none"}  ${now.get(key).integrity ?? "no integrity"}`);
}
console.log(`supply-check: ${added.length} new package version(s), ${failed} failed (limit: ${days} days old, no OSV id)`);
process.exit(failed ? 1 : 0);
