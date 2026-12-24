#!/usr/bin/env node
/**
 * setup.mjs — make a fresh clone ready, then report what works.
 *
 *   node scripts/setup.mjs            fetch vendor/screenshot-to-code if empty, then check everything
 *   node scripts/setup.mjs --check    check only; exit 1 if something required is missing
 *
 * `npm install` runs it (postinstall), so a plain `git clone` + `npm install` ends up complete.
 * Required: Node 22.18+ (it runs the farm's TypeScript directly), node_modules.
 * Optional: Python 3 + Pillow (the measuring tools), Edge or Chrome (farm_render), the upstream submodule
 * (only the screenshot-to-code skill reads it).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");
const vendor = join(root, "vendor", "screenshot-to-code");
const isEmpty = (dir) => !existsSync(dir) || readdirSync(dir).length === 0;
const run = (cmd, args) => spawnSync(cmd, args, { cwd: root, encoding: "utf8", timeout: 20000 });

if (!checkOnly && isEmpty(vendor)) {
  if (existsSync(join(root, ".git"))) {
    console.log("design-farm: fetching vendor/screenshot-to-code (git submodule)…");
    try {
      execFileSync("git", ["submodule", "update", "--init", "--recursive"], { cwd: root, stdio: "inherit", timeout: 300000 });
    } catch {
      console.log("design-farm: submodule fetch failed; run `git submodule update --init` when online.");
    }
  } else {
    // Downloaded as a zip: no git metadata, so clone the upstream directly.
    try {
      execFileSync("git", ["clone", "--depth", "1", "https://github.com/abi/screenshot-to-code.git", vendor], { stdio: "inherit", timeout: 300000 });
    } catch {
      console.log("design-farm: could not fetch upstream; clone abi/screenshot-to-code into vendor/screenshot-to-code.");
    }
  }
}

// Same interpreter order as `npm run palette` (python), falling back for systems that only ship python3 / py.
const python = ["python", "python3", "py"].find((p) => run(p, ["--version"]).status === 0);
const [major, minor] = process.versions.node.split(".").map(Number);
const nodeOk = major > 22 || (major === 22 && minor >= 18);
// The farm's own lookup, when this Node can read it; an older Node is already reported as missing above it.
let browser;
let pillow = false;
if (nodeOk) {
  try { browser = (await import("../farm/lib/browser.ts")).findBrowser(); } catch { /* reported as not found */ }
  try {
    const farm = await import("../farm/lib/py.ts");
    pillow = run(farm.python(), [...farm.PY_FLAGS, "-c", "import PIL"]).status === 0;
  } catch { /* reported as not found */ }
}
const checks = [
  ["Node 22.18+", nodeOk, true, "install Node 22.18 or newer (the farm runs its TypeScript directly)"],
  ["vendor/screenshot-to-code (only the screenshot-to-code skill reads it)", existsSync(join(vendor, "backend", "prompts")), false, "git submodule update --init"],
  ["node_modules", existsSync(join(root, "node_modules", "vite")), true, "npm install"],
  ["skills (.claude/skills)", ["harvest", "screenshot-to-code", "unslop"].every((s) => existsSync(join(root, ".claude", "skills", s, "SKILL.md"))), true, "re-clone the repo"],
  [`Python 3 (measure/${python ? `, using ${python}` : ""})`, Boolean(python), false, "install Python 3"],
  ["Pillow (measure/)", pillow, false, "Python 3.11 or newer as `python` (or FARM_PYTHON), then pip install -r requirements.txt"],
  ["Edge or Chrome (farm_render)", Boolean(browser), false, "install Microsoft Edge or Google Chrome"],
];

let missing = 0;
for (const [name, ok, required, fix] of checks) {
  if (!ok && required) missing++;
  console.log(`${ok ? "ok  " : required ? "MISS" : "opt "} ${name}${ok ? "" : `  →  ${fix}`}`);
}
if (missing) console.log(`design-farm: ${missing} required item(s) missing.`);
else console.log("design-farm: ready. `npm run dev` opens the Studio on http://127.0.0.1:5178; `node bin/farm.mjs help` lists the tools.");
// Never fail `npm install` over an optional or offline step; only --check sets the exit code.
process.exit(checkOnly && missing ? 1 : 0);
