/**
 * End-to-end runs of the five jobs through the real MCP server, with the official client over stdio, against
 * the farm itself (not a sandbox): each run leaves artifacts in the farm. Start one with
 *   node farm/e2e/job4.ts > docs/proof/e2e/job4.md
 * A run prints every tool call and its answer's summary; the design work between calls is in the run's file.
 */
import { join, resolve } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/client/stdio";

export const repo = resolve(import.meta.dirname, "..", "..");
type Answer = { ok: true; summary: string; data: any; changed: string[]; next: string[] }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Tool = (name: string, args?: Record<string, unknown>, opts?: { refusal?: boolean }) => Promise<Answer>;

export async function run(job: string, steps: (tool: Tool, note: (text: string) => void) => Promise<void>): Promise<void> {
  const client = new Client({ name: "farm-e2e", version: "1.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(repo, "bin", "farm.mjs"), "mcp"], env: getDefaultEnvironment(), stderr: "ignore" }));
  const changed = new Set<string>();
  const note = (text: string) => console.log(`\n## ${text}`);
  const tool: Tool = async (name, args = {}, opts = {}) => {
    const t = performance.now();
    const result = await client.callTool({ name, arguments: args });
    const ms = Math.round(performance.now() - t);
    console.log(`\n-> ${name} ${JSON.stringify(args)}`);
    if (result.isError) {
      const text = (result.content as { text: string }[])[0].text;
      console.log(`<- REFUSED (${ms} ms): ${text}`);
      if (opts.refusal) return { ok: true, summary: text, data: null, changed: [], next: [] };
      throw new Error(`${name} was refused: ${text}`);
    }
    if (opts.refusal) throw new Error(`${name} should have been refused, and was not`);
    const answer = result.structuredContent as Answer;
    for (const path of answer.changed) changed.add(path);
    console.log(`<- (${ms} ms) ${answer.summary}${answer.changed.length ? "\n   changed: " + answer.changed.join(", ") : ""}`);
    return answer;
  };
  console.log(`# End-to-end run through the MCP server: ${job}\nServer: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm ${repo}, ${new Date().toISOString()}`);
  try {
    await steps(tool, note);
    console.log(`\n## Artifacts\n${[...changed].sort().map((p) => "- " + p).join("\n")}\n\nRESULT: done`);
  } catch (e) {
    console.log(`\nRESULT: FAILED: ${(e as Error).message}`);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}
