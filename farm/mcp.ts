/**
 * The MCP face: one tool per operation (farm_<name>), generated from the operation table.
 * Stdio only; stdout carries the protocol, so nothing here prints to it.
 */
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { call, envelope, type Op } from "./ops.ts";
import { ops } from "./ops/index.ts";
import { farmRoot } from "./lib/root.ts";

const VERSION = "0.2.0";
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
        inputSchema: op.input,
        outputSchema: envelope,
        annotations: {
          readOnlyHint: op.kind !== "write",
          destructiveHint: false,
          idempotentHint: op.kind !== "write",
          openWorldHint: false,
        },
      },
      async (input) => {
        const result = await call(op, input, ctx);
        if (!result.ok) return { isError: true, content: [{ type: "text", text: `${result.error}\nWhat to do: ${result.hint}` }] };
        return { content: [{ type: "text", text: JSON.stringify(result) }], structuredContent: result };
      },
    );
  }
  return server;
}

export function serve(): void {
  serveStdio(createServer);
  console.error(`design-farm MCP ${VERSION} on stdio, farm at ${farmRoot()}`);
}
