#!/usr/bin/env node
// The one command. Node 22.18 or newer runs the TypeScript in farm/ as written.
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`farm needs Node 22.18 or newer (this is ${process.versions.node}).`);
  process.exit(1);
}
const { main } = await import("../farm/cli.ts");
const code = await main(process.argv.slice(2));
if (code >= 0) process.exitCode = code; // -1: a server keeps running
