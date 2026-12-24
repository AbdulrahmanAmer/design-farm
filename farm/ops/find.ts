/** Operations that find things: items by words, and a component's source. The tokens operations are in tokens.ts. */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { cssPathOf, examplePathOf, loadRegistry } from "../lib/registry.ts";
import { buildIndex, paginate, searchIndex, SEARCH_KINDS } from "../lib/search.ts";
import { tokenOps } from "./tokens.ts";

export const search = defineOp({
  name: "search",
  title: "Find items by words",
  description:
    "Find farm items by words: references (with their notes), facets, recipes, components (with their leading comment), languages, remix runs, principles (the keep entries of remix contracts) and guides. Each hit carries match, the share of your words it holds (1 is all of them; under 0.5 the farm probably has nothing that fits). Returns hits with kind, id, title, the matching line and the file path, best first; the id is the one farm_get takes (a guide's id is the job name for farm_guide). Words in an id or title score 3, in tags 2, in the text 1. Use it before making anything new (variant before new component); use farm_get for one item in full.",
  kind: "read",
  jobs: [2, 3, 4, 5],
  input: z.strictObject({
    query: z.string().min(1).describe('Words to look for, e.g. "quiet glass card" or "dense table"'),
    kinds: z.array(z.enum(SEARCH_KINDS)).optional().describe("Only these kinds; all kinds when left out"),
    limit: z.number().int().min(1).max(50).default(10).describe("Hits per page"),
    offset: z.number().int().min(0).default(0).describe("Hits to skip, from next_offset of the last page"),
  }),
  example: { query: "ink" },
  run({ query, kinds, limit, offset }, { root }) {
    const hits = searchIndex(buildIndex(root), query, kinds);
    const page = paginate(hits, limit, offset);
    const { items, ...paging } = page;
    return {
      summary: hits.length ? `${hits.length} hit(s) for "${query}"; showing ${page.count} from ${offset}. Best: ${hits[0].kind} ${hits[0].id}, holding ${Math.round(hits[0].match * 100)}% of the words${hits[0].match < 0.5 ? " (weak: probably nothing fits)" : ""}.` : `No hit for "${query}".`,
      data: { query, ...paging, hits: items },
      next: hits.length ? ["farm_get: one hit in full (kind and id as listed)", "farm_component_code: the source of a component hit"] : ["farm_search: try fewer or other words, or drop the kinds filter"],
    };
  },
});

const PARTS = ["tsx", "css", "example"] as const;
type Part = (typeof PARTS)[number];
const LIMIT = 23000;

/** The exported `...Props` types whose name starts with the component's name, as written. */
export function exportedProps(src: string, component: string): string {
  const out: string[] = [];
  for (const m of src.matchAll(/export\s+(interface|type)\s+(\w*Props)\b/g)) {
    if (!m[2].startsWith(component)) continue;
    let depth = 0;
    let end = src.length;
    for (let i = (m.index ?? 0) + m[0].length; i < src.length; i++) {
      const ch = src[i];
      if (ch === "{") depth++;
      else if (ch === "}") { depth--; if (depth === 0 && m[1] === "interface") { end = i + 1; break; } }
      else if (ch === ";" && depth === 0) { end = i + 1; break; }
    }
    out.push(src.slice(m.index ?? 0, end).trim());
  }
  return out.join("\n\n");
}

export const componentCode = defineOp({
  name: "component_code",
  title: "A component's source",
  description:
    "The source of a registered component: its TSX, CSS and example file (path and text each) and the text of its exported Props types, to read before you write a variant of it; a project takes a component into its house with farm_house_part, never by copying this. One file can hold several components (Cards.tsx): the whole file is returned. When the answer would pass 25,000 characters the text of the largest part is left out and its path is given. Use farm_search to find a component by words, farm_get for its registry entry and provenance.",
  kind: "read",
  jobs: [2, 5],
  input: z.strictObject({
    name: z.string().min(1).describe('The component name, e.g. "Button"'),
    parts: z.array(z.enum(PARTS)).optional().describe("Which files; all three when left out"),
  }),
  example: { name: "Button" },
  run({ name, parts }, { root }) {
    const reg = loadRegistry(root);
    const c = reg.components.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!c) throw new FarmError(`No component "${name}".`, `Known: ${reg.components.map((x) => x.name).join(", ")}. Or call farm_search with kind component.`);
    const want = new Set<Part>(parts ?? PARTS);
    const paths: Record<Part, string> = { tsx: c.file, css: cssPathOf(c), example: examplePathOf(c) };
    if (!existsSync(join(root, c.file))) throw new FarmError(`${c.file} is missing.`, "Call farm_status: the registry names a file that is not there.");
    type Part2 = { path: string; text: string | null; omitted?: string };
    const files: Record<string, Part2 | null> = {};
    for (const p of PARTS) {
      if (!want.has(p)) continue;
      files[p] = existsSync(join(root, paths[p])) ? { path: paths[p], text: readFileSync(join(root, paths[p]), "utf8") } : null;
    }
    const props = exportedProps(readFileSync(join(root, c.file), "utf8"), c.name);
    const data = { name: c.name, layer: c.layer, files, props, omitted: [] as string[] };
    while (JSON.stringify(data).length > LIMIT) {
      const parts2 = Object.values(files).filter((f): f is Part2 => f !== null && f.text !== null);
      const largest = parts2.sort((a, b) => b.text!.length - a.text!.length)[0];
      if (!largest) break;
      largest.omitted = `The text is left out (${largest.text!.length} characters, over the 25,000 limit); read ${largest.path} directly.`;
      data.omitted.push(largest.path);
      largest.text = null;
    }
    return {
      summary: `Component ${c.name} (${c.layer}): ${Object.values(files).filter(Boolean).length} file(s)${data.omitted.length ? `; text left out for ${data.omitted.join(", ")}` : ""}.`,
      data,
      next: ["farm_house_part: bring it into a project's house", "farm_component_new: a new component of the farm, with from: set to this one for provenance", "farm_lint: check what you wrote against the farm's rules"],
    };
  },
});

export const findOps: Op[] = [search, componentCode, ...tokenOps];
