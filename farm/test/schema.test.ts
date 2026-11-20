/**
 * The input checker (lib/schema.ts) against zod, on every operation: the JSON Schema an agent is shown, read
 * back by zod, must accept and refuse exactly what the checker accepts and refuses. So a schema cannot promise
 * what the code rejects, and the checker cannot be looser than the schema. (Verdicts only: zod reading a JSON
 * Schema does not fill in defaults. The checked values were compared once against the zod schemas this checker
 * replaced, on the same 2,528 inputs: no difference.)
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import * as zod from "zod/v4";
import { ops } from "../ops/index.ts";
import * as z from "../lib/schema.ts";

const JUNK: unknown[] = [undefined, null, "", "x", "  padded  ", 0, 1, -1, 1.5, 250, 99999, Number.NaN, true, false, [], ["a"], [1], [1280, 390], {}, { a: "b" }, { a: 1 }];

test("every operation: the checker and its JSON Schema (read by zod) agree on the example and on junk in every field", () => {
  let cases = 0;
  for (const op of ops) {
    const schema = z.toJSONSchema(op.input) as { properties?: Record<string, unknown> };
    const theirs = zod.fromJSONSchema(schema as Parameters<typeof zod.fromJSONSchema>[0]);
    const example = op.example as Record<string, unknown>;
    const inputs: unknown[] = [example, {}, null, "x", [], { ...example, extra_key: 1 }];
    for (const key of Object.keys(schema.properties ?? {})) {
      for (const junk of JUNK) inputs.push({ ...example, [key]: junk });
      const { [key]: _gone, ...rest } = example;
      inputs.push(rest);
    }
    for (const input of inputs) {
      const mine = op.input.safeParse(input);
      const other = theirs.safeParse(input);
      assert.equal(mine.success, other.success, `${op.name} ${JSON.stringify(input)}: checker ${mine.success}, zod ${other.success}`);
      cases++;
    }
  }
  assert.ok(cases > 2000, `${cases} cases`);
});

test("the checker says where and what: path and message for each fault, and unknown keys by name", () => {
  const s = z.strictObject({ id: z.string().regex(/^[a-z]+$/, "lowercase letters"), n: z.number().int().min(1).default(3), tags: z.array(z.enum(["a", "b"])).optional() });
  const bad = s.safeParse({ id: "X1", n: 0.5, tags: ["a", "c"], more: true });
  assert.equal(bad.success, false);
  if (!bad.success) assert.deepEqual(bad.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`), [
    'Unrecognized key: "more"'.replace(/^/, ": "),
    "id: lowercase letters",
    "n: Invalid input: expected int, received number",
    "n: Too small: expected number to be >=1",
    'tags.1: Invalid option: expected one of "a"|"b"',
  ]);
  const good = s.safeParse({ id: "abc" });
  assert.deepEqual(good, { success: true, data: { id: "abc", n: 3 } });
  const shared = z.string().min(2);
  assert.equal(shared.describe("one").json().description, "one");
  assert.equal(shared.json().description, undefined, "describe() does not alter the shape it was called on");
});
