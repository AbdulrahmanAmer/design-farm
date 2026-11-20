/**
 * The command line face: flags typed by the operation's schema (numbers inside arrays too), and a bad --input
 * answered in the one result shape, through the real `bin/farm.mjs`.
 */
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { parseFlags } from "../cli.ts";
import { render } from "../ops/render.ts";
import { search } from "../ops/find.ts";
import { repo } from "./sandbox.ts";

test("an array of numbers given as a flag arrives as numbers, and the schema takes it", () => {
  const input = parseFlags(render, ["--show", "component:Button", "--widths", "1280,390", "--full-page"]);
  assert.deepEqual(input, { show: "component:Button", widths: [1280, 390], full_page: true });
  assert.equal(render.input.safeParse(input).success, true);
  assert.deepEqual(parseFlags(search, ["--query", "ink", "--kinds", "facet,recipe"]), { query: "ink", kinds: ["facet", "recipe"] }, "an array of words stays words");
});

test("a --input that is not JSON is a refusal in the result shape, not a stack trace", () => {
  const r = spawnSync(process.execPath, [join(repo, "bin", "farm.mjs"), "status", "--input", "{bad"], { cwd: repo, encoding: "utf8", timeout: 60000 });
  assert.equal(r.status, 1, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.ok, false);
  assert.match(out.error, /--input is not JSON/);
  assert.match(out.hint, /farm status --input/);
});
