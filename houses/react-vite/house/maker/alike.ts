import postcss from "postcss";
import { apartIn, colourOf } from "./colour.ts";
import type { State, Worn } from "./dress.ts";
import { bookOf, type Book } from "./finished.ts";
import { wears } from "./rules.ts";
import { listedIn, themesOf } from "./seen.ts";
import { isImplied } from "./selector.ts";
import type { Tree } from "./tree.ts";
import { pxOf, workedOut, type Themes } from "./values.ts";

export type Sort = "key" | "field" | "title" | "sheet" | "chip";
export interface Place { part: string; of: string; file: string; line: number; source: string; families: ReadonlySet<string> }
export interface Look { sort: Sort; part: string; of: string; file: string; line: number; values: Worn; states: readonly State[]; wornIn: (state: State | null) => Worn; places: readonly Place[]; isListed: boolean; beside: readonly string[]; unsure: readonly string[] }
export interface Apart { state: string; differ: string[] }
export interface Alike { sort: Sort; one: Place; two: Place; share: number; differ: string[]; states: Apart[]; places: number; isWithin: boolean }

export const ALIKE = 0.25;
const LEAST = 4;
const NEAR = 5;
const LONG = 72;
const SEEN = /^(?:background(?:-color)?|color|border(?:-width|-color)?|border-radius|font-size|font-weight|line-height|letter-spacing|padding(?:-block|-inline)?|min-height|height|gap|box-shadow)$/;
const DRAWN = /^(?:opacity|visibility|text-(?:decoration|transform|shadow|underline)[\w-]*|font-(?:style|family)|filter|backdrop-filter|outline[\w-]*|transform|scale|rotate|translate|mix-blend-mode|background-[\w-]+|fill|stroke|animation|transition[\w-]*|cursor)$/;
const KEYS = new Set(["button", "a", "summary", "Link", "NavLink"]);
const FIELDS = new Set(["input", "select", "textarea"]);

interface Said { states: readonly string[]; prop: string; value: string }
interface Dress { part: string; name: string; file: string; line: number; values: Map<string, string>; said: Said[] }
const propOf = (prop: string): string => prop.replace("background-color", "background");

