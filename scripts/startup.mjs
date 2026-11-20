#!/usr/bin/env node
/**
 * startup.mjs: how long the two servers take to answer, --runs times each (default 3), median reported.
 *
 *   node scripts/startup.mjs [--runs 3]
 *
 * mcp:    start `node bin/farm.mjs mcp`, connect a real client over stdio, list the tools, call farm_status.
 * studio: start `node bin/farm.mjs serve --port <free>`, until GET /api/studio answers.
 * warm:   one MCP server kept open, as an agent holds it: each main path called --runs times, median. No process
 *         start is paid per call, which is the difference from the command line (scripts/timings.mjs).
 * Each server is stopped before the next run.
 */
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const farm = join(root, "bin", "farm.mjs");
const args = process.argv.slice(2);
const runs = Number(args.includes("--runs") ? args[args.indexOf("--runs") + 1] : 3);
const median = (ms) => [...ms].sort((a, b) => a - b)[Math.floor(ms.length / 2)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((ok, no) => { const s = createServer(); s.once("error", no); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });

async function mcp() {
  const t = performance.now();
  const client = new Client({ name: "farm-startup", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [farm, "mcp"], env: getDefaultEnvironment(), stderr: "ignore" }));
  const { tools } = await client.listTools();
  const listed = Math.round(performance.now() - t);
  await client.callTool({ name: "farm_status", arguments: {} });
  const answered = Math.round(performance.now() - t);
  await client.close();
  return { listed, answered, tools: tools.length };
}

async function studio() {
  const port = await freePort();
  const t = performance.now();
  const child = spawn(process.execPath, [farm, "serve", "--port", String(port)], { cwd: root, stdio: "ignore", windowsHide: true });
  try {
    for (;;) {
      if (performance.now() - t > 30000) throw new Error("the Studio did not answer in 30 s");
      try { if ((await fetch(`http://127.0.0.1:${port}/api/studio`, { signal: AbortSignal.timeout(1000) })).ok) break; } catch { await sleep(25); }
    }
    return { answered: Math.round(performance.now() - t) };
  } finally {
    child.kill();
    await sleep(300);
  }
}

const WARM = [
  ["farm_status", {}],
  ["farm_search", { query: "quiet glass card" }],
  ["farm_get", { kind: "component", id: "Button" }],
  ["farm_tokens", { recipe: "quiet-ink" }],
  ["farm_lint", { files: ["ui/components/primitives"] }],
  ["farm_measure_image", { image: "refs/002-soft-widgets/reference.png" }],
  ["farm_render", { target: "remix/001-farm-home/directions/ledger/page.html", out_dir: "shots/timing" }],
];

async function warm() {
  const client = new Client({ name: "farm-startup", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [farm, "mcp"], env: getDefaultEnvironment(), stderr: "ignore" }));
  const rows = [];
  try {
    await client.callTool({ name: "farm_status", arguments: {} });
    for (const [name, input] of WARM) {
      const ms = [];
      let ok = true;
      for (let i = 0; i < runs; i++) {
        const t = performance.now();
        const r = await client.callTool({ name, arguments: input });
        ms.push(Math.round(performance.now() - t));
        ok &&= !r.isError;
      }
      rows.push({ name, ms, ok });
    }
  } finally {
    await client.close();
  }
  return rows;
}

const m = [], s = [];
for (let i = 0; i < runs; i++) m.push(await mcp());
for (let i = 0; i < runs; i++) s.push(await studio());
console.log(`mcp     tools listed  median ${String(median(m.map((x) => x.listed))).padStart(5)} ms   runs ${m.map((x) => x.listed).join(", ")}   (${m[0].tools} tools)`);
console.log(`mcp     first answer  median ${String(median(m.map((x) => x.answered))).padStart(5)} ms   runs ${m.map((x) => x.answered).join(", ")}`);
console.log(`studio  first answer  median ${String(median(s.map((x) => x.answered))).padStart(5)} ms   runs ${s.map((x) => x.answered).join(", ")}`);
for (const r of await warm()) console.log(`warm    ${r.name.padEnd(20)} median ${String(median(r.ms)).padStart(5)} ms   runs ${r.ms.join(", ")}   ${r.ok ? "ok" : "REFUSED"}`);
