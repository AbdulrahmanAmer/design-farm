/** The guides and the agent docs may only name tools that exist, and every tool is named by a guide. */
import { strict as assert } from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ops } from "../ops/index.ts";
import { repo } from "./sandbox.ts";

const names = new Set(ops.filter((op) => (op.faces ?? ["mcp"]).includes("mcp")).map((op) => "farm_" + op.name));
// A job's guide is also a prompt of the MCP server: farm_harvest, farm_remix, …
const prompts = new Set(["unslop", "component", "harvest", "remix", "knowledge", "details", "house"].map((job) => "farm_" + job));
const docs = [...readdirSync(join(repo, "guides")).filter((f) => f.endsWith(".md")).map((f) => "guides/" + f), "AGENTS.md", "README.md", "docs/architecture.md", "docs/house.md"];
const mentioned = new Set<string>();

for (const doc of docs) {
  test(`${doc} names only tools that exist`, () => {
    const found = readFileSync(join(repo, doc), "utf8").match(/\bfarm_[a-z_]+\b/g) ?? [];
    for (const name of found) {
      mentioned.add(name);
      assert.ok(names.has(name) || prompts.has(name), `${doc} names ${name}, which is not in the operation table`);
    }
  });
}

test("every tool is named in a guide or in the architecture", () => {
  for (const name of names) assert.ok(mentioned.has(name), `${name} is in the table but no guide or doc says when to use it`);
});