function dressesOf(tree: Tree): Map<string, Dress> {
  const found = new Map<string, Dress>();
  const holderOf = (part: string | null, name: string) => part ?? tree.parts.find(({ worn }) => wears(worn, name))?.name;
  const take = (part: string | null, { file, text }: { file: string; text: string }) => postcss.parse(text).walkRules((rule) => {
    for (let at = rule.parent; at && at.type !== "root"; at = at.parent as typeof at) if (at.type === "atrule" && (at as { name?: string }).name !== "layer") return;
    for (const selector of rule.selectors) {
      const name = /^\.([a-z_][\w-]*)$/i.exec(selector)?.[1];
      const holder = name && holderOf(part, name);
      if (!holder) continue;
      const dress: Dress = found.get(`${holder} ${name}`) ?? { part: holder, name, file, line: rule.source?.start?.line ?? 1, values: new Map(), said: [] };
      rule.each((line) => {
        if (line.type !== "decl") return;
        if (SEEN.test(line.prop)) dress.values.set(propOf(line.prop), line.value);
        dress.said.push({ states: [], prop: propOf(line.prop), value: line.value });
      });
      found.set(`${holder} ${name}`, dress);
    }
  });
  const takeStates = (part: string | null, book: Book) => {
    for (const rule of [...book.rules.values()].flat().sort((a, b) => a.at - b.at)) {
      if (!rule.isOwn || (!rule.states.length && rule.classes.length < 2)) continue;
      const name = rule.classes.find((one) => found.has(`${holderOf(part, one)} ${one}`));
      const dress = name && found.get(`${holderOf(part, name)} ${name}`);
      if (dress) for (const { prop, value } of rule.lines) dress.said.push({ states: [...rule.states, ...rule.classes.filter((one) => one !== name)], prop: propOf(prop), value });
    }
  };
  for (const part of tree.parts) for (const sheet of part.sheets) take(part.name, sheet);
  for (const sheet of tree.loose) take(null, sheet);
  for (const part of tree.parts) if (part.sheets.length) takeStates(part.name, bookOf([], part.sheets.map(({ text }) => text)));
  if (tree.loose.length) takeStates(null, bookOf([], tree.loose.map(({ text }) => text)));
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

const inOrderOf = (worn: Worn): [string, string][] => Object.entries(worn).sort(([a], [b]) => (a < b ? -1 : 1));
function movesOf({ states, wornIn }: Pick<Look, "states" | "wornIn">): [string, string[]][] {
  const rest = wornIn(null);
  return states.flatMap((state): [string, string[]][] => {
    const now = wornIn(state);
    const moved = [...new Set([...Object.keys(rest), ...Object.keys(now)])].sort().filter((prop) => now[prop] !== rest[prop]).map((prop) => `${prop} ${now[prop] ?? "none"}`);
    return moved.length ? [[state.label, moved]] : [];
  });
}

function wornFrom(said: readonly Said[], themes: Themes): { states: State[]; wornIn: Look["wornIn"] } {
  const [usual] = Object.keys(themes);
  const known = new Map<string, Worn>();
  const inOrder = said.map((one, at) => ({ ...one, at })).sort((a, b) => a.states.length - b.states.length || a.at - b.at);
  const wornIn = (state: State | null): Worn => {
    const parts = state?.parts ?? [];
    const key = parts.join("|");
    const old = known.get(key);
    if (old) return old;
    const theme = themes[parts.find((part) => Object.hasOwn(themes, part)) ?? usual] ?? new Map<string, string>();
    const raw = new Map(inOrder.filter(({ states }) => states.every((one) => isImplied(one, parts))).map(({ prop, value }) => [prop, value]));
    const values = { get: (name: string) => raw.get(name) ?? theme.get(name) };
    const now = Object.fromEntries([...raw].filter(([prop]) => !prop.startsWith("--")).map(([prop, value]) => [prop, workedOut(value, values)]));
    known.set(key, now);
    return now;
  };
  const states = new Map<string, State>();
  for (const { states: all } of said) if (all.length) { const parts = [...new Set(all)].sort(); states.set(parts.join(" + "), { label: parts.join(" + "), parts, isTheme: false }); }
  for (const name of Object.keys(themes)) if (name !== usual && !states.has(name)) states.set(name, { label: name, parts: [name], isTheme: true });
  return { states: [...states.values()].sort((a, b) => a.parts.length - b.parts.length || (a.label < b.label ? -1 : 1)), wornIn };
}

function sheetLooks(tree: Tree, themes: Themes): Look[] {
  const [values] = Object.values(themes);
  const dresses = [...dressesOf(tree).values()].map((dress) => ({ ...dress, values: new Map([...dress.values].map(([prop, value]) => [prop, workedOut(value, values)])) }));
  return tree.parts.flatMap((part) => {
    const own = dresses.filter((dress) => dress.part === part.name);
    return own.flatMap((dress): Look[] => {
      const isKind = dress.name.includes("--");
      const block = dress.name.replace(/--.*$/, "");
      const base = isKind ? own.find(({ name }) => name === block) : undefined;
      if (isKind && !base) return [];
      const worn = new Map([...(base?.values ?? []), ...dress.values]);
      const tags = new Set([...(part.worn.tags.get(dress.name) ?? []), ...(base ? part.worn.tags.get(base.name) ?? [] : [])]);
      const sort = sortOf(tags, worn);
      if (!sort) return [];
      const place = { part: part.name, of: `.${dress.name}`, file: dress.file, line: dress.line, source: `${part.name} ${dress.name}`, families: new Set([`${part.name} ${block}`]) };
      return [{ sort, ...place, values: Object.fromEntries(inOrderOf(Object.fromEntries(worn))), ...wornFrom([...(base?.said ?? []), ...dress.said], themes), places: [place], isListed: false, beside: [], unsure: [] }];
    });
  });
}

function listedLooks(tree: Tree, themes: Themes): Look[] {
  const found = new Map<string, Look & { places: Place[] }>();
  for (const { wearer, label, key, dressed, beside, unsure } of listedIn(tree, themes)) {
    if (wearer.isAddition) continue;
    const { values } = dressed;
    const forSort = new Map([...Object.entries(values), ...("border-width" in values ? [["border", values["border-width"]] as const] : []), ...("padding-block" in values || "padding-inline" in values ? [["padding", "set"] as const] : [])]);
    const sort = sortOf(wearer.tags, forSort);
    if (!sort) continue;
    const drawn = inOrderOf(dressed.wornIn(null)).filter(([prop]) => DRAWN.test(prop));
    const text = JSON.stringify([sort, values, drawn, movesOf(dressed), beside, unsure]);
    const place = { part: wearer.part, of: `${wearer.of}${label ? ` ${label}` : ""}`, file: wearer.file, line: wearer.line, source: key, families: wearer.families };
    const old = found.get(text);
    if (old) old.places.push(place);
    else found.set(text, { sort, ...place, values, states: dressed.states, wornIn: dressed.wornIn, places: [place], isListed: true, beside, unsure });
  }
  return [...found.values()];
}

export const looksOf = (tree: Tree, themes: Themes): Look[] => [...sheetLooks(tree, themes), ...listedLooks(tree, themes)];

function apart(one: string, two: string): number {
  if (one === two) return 0;
  const [a, b] = [pxOf(one), pxOf(two)];
  if (a !== null && b !== null) return Math.abs(a - b) <= 2 ? 0.5 : 1;
  const [c, d] = [colourOf(one), colourOf(two)];
  return c && d && apartIn(c, d) < NEAR ? 0.5 : 1;
}

function apartInStates(one: Look, two: Look): Apart[] {
  const [first, second] = [one.wornIn(null), two.wornIn(null)];
  const states = new Map<string, State>();
  for (const state of [...one.states, ...two.states]) if (!states.has(state.label) || !state.isTheme) states.set(state.label, state);
  const out: (Apart & { parts: readonly string[] })[] = [];
  const short = (value = "none") => (value.length > LONG ? `${value.slice(0, LONG - 1)}…` : value);
  const say = (prop: string, a: Worn, b: Worn) => `${prop} ${short(a[prop])} / ${short(b[prop])}`;
  if (one.isListed && two.isListed) {
    const differ = [...new Set([...Object.keys(first), ...Object.keys(second)])].filter((prop) => DRAWN.test(prop) && !(prop in one.values) && !(prop in two.values) && first[prop] !== second[prop]).map((prop) => say(prop, first, second));
    if (differ.length) out.push({ state: "", differ, parts: [] });
    const [mine, theirs] = [one.beside.filter((name) => !two.beside.includes(name)), two.beside.filter((name) => !one.beside.includes(name))];
    if (mine.length || theirs.length) out.push({ state: "inside or beside it", differ: [`${mine.join(" ") || "none"} / ${theirs.join(" ") || "none"}`], parts: [] });
  }
  for (const { label, parts, isTheme } of [...states.values()].sort((a, b) => a.parts.length - b.parts.length)) {
    const state = { label, parts, isTheme };
    const [a, b] = [one.wornIn(state), two.wornIn(state)];
    const differ = [...new Set([...Object.keys(a), ...Object.keys(b), ...Object.keys(first), ...Object.keys(second)])]
      .filter((prop) => a[prop] !== b[prop] && (a[prop] !== first[prop] || b[prop] !== second[prop]) && !(isTheme && first[prop] !== second[prop]))
      .map((prop) => say(prop, a, b))
      .filter((text) => !out.some((known) => known.parts.every((part) => parts.includes(part)) && known.differ.includes(text)));
    if (differ.length) out.push({ state: label, differ, parts });
  }
  const unsure = [...new Set([...one.unsure, ...two.unsure])];
  return [...out.map(({ state, differ }) => ({ state, differ })), ...(unsure.length ? [{ state: "not read", differ: unsure }] : [])];
}

function pairOf(one: Look, two: Look): [Place, Place] | null {
  let near: [Place, Place] | null = null;
  for (const a of one.places) for (const b of two.places) {
    if (a === b || a.source === b.source || [...a.families].some((family) => b.families.has(family))) continue;
    if (a.part !== b.part) return [a, b];
    near ??= [a, b];
  }
  return near;
}

function distances(looks: readonly Look[]): (one: number, two: number) => number | null {
  const props = [...new Set(looks.flatMap(({ values }) => Object.keys(values)))];
  const texts = [""];
  const ids = new Map<string, number>();
  const idOf = (value: string | undefined): number => {
    if (value === undefined) return 0;
    const old = ids.get(value);
    if (old !== undefined) return old;
    ids.set(value, texts.length);
    return texts.push(value) - 1;
  };
  const rows = looks.map(({ values }) => props.map((prop) => idOf(values[prop])));
  const known = new Map<number, number>();
  const farOf = (one: number, two: number): number => {
    if (one === two) return 0;
    const key = one * texts.length + two;
    const old = known.get(key);
    if (old !== undefined) return old;
    const far = apart(texts[one], texts[two]);
    known.set(key, far);
    return far;
  };
  return (one, two) => {
    const [mine, theirs] = [rows[one], rows[two]];
    let [shared, count, sum] = [0, 0, 0];
    for (let at = 0; at < mine.length; at += 1) {
      const [a, b] = [mine[at], theirs[at]];
      if (!a && !b) continue;
      count += 1;
      if (a && b) { shared += 1; sum += farOf(a, b); } else sum += 1;
    }
    return shared < LEAST || sum / count > ALIKE ? null : sum / count;
  };
}

export function alikeIn(looks: readonly Look[]): Alike[] {
  const shareOf = distances(looks);
  const pairs: Alike[] = [];
  const put = (one: Look, two: Look, share: number, places: number) => {
    const pair = pairOf(one, two);
    if (!pair) return;
    const differ = [...new Set([...Object.keys(one.values), ...Object.keys(two.values)])].filter((prop) => one.values[prop] !== two.values[prop]).map((prop) => `${prop} ${one.values[prop] ?? "none"} / ${two.values[prop] ?? "none"}`);
    pairs.push({ sort: one.sort, one: pair[0], two: pair[1], share, differ, states: apartInStates(one, two), places, isWithin: pair[0].part === pair[1].part });
  };
  looks.forEach((one, at) => {
    if (one.places.length > 1) put(one, one, 0, one.places.length);
    for (let next = at + 1; next < looks.length; next += 1) {
      if (one.sort !== looks[next].sort) continue;
      const share = shareOf(at, next);
      if (share !== null) put(one, looks[next], share, one.places.length + looks[next].places.length);
    }
  });
  return pairs.sort((a, b) => a.share - b.share);
}

const COMPARED = new WeakMap<Tree, { looks: Look[]; pairs: Alike[] }>();
export function comparedIn(tree: Tree): { looks: Look[]; pairs: Alike[] } {
  const known = COMPARED.get(tree);
  if (known) return known;
  const looks = looksOf(tree, themesOf(tree, [...new Set([...tree.placed.house.themes, "dark"])]));
  const compared = { looks, pairs: alikeIn(looks) };
  COMPARED.set(tree, compared);
  return compared;
}

export const isTwin = ({ share, states }: Alike): boolean => share === 0 && !states.length;
export const differenceOf = ({ differ, states }: Alike): string => [differ.join(", "), ...states.map(({ state, differ: all }) => (state ? `${state}: ${all.join(", ")}` : all.join(", ")))].filter(Boolean).join("; ") || "no difference";

export interface Count { sort: Sort; parts: number; looks: number; alike: number; places: number }
export function countsOf(looks: readonly Look[], alike: readonly Alike[]): Count[] {
  return (["key", "field", "title", "sheet", "chip"] as const).map((sort) => {
    const mine = looks.filter((look) => look.sort === sort);
    const text = (look: Look) => JSON.stringify([look.values, movesOf(look)]);
    return { sort, parts: new Set(mine.flatMap(({ places }) => places.map(({ part }) => part))).size, looks: new Set(mine.map(text)).size, alike: alike.filter((one) => one.sort === sort && !one.isWithin).length, places: mine.reduce((sum, { places }) => sum + places.length, 0) };
  });
}
