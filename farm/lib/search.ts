/**
 * Find things in the farm by words. The index is built per call from the files (it is small): references, facets,
 * recipes, components, languages, remix runs, principles and guides. Also the one paginator every list uses.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { AXES, loadRegistry } from "./registry.ts";

export const SEARCH_KINDS = ["reference", "facet", "recipe", "component", "language", "remix", "principle", "guide"] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

export type Item = {
  kind: SearchKind;
  /** The id farm_get (or farm_guide for a guide) accepts. */
  id: string;
  title: string;
  /** Words that describe it: weight 2. */
  tags: string[];
  /** Free text: weight 1. */
  body: string;
  path: string;
};
/** match: the share of the query's words the item holds, 0 to 1. */
export type Hit = { kind: SearchKind; id: string; title: string; match: number; why: string; path: string };

const read = (root: string, path: string): string => (existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : "");
const dirs = (root: string, path: string): string[] => (existsSync(join(root, path)) ? readdirSync(join(root, path), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : []);

/** The comment at the top of a source file, else its doc comments, as plain text. */
export function commentOf(src: string): string {
  const lead = /^\s*(?:\/\*\*?([\s\S]*?)\*\/|((?:\/\/[^\n]*\n?)+))/.exec(src);
  const clean = (t: string) => t.replace(/^\s*(?:\*|\/\/)\s?/gm, "").replace(/\s+/g, " ").trim();
  if (lead) return clean(lead[1] ?? lead[2] ?? "");
  return clean([...src.matchAll(/\/\*\*([\s\S]*?)\*\//g)].map((m) => m[1]).join(" ")).slice(0, 600);
}

type Contract = { subject?: string; reference?: { id?: string }; keep?: { id: string; principle: string; why: string }[]; directions?: { id: string }[] };

/** Every searchable item of the farm. */
export function buildIndex(root: string): Item[] {
  const reg = loadRegistry(root);
  const items: Item[] = [];
  for (const r of reg.refs)
    items.push({ kind: "reference", id: r.id, title: r.title, tags: [r.state, r.role].filter((t): t is string => Boolean(t)), body: `${r.origin}\n${read(root, `refs/${r.id}/notes.md`)}`, path: `refs/${r.id}/notes.md` });
  for (const axis of AXES)
    for (const f of reg.facets[axis]) {
      const ref = reg.refs.find((r) => r.id === f.ref);
      items.push({ kind: "facet", id: `${axis}/${f.id}`, title: `${axis} ${f.id}`, tags: [axis, ref?.title ?? "", f.status ?? ""].filter(Boolean), body: f.note ?? "", path: `tokens/facets/${axis}` });
    }
  for (const [name, recipe] of Object.entries(reg.recipes))
    items.push({ kind: "recipe", id: name, title: name, tags: AXES.map((a) => recipe[a]), body: reg.refs.find((r) => r.id === reg.recipeRefs[name])?.title ?? "", path: "registry.json" });
  for (const c of reg.components)
    items.push({ kind: "component", id: c.name, title: c.name, tags: [c.layer, ...(c.variants ?? [])], body: [c.note ?? "", commentOf(read(root, c.file))].join("\n"), path: c.file });
  for (const k of reg.kits)
    items.push({ kind: "language", id: k.id, title: k.id, tags: [k.recipe], body: `${k.note ?? ""}\n${read(root, `${k.dir}/RULES.md`)}\n${read(root, `${k.dir}/LANGUAGE.md`)}`, path: `${k.dir}/${k.generated ? "RULES.md" : "LANGUAGE.md"}` });
  for (const run of dirs(root, "remix")) {
    const text = read(root, `remix/${run}/contract.json`);
    if (!text) continue;
    const c = JSON.parse(text) as Contract;
    const path = `remix/${run}/contract.json`;
    items.push({ kind: "remix", id: run, title: c.subject ?? run, tags: (c.directions ?? []).map((d) => d.id), body: `${c.subject ?? ""} ${c.reference?.id ?? ""}`, path });
    for (const k of c.keep ?? []) items.push({ kind: "principle", id: `${run}/${k.id}`, title: k.principle, tags: [run], body: k.why, path });
  }
  const guides = existsSync(join(root, "guides")) ? readdirSync(join(root, "guides")).filter((f) => f.endsWith(".md")).sort() : [];
  for (const g of guides) {
    const text = read(root, `guides/${g}`);
    items.push({ kind: "guide", id: basename(g, ".md"), title: /^#\s+(.+)$/m.exec(text)?.[1] ?? g, tags: [], body: text, path: `guides/${g}` });
  }
  return items;
}

const words = (query: string): string[] => [...new Set(query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean))];

/** A line of the body that holds a query word, shortened to 160 characters; the title when no line does. */
function why(item: Item, ws: string[]): string {
  const line = item.body.split("\n").map((l) => l.replace(/^[#>*\-\s`]+/, "").trim()).find((l) => ws.some((w) => l.toLowerCase().includes(w)));
  const text = (line ?? item.title).replace(/\s+/g, " ");
  return text.length > 160 ? text.slice(0, 159) + "…" : text;
}

/**
 * Items that hold at least one query word, best first. A word in the id or title scores 3, in the tags 2,
 * in the body 1; the score of an item is the sum over the words. Each hit says how many of the words it holds.
 */
export function searchIndex(items: Item[], query: string, kinds?: SearchKind[]): Hit[] {
  const ws = words(query);
  if (!ws.length) return [];
  const scored = items
    .filter((i) => !kinds?.length || kinds.includes(i.kind))
    .map((i) => {
      const head = `${i.id} ${i.title}`.toLowerCase();
      const tags = i.tags.join(" ").toLowerCase();
      const body = i.body.toLowerCase();
      const score = ws.reduce((n, w) => n + (head.includes(w) ? 3 : 0) + (tags.includes(w) ? 2 : 0) + (body.includes(w) ? 1 : 0), 0);
      return { i, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.i.kind.localeCompare(b.i.kind) || a.i.id.localeCompare(b.i.id));
  // match: the share of the query's words the item holds anywhere, so "nothing fits" (0.2) reads differently from a hit (1)
  const holds = (i: Item) => { const all = `${i.id} ${i.title} ${i.tags.join(" ")} ${i.body}`.toLowerCase(); return ws.filter((w) => all.includes(w)).length / ws.length; };
  return scored.map(({ i }) => ({ kind: i.kind, id: i.id, title: i.title, match: Math.round(holds(i) * 100) / 100, why: why(i, ws), path: i.path }));
}

export type Page<T> = { total: number; count: number; offset: number; has_more: boolean; next_offset: number | null; items: T[] };

/**
 * One page of a list: at most `limit` items, and fewer when their JSON would pass `budget` characters, so an
 * answer stays under the 25,000 character ceiling by returning fewer items, never by cutting text.
 */
export function paginate<T>(all: T[], limit: number, offset: number, budget = 18000): Page<T> {
  const items: T[] = [];
  let size = 0;
  for (const it of all.slice(offset, offset + limit)) {
    size += JSON.stringify(it).length + 1;
    if (items.length && size > budget) break;
    items.push(it);
  }
  const end = offset + items.length;
  return { total: all.length, count: items.length, offset, has_more: end < all.length, next_offset: end < all.length ? end : null, items };
}
