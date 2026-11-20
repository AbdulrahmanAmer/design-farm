/**
 * The command line face: `farm <operation> [--key value]...`, generated from the operation table.
 *   farm help                    every operation, by kind
 *   farm <op> --help             its inputs
 *   farm <op> --input '<json>'   the whole input as JSON instead of flags
 *   farm serve | farm mcp        the Studio and the MCP server
 * Prints the result as JSON; exit code 1 when ok is false.
 */
import * as z from "zod/v4";
import { call, type Op } from "./ops.ts";
import { findOp, ops } from "./ops/index.ts";
import { farmRoot } from "./lib/root.ts";

type Props = Record<string, { type?: string; description?: string; default?: unknown; enum?: unknown[] }>;
const schemaOf = (op: Op) => z.toJSONSchema(op.input, { io: "input" }) as { properties?: Props; required?: string[] };

function help(): string {
  const lines = ["farm <operation> [--key value]...   (farm <operation> --help for its inputs)", ""];
  for (const kind of ["read", "check", "write"] as const) {
    lines.push(kind.toUpperCase());
    for (const op of ops.filter((o) => o.kind === kind && (o.faces ?? ["cli"]).includes("cli")))
      lines.push(`  ${op.name.padEnd(18)} ${op.title}  [jobs ${op.jobs.join(",")}]`);
  }
  lines.push("", "ALSO", "  serve              the Studio on http://127.0.0.1:5178  [--port n] [--look recipe]", "  mcp                the MCP server on stdio");
  return lines.join("\n");
}

function opHelp(op: Op): string {
  const s = schemaOf(op);
  const lines = [`farm ${op.name}: ${op.title}`, "", op.description, ""];
  for (const [key, p] of Object.entries(s.properties ?? {}))
    lines.push(`  --${key.replace(/_/g, "-")}${s.required?.includes(key) ? " (required)" : ""}  ${p.enum ? p.enum.join("|") : p.type ?? ""}  ${p.description ?? ""}`);
  lines.push("", `Example: farm ${op.name} --input '${JSON.stringify(op.example)}'`);
  return lines.join("\n");
}

/** Flags to an input object, typed by the operation's schema. */
export function parseFlags(op: Op, argv: string[]): unknown {
  const props = schemaOf(op).properties ?? {};
  const input: Record<string, unknown> = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const key = argv[i].slice(2).replace(/-/g, "_");
    if (key === "input") return JSON.parse(argv[++i]);
    const type = props[key]?.type;
    const value = argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
    if (type === "boolean") input[key] = value !== "false";
    else if (type === "number" || type === "integer") input[key] = Number(value);
    else if (type === "array") input[key] = [...((input[key] as string[]) ?? []), ...value.split(",")];
    else if (type === "object") input[key] = JSON.parse(value);
    else input[key] = value;
  }
  return input;
}

export async function main(argv: string[]): Promise<number> {
  const [name, ...rest] = argv;
  if (!name || name === "help" || name === "--help") return console.log(help()), 0;
  if (name === "mcp") return (await import("./mcp.ts")).serve(), -1;
  if (name === "serve") return (await import("./studio.ts")).serve(rest), -1;
  const op = findOp(name);
  if (!op) return console.error(`farm: no operation "${name}".\n\n${help()}`), 1;
  if (rest.includes("--help")) return console.log(opHelp(op)), 0;
  const result = await call(op, parseFlags(op, rest), { root: farmRoot() });
  console.log(JSON.stringify(result, null, 2));
  return result.ok ? 0 : 1;
}
