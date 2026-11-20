#!/usr/bin/env node
/**
 * startup.mjs: how long the two servers take to answer, --runs times each (default 3), median reported.
 *
 *   node scripts/startup.mjs [--runs 3]
 *
 * mcp:    start `node bin/farm.mjs mcp`, connect a real client over stdio, list the tools, call farm_status.
 * studio: start `node bin/farm.mjs serve --port <free>`, until GET /api/studio answers.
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

const m = [], s = [];
for (let i = 0; i < runs; i++) m.push(await mcp());
for (let i = 0; i < runs; i++) s.push(await studio());
console.log(`mcp     tools listed  median ${String(median(m.map((x) => x.listed))).padStart(5)} ms   runs ${m.map((x) => x.listed).join(", ")}   (${m[0].tools} tools)`);
console.log(`mcp     first answer  median ${String(median(m.map((x) => x.answered))).padStart(5)} ms   runs ${m.map((x) => x.answered).join(", ")}`);
console.log(`studio  first answer  median ${String(median(s.map((x) => x.answered))).padStart(5)} ms   runs ${s.map((x) => x.answered).join(", ")}`);
