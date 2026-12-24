import postcss from "postcss";
import { deltaE2000, lab, rgbOf } from "./colour.ts";
import { wears } from "./rules.ts";
import type { Tree } from "./tree.ts";
import { pxOf, workedOut, type Values } from "./values.ts";

export type Sort = "key" | "field" | "title" | "sheet" | "chip";
export interface Look { sort: Sort; part: string; of: string; file: string; line: number; values: Readonly<Record<string, string>> }
export interface Alike { sort: Sort; one: Look; two: Look; share: number; differ: string[] }

export const ALIKE = 0.25;
const LEAST = 4;
const SEEN = /^(?:background(?:-color)?|color|border(?:-width|-color)?|border-radius|font-size|font-weight|line-height|letter-spacing|padding(?:-block|-inline)?|min-height|height|gap|box-shadow)$/;
const KEYS = new Set(["button", "a", "summary", "Link", "NavLink"]);
const FIELDS = new Set(["input", "select", "textarea"]);

interface Dress { part: string; name: string; file: string; line: number; values: Map<string, string> }

function dressesOf(tree: Tree, values: Values): Map<string, Dress> {
  const found = new Map<string, Dress>();
  const take = (part: string | null, { file, text }: { file: string; text: string }) => postcss.parse(text).walkRules((rule) => {
    for (let at = rule.parent; at && at.type !== "root"; at = at.parent as typeof at) if (at.type === "atrule" && (at as { name?: string }).name !== "layer") return;
    for (const selector of rule.selectors) {
      const name = /^\.([a-z_][\w-]*)$/i.exec(selector)?.[1];
      if (!name) continue;
      const holder = part ?? tree.parts.find(({ worn }) => wears(worn, name))?.name;
      if (!holder) continue;
      const dress = found.get(`${holder} ${name}`) ?? { part: holder, name, file, line: rule.source?.start?.line ?? 1, values: new Map() };
      rule.each((line) => { if (line.type === "decl" && SEEN.test(line.prop)) dress.values.set(line.prop.replace("background-color", "background"), workedOut(line.value, values)); });
      found.set(`${holder} ${name}`, dress);
    }
  });
  for (const part of tree.parts) for (const sheet of part.sheets) take(part.name, sheet);
  for (const sheet of tree.loose) take(null, sheet);
  return found;
}

function sortOf(tags: ReadonlySet<string>, values: ReadonlyMap<string, string>): Sort | null {
  const has = (name: string) => values.has(name);
  if ([...tags].some((tag) => FIELDS.has(tag))) return "field";
  if ([...tags].some((tag) => /^h[1-6]$/.test(tag))) return "title";
  const isGround = has("background") && !/^(?:none|transparent)$/.test(values.get("background")!);
  if ([...tags].some((tag) => KEYS.has(tag))) return isGround || has("padding") || has("min-height") || has("border") ? "key" : null;
  if (!isGround || !has("border-radius")) return null;
  const height = pxOf(values.get("height") ?? values.get("min-height") ?? "");
  return height !== null && height <= 32 ? "chip" : has("padding") ? "sheet" : null;
}

export function looksOf(tree: Tree, values: Values): Look[] {
  const dresses = dressesOf(tree, values);
  const looks: Look[] = [];
  for (const part of tree.parts) {
    const own = [...dresses.values()].filter((dress) => dress.part === part.name);
    for (const dress of own) {
      const isKind = dress.name.includes("--");
      const base = isKind ? own.find(({ name }) => name === dress.name.replace(/--.*$/, "")) : undefined;
      if (isKind && !base) continue;
      const worn = new Map([...(base?.values ?? []), ...dress.values]);
      const tags = new Set([...(part.worn.tags.get(dress.name) ?? []), ...(base ? part.worn.tags.get(base.name) ?? [] : [])]);
      const sort = sortOf(tags, worn);
      if (sort) looks.push({ sort, part: part.name, of: `.${dress.name}`, file: dress.file, line: dress.line, values: Object.fromEntries([...worn].sort(([a], [b]) => (a < b ? -1 : 1))) });
    }
  }
  return looks;
}

function apart(one: string, two: string): number {
  if (one === two) return 0;
  const [a, b] = [pxOf(one), pxOf(two)];
  if (a !== null && b !== null) return Math.abs(a - b) <= 2 ? 0.5 : 1;
  const [c, d] = [rgbOf(one), rgbOf(two)];
  return c && d && deltaE2000(lab(c), lab(d)) < 5 ? 0.5 : 1;
}

export function alikeIn(looks: readonly Look[]): Alike[] {
  const pairs = looks.flatMap((one, at) => looks.slice(at + 1).flatMap((two): Alike[] => {
    if (one.sort !== two.sort || one.part === two.part) return [];
    const props = [...new Set([...Object.keys(one.values), ...Object.keys(two.values)])];
    const shared = props.filter((prop) => prop in one.values && prop in two.values);
    if (shared.length < LEAST) return [];
    const far = props.map((prop) => ({ prop, far: prop in one.values && prop in two.values ? apart(one.values[prop], two.values[prop]) : 1 }));
    const share = far.reduce((sum, { far: by }) => sum + by, 0) / props.length;
    return share <= ALIKE ? [{ sort: one.sort, one, two, share, differ: far.filter(({ far: by }) => by > 0).map(({ prop }) => `${prop} ${one.values[prop] ?? "none"} / ${two.values[prop] ?? "none"}`) }] : [];
  })).sort((a, b) => a.share - b.share);
  return [...new Map(pairs.toReversed().map((pair) => [`${pair.one.part} ${pair.one.of} ${pair.two.part} ${pair.two.of}`, pair])).values()].toReversed();
}

export interface Count { sort: Sort; parts: number; looks: number; alike: number }
export function countsOf(looks: readonly Look[], alike: readonly Alike[]): Count[] {
  return (["key", "field", "title", "sheet", "chip"] as const).map((sort) => {
    const mine = looks.filter((look) => look.sort === sort);
    return { sort, parts: new Set(mine.map(({ part }) => part)).size, looks: new Set(mine.map(({ values }) => JSON.stringify(values))).size, alike: alike.filter((one) => one.sort === sort).length };
  });
}

