#!/usr/bin/env node
/**
 * timings.mjs: time the farm's main paths. Each command runs --runs times (default 3), one after another;
 * the median is reported.
 *
 *   node scripts/timings.mjs <spec.json> [--runs 3] [--json]
 *
 * spec.json: [{ "name": "build", "cmd": "npm run build" }, ...]   (cmd runs in a shell, from the farm root)
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const args = process.argv.slice(2);
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const runs = Number(args.includes("--runs") ? args[args.indexOf("--runs") + 1] : 3);
const spec = JSON.parse(readFileSync(args[0], "utf8"));
const out = [];
for (const { name, cmd } of spec) {
  const ms = [];
  let exit = 0;
  for (let i = 0; i < runs; i++) {
    const t = performance.now();
    const r = spawnSync(cmd, { cwd: root, shell: true, stdio: "ignore", timeout: 300000 });
    ms.push(Math.round(performance.now() - t));
    exit = r.status ?? -1;
    if (exit !== 0) break;
  }
  const sorted = [...ms].sort((a, b) => a - b);
  out.push({ name, cmd, runs: ms, median: sorted[Math.floor(sorted.length / 2)], exit });
  if (!args.includes("--json")) console.log(`${name.padEnd(16)} median ${String(out.at(-1).median).padStart(6)} ms   runs ${ms.join(", ")}   exit ${exit}`);
}
if (args.includes("--json")) console.log(JSON.stringify(out, null, 2));
