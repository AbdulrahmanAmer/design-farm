/**
 * The operation table: every thing the farm can do is written once, here and in ops/*.ts.
 * The CLI (cli.ts), the MCP server (mcp.ts) and the Studio's /api (studio.ts) are generated from it.
 */
import * as z from "./lib/schema.ts";

export type Job = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Kind = "read" | "check" | "write";
export type Face = "cli" | "mcp" | "api";

export type Ctx = {
  /** Absolute path of the farm folder. */
  root: string;
};

/** What an operation's run() returns; call() adds ok and the defaults. */
export type Outcome = {
  /** One sentence: what was found or done. */
  summary: string;
  data?: unknown;
  /** Every file written, relative to the farm root. */
  changed?: string[];
  /** Operations that usually follow, as "farm_name: why". */
  next?: string[];
  failed?: boolean;
};

export type Result =
  | { ok: true; summary: string; data: unknown; changed: string[]; next: string[] }
  | { ok: false; error: string; hint: string; data?: unknown; changed?: string[]; next?: string[] };

export type Op<S extends z.ZodObject = z.ZodObject> = {
  /** snake_case. The CLI command is the same word; the MCP tool is farm_<name>. */
  name: string;
  title: string;
  /** What it does, what it returns, when to use a sibling instead. An agent chooses from this text. */
  description: string;
  kind: Kind;
  /** A write that can replace a file that is already there (a picture, an export, a built file). The MCP face says so, so a client that lets additive tools through still asks for these. */
  overwrites?: boolean;
  jobs: Job[];
  input: S;
  /** Faces that offer it; all three when left out. */
  faces?: Face[];
  /** A valid input for a fresh copy of the farm: the tests call every operation with it. */
  example: z.input<S>;
  run(input: z.output<S>, ctx: Ctx): Promise<Outcome> | Outcome;
};

export const defineOp = <S extends z.ZodObject>(op: Op<S>): Op => op as unknown as Op;

/** A failure the caller can act on: what went wrong, and what to do next. */
export class FarmError extends Error {
  hint: string;
  constructor(message: string, hint: string) {
    super(message);
    this.hint = hint;
  }
}

/** Validate the input, run the operation, and answer in the one shape every face returns. */
export async function call(op: Op, raw: unknown, ctx: Ctx): Promise<Result> {
  const parsed = op.input.safeParse(raw ?? {});
  if (!parsed.success) {
    const where = parsed.error.issues.map((i) => `${i.path.join(".") || "input"}: ${i.message}`).join("; ");
    return { ok: false, error: `${op.name}: ${where}`, hint: `Run "farm ${op.name} --help" for the inputs, or see the tool's input schema.` };
  }
  try {
    const out = await op.run(parsed.data, ctx);
    if (out.failed) return { ok: false, error: out.summary, hint: out.next?.[0] ?? "", data: out.data ?? null, changed: out.changed ?? [], next: out.next ?? [] };
    return { ok: true, summary: out.summary, data: out.data ?? null, changed: out.changed ?? [], next: out.next ?? [] };
  } catch (e) {
    if (e instanceof FarmError) return { ok: false, error: e.message, hint: e.hint };
    const err = e as Error;
    return { ok: false, error: `${op.name} failed: ${err.message}`, hint: "This is a fault in the farm, not in the input. Run farm_status to see whether the registry and the files agree." };
  }
}
