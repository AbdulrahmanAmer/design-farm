/**
 * The MCP face: one tool per operation (farm_<name>), generated from the operation table.
 * Stdio only; stdout carries the protocol, so nothing here prints to it.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import * as zod from "zod/v4";
import { call, type Op } from "./ops.ts";
import { toJSONSchema } from "./lib/schema.ts";
import { ops } from "./ops/index.ts";
import { JOBS } from "./ops/read.ts";
import { versionOf } from "./lib/house.ts";
import { farmRoot } from "./lib/root.ts";

const VERSION = versionOf();
/** The one shape every answer has, as the tools' output schema. */
export const envelope = zod.object({
  ok: zod.boolean(),
  summary: zod.string(),
  data: zod.unknown(),
  changed: zod.array(zod.string()),
  next: zod.array(zod.string()),
});
/** The SDK takes zod: the operation's JSON Schema, read back. call() still checks the input itself. */
const inputOf = (op: Op) => zod.fromJSONSchema(toJSONSchema(op.input) as Parameters<typeof zod.fromJSONSchema>[0]) as unknown as zod.ZodObject;
const offered = (op: Op) => (op.faces ?? ["mcp"]).includes("mcp");

export function createServer(): McpServer {
  const server = new McpServer({ name: "design-farm", version: VERSION });
  const ctx = { root: farmRoot() };
  for (const op of ops.filter(offered)) {
    server.registerTool(
      "farm_" + op.name,
      {
        title: op.title,
        description: op.description,
        inputSchema: inputOf(op),
        outputSchema: envelope,
        annotations: {
          readOnlyHint: op.kind !== "write",
          destructiveHint: op.overwrites === true,
          idempotentHint: op.kind !== "write",
          openWorldHint: false,
        },
      },
      async (input) => {
        const result = await call(op, input, ctx);
        if (!result.ok) return { isError: true, content: [{ type: "text", text: `${result.error}\nWhat to do: ${result.hint}${result.data ? `\n${JSON.stringify(result.data).slice(0, 20000)}` : ""}` }] };
        return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
      },
    );
  }
  // The method for each job, twice: as a prompt (a slash command in clients that show them) and as a resource.
  for (const [job, { title }] of Object.entries(JOBS)) {
    const guide = () => readFileSync(join(ctx.root, "guides", job + ".md"), "utf8");
    server.registerPrompt(
      "farm_" + job,
      { title, description: `${title}: the farm's method, step by step, with the tool for each step.` },
      async () => ({ messages: [{ role: "user", content: { type: "text", text: `Do this job with the design-farm tools (farm_…), following the method below. Start with farm_status.\n\n${guide()}` } }] }),
    );
    server.registerResource(
      "guide-" + job,
      `farm://guide/${job}`,
      { title: "Guide: " + title, description: `The method for the job "${job}" (guides/${job}.md).`, mimeType: "text/markdown" },
      async (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: guide() }] }),
    );
  }
  server.registerResource(
    "registry",
    "farm://registry",
    { title: "The registry", description: "registry.json: every reference, facet, recipe, component and language, with where each came from. Large; prefer farm_list, farm_search and farm_get.", mimeType: "application/json" },
    async (uri) => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: readFileSync(join(ctx.root, "registry.json"), "utf8") }] }),
  );
  return server;
}

export function serve(): void {
  serveStdio(createServer);
  console.error(`design-farm MCP ${VERSION} on stdio, farm at ${farmRoot()}`);
}
