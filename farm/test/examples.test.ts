/**
 * The component examples the Studio and farm_render show: one <Name>.example.tsx next to each registered
 * component's source file, exporting `examples` with at least one entry, naming no raw colour. The files are
 * read as text (TSX is not imported in a Node test). Reads the farm itself; writes nothing.
 */
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { type Component, loadRegistry } from "../lib/registry.ts";
import { repo } from "./sandbox.ts";

const components: Component[] = loadRegistry(repo).components;
const exampleFile = (c: Component) => join(repo, dirname(c.file), `${c.name}.example.tsx`);

/** The entries of the `examples` object literal: the quoted titles at its top level. */
function exampleTitles(source: string): string[] {
  const start = source.search(/export const examples\s*:\s*Record<string, \(\) => JSX\.Element>\s*=\s*\{/);
  if (start < 0) return [];
  const body = source.slice(source.indexOf("{", source.indexOf("=", start + 20)));
  const titles: string[] = [];
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") { depth--; if (depth === 0) break; }
    else if (depth === 1 && ch === '"') {
      const end = body.indexOf('"', i + 1);
      if (/^\s*:\s*\(/.test(body.slice(end + 1, end + 6))) titles.push(body.slice(i + 1, end));
      i = end;
    }
  }
  return titles;
}

const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\(|\b(?:white|black|red|green|blue|orange|purple|gray|grey)\b\s*[;"'}]/;

describe("component examples", () => {
  test("the registry lists components, so the checks below are not vacuous", () => {
    assert.ok(components.length >= 50, `${components.length} components`);
  });
  test("every registered component has its example file next to its source", () => {
    const missing = components.filter((c) => !existsSync(exampleFile(c))).map((c) => `${c.name} (${dirname(c.file)}/${c.name}.example.tsx)`);
    assert.deepEqual(missing, []);
  });
  test("every example file exports `examples` with at least one entry", () => {
    const empty = components.filter((c) => existsSync(exampleFile(c)) && exampleTitles(readFileSync(exampleFile(c), "utf8")).length === 0).map((c) => c.name);
    assert.deepEqual(empty, []);
  });
  test("no example file names a raw colour", () => {
    const bad = components.filter((c) => existsSync(exampleFile(c)) && RAW_COLOUR.test(readFileSync(exampleFile(c), "utf8"))).map((c) => c.name);
    assert.deepEqual(bad, []);
  });
  test("the title reader counts top-level entries only", () => {
    const src = 'export const examples: Record<string, () => JSX.Element> = {\n  "A": () => <div style={{ width: 2 }} />,\n  "C d": () => { const x = { "E": (1) }; return <p/>; },\n};';
    assert.deepEqual(exampleTitles(src), ["A", "C d"]);
    assert.deepEqual(exampleTitles("export const other = {};"), []);
  });
});
