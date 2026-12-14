/**
 * The MCP server through a real client over stdio: the tool list matches the operation table, every tool
 * answers its example input with the one result shape, files it says it changed exist, and a bad input comes
 * back as an error the model can read. Runs against a throwaway copy of the farm.
 */
import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { getDefaultEnvironment, StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { ops } from "../ops/index.ts";
import { makeSandbox, repo } from "./sandbox.ts";

const offered = ops.filter((op) => (op.faces ?? ["mcp"]).includes("mcp"));
const sandbox = makeSandbox("mcp");
const client = new Client({ name: "farm-test", version: "1.0.0" });

before(async () => {
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(repo, "bin", "farm.mjs"), "mcp"],
    env: { ...getDefaultEnvironment(), FARM_ROOT: sandbox.root },
    stderr: "ignore",
  }));
});
after(async () => {
  await client.close();
  sandbox.dispose();
});

test("the tool list is the operation table", async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), offered.map((op) => "farm_" + op.name).sort());
  for (const tool of tools) {
    assert.ok((tool.description ?? "").length >= 80, `${tool.name}: the description is too short for an agent to choose from`);
    assert.equal(tool.annotations?.readOnlyHint, offered.find((op) => "farm_" + op.name === tool.name)!.kind !== "write", `${tool.name}: readOnlyHint`);
    // What can replace a file that is there says so; what only adds, and what only reads, does not.
    const replaces = ["farm_tokens_export", "farm_render", "farm_compare_sheet", "farm_remix_check", "farm_sync", "farm_registry_merge", "farm_language_build"].includes(tool.name);
    assert.equal(tool.annotations?.destructiveHint, replaces, `${tool.name}: destructiveHint`);
  }
});

for (const op of offered) {
  test(`farm_${op.name} answers its example`, async () => {
    const result = await client.callTool({ name: "farm_" + op.name, arguments: op.example as Record<string, unknown> });
    assert.ok(!result.isError, `farm_${op.name} failed: ${JSON.stringify(result.content)}`);
    const out = result.structuredContent as { ok: boolean; summary: string; changed: string[]; next: string[] };
    assert.equal(out.ok, true);
    assert.ok(out.summary.length > 10, "a summary sentence");
    assert.ok(Array.isArray(out.changed) && Array.isArray(out.next));
    if (op.kind !== "write") assert.deepEqual(out.changed, [], "a read or check operation writes nothing");
    for (const path of out.changed) assert.ok(existsSync(join(sandbox.root, path)), `${path} is reported as changed but does not exist`);
    const text = (result.content as { type: string; text: string }[])[0].text;
    assert.ok(text.length <= 25000, `farm_${op.name} answered ${text.length} characters (limit 25000)`);
    assert.deepEqual(JSON.parse(text), out, "the text block is the structured result");
  });
}

test("each job is a prompt and a resource; the registry is a resource", async () => {
  const jobs = ["unslop", "component", "harvest", "remix", "knowledge", "style-sheet"];
  const { prompts } = await client.listPrompts();
  assert.deepEqual(prompts.map((p) => p.name).sort(), jobs.map((j) => "farm_" + j).sort());
  const prompt = await client.getPrompt({ name: "farm_remix" });
  assert.match((prompt.messages[0].content as { text: string }).text, /farm_remix_start/);
  const { resources } = await client.listResources();
  assert.deepEqual(resources.map((r) => r.uri).sort(), [...jobs.map((j) => "farm://guide/" + j), "farm://registry"].sort());
  const guide = await client.readResource({ uri: "farm://guide/harvest" });
  assert.match((guide.contents[0] as { text: string }).text, /farm_ref_add/);
  const registry = await client.readResource({ uri: "farm://registry" });
  assert.ok(Array.isArray(JSON.parse((registry.contents[0] as { text: string }).text).refs));
});

test("a bad input is an error that says what to do", async () => {
  const result = await client.callTool({ name: "farm_get", arguments: { kind: "recipe", id: "no-such-recipe" } });
  assert.equal(result.isError, true);
  assert.match((result.content as { text: string }[])[0].text, /What to do: Known: /);
  const invalid = await client.callTool({ name: "farm_get", arguments: { kind: "nonsense" } });
  assert.equal(invalid.isError, true);
});
