#!/usr/bin/env node
// The one command. Node 22.18 or newer runs the TypeScript in farm/ as written.
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`farm needs Node 22.18 or newer (this is ${process.versions.node}).`);
  process.exit(1);
}
// Node keeps the compiled form of every file it loads here, so the next start reads instead of compiling.
try {
  const { enableCompileCache } = await import("node:module");
  enableCompileCache?.(new URL("../node_modules/.cache/farm", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
} catch { /* a start without the cache is only slower */ }
const { main } = await import("../farm/cli.ts");
const code = await main(process.argv.slice(2));
if (code >= 0) process.exitCode = code; // -1: a server keeps running
