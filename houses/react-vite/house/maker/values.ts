import postcss from "postcss";
import { apartIn, colourOf, isColour, type Colour } from "./colour.ts";

export type Values = ReadonlyMap<string, string>;
export type Themes = Readonly<Record<string, Values>>;

const BASE = /^(?::root|html|:host)$/;
const themeOf = (selector: string): string | null => /^(?::root|html)?(?:\.|\[data-theme=["']?)([a-z][a-z0-9-]*)["']?\]?$/.exec(selector)?.[1] ?? null;

const SCHEME = /^\(\s*prefers-color-scheme\s*:\s*([a-z]+)\s*\)$/;
const isVar = (line: postcss.ChildNode): line is postcss.Declaration => line.type === "decl" && line.prop.startsWith("--") && !line.prop.includes("*");

export function themesIn(sheets: readonly string[], names: readonly string[], finished: readonly string[] = []): Themes {
  const base = new Map<string, string>();
  const own = new Map(names.map((name) => [name, new Map<string, string>()]));
  const read = [...sheets.map((sheet) => ({ root: postcss.parse(sheet), isFinished: false })), ...finished.map((sheet) => ({ root: postcss.parse(sheet), isFinished: true }))];
  const put = (target: Map<string, string>, line: postcss.Declaration) => target.set(line.prop, line.value.replace(/\s+/g, " "));
  for (const { root } of read) root.walkAtRules("theme", (theme) => { theme.each((line) => { if (isVar(line)) put(base, line); }); });
  for (const { root, isFinished } of read) root.walkRules((rule) => {
    const around = rule.parent?.type === "atrule" ? rule.parent as postcss.AtRule : null;
    const scheme = isFinished && around?.name === "media" ? own.get(SCHEME.exec(around.params)?.[1] ?? "") : undefined;
    if (around && around.name !== "layer" && !scheme) return;
    const targets = rule.selectors.flatMap((one) => (BASE.test(one) ? [scheme ?? base] : own.get(themeOf(one) ?? "") ?? []));
    if (targets.length) rule.each((line) => { if (isVar(line)) for (const target of targets) put(target, line); });
  });
  return Object.fromEntries(names.map((name) => [name, new Map([...base, ...own.get(name)!])]));
}

function replaceVars(text: string, values: Pick<Values, "get">, depth: number): string {
  const at = text.indexOf("var(");
  if (at < 0 || depth > 12) return text;
  let end = at + 4;
  for (let open = 1; end < text.length && open > 0; end += 1) open += text[end] === "(" ? 1 : text[end] === ")" ? -1 : 0;
  const inside = text.slice(at + 4, end - 1);
  const comma = inside.indexOf(",");
  const name = (comma < 0 ? inside : inside.slice(0, comma)).trim();
  const found = values.get(name) ?? (comma < 0 ? null : inside.slice(comma + 1).trim());
  const rest = replaceVars(text.slice(end), values, depth);
  return `${text.slice(0, at)}${found === null ? `VAR(${name})` : replaceVars(found, values, depth + 1)}${rest}`;
}
export const workedOut = (value: string, values: Pick<Values, "get">): string => replaceVars(value, values, 0).replaceAll("VAR(", "var(").replace(/\s+/g, " ").trim();

function sumOf(text: string): number {
  const signs = text.match(/\d*\.?\d+|[()+*/-]/g) ?? [];
  let at = 0;
  const one = (): number => {
    const sign = signs[at++];
    if (sign === "-") return -one();
    if (sign !== "(") return Number(sign);
    const inside = sum();
    at += 1;
    return inside;
  };
  const times = (): number => { let got = one(); while (signs[at] === "*" || signs[at] === "/") got = signs[at++] === "*" ? got * one() : got / one(); return got; };
  const sum = (): number => { let got = times(); while (signs[at] === "+" || signs[at] === "-") got = signs[at++] === "+" ? got + times() : got - times(); return got; };
  return at === signs.length ? NaN : sum();
}

export function pxOf(value: string): number | null {
  const plain = value.replaceAll("calc", "").replace(/(\d*\.?\d+)(px|rem|em)?/g, (_, figure: string, unit?: string) => String(Number(figure) * (unit === "rem" || unit === "em" ? 16 : 1)));
  if (!/^[\d.\s()+*/-]+$/.test(plain) || /\d\s+\d/.test(plain)) return null;
  const got = sumOf(plain);
  return Number.isFinite(got) ? Math.round(got * 100) / 100 : null;
}

export interface Near { what: "text" | "radius" | "colour" | "weight"; one: string; two: string; says: string }

export const STEP = 1.07;
export const SEEN = 2;
const HEAVY = 600;
const stemOf = (token: string): string => token.replace(/-?(?:\d*x[sl]|sm|md|lg|\d+)$/, "");

function stepsNear(what: "text" | "radius", tokens: readonly string[], values: Values): Near[] {
  const steps = tokens.flatMap((token) => { const px = pxOf(workedOut(values.get(token)!, values)); return px && px < 500 ? [{ token, px }] : []; }).sort((a, b) => a.px - b.px);
  return steps.slice(1).flatMap((step, at) => {
    const before = steps[at];
    return step.px > before.px && step.px / before.px < STEP ? [{ what, one: before.token, two: step.token, says: `${before.token} ${before.px}px beside ${step.token} ${step.px}px: one step drawn twice` }] : [];
  });
}

export const aliasesIn = (sheets: readonly string[]): Set<string> => { const found = new Set<string>(); for (const sheet of sheets) postcss.parse(sheet).walkAtRules("theme", (theme) => { theme.each((line) => { if (isVar(line) && /^var\(--[\w-]+\)$/.test(line.value.trim())) found.add(line.prop); }); }); return found; };

export function nearTokens(themes: Themes, sheets: readonly string[], aliases: ReadonlySet<string> = new Set()): Near[] {
  const [values] = Object.values(themes);
  if (!values) return [];
  const usedFor = (prop: RegExp) => {
    const used = new Set(sheets.flatMap((sheet) => [...sheet.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)].filter(([, name]) => prop.test(name)).flatMap(([, , value]) => [...value.matchAll(/var\((--[\w-]+)/g)].map(([, token]) => token))));
    const stems = new Set([...used].map(stemOf));
    return [...values.keys()].filter((token) => used.has(token) || (stemOf(token) !== token && stems.has(stemOf(token))));
  };
  const colours = [...values.keys()].filter((token) => !aliases.has(token)).flatMap((token) => {
    const seen = Object.values(themes).map((one) => colourOf(workedOut(one.get(token)!, one)));
    return seen.every((colour): colour is Colour => colour !== null) ? [{ token, text: JSON.stringify(seen), seen }] : [];
  });
  const near = colours.flatMap((one, at) => colours.slice(at + 1).flatMap((two): Near[] => {
    if (one.text === two.text) return [];
    const far = Math.max(...one.seen.map((colour, theme) => apartIn(colour, two.seen[theme])));
    return far < SEEN ? [{ what: "colour", one: one.token, two: two.token, says: `${one.token} beside ${two.token}: ${far.toFixed(1)} apart, nobody sees two colours` }] : [];
  }));
  return [...stepsNear("text", usedFor(/^font-size$/), values), ...stepsNear("radius", usedFor(/^border(?:-\w+)*-radius$/), values), ...near];
}

export const unreadColours = (themes: Themes): string[] => [...new Set(Object.values(themes).flatMap((values) => [...values].filter(([, value]) => { const text = workedOut(value, values); return isColour(text) && colourOf(text) === null; }).map(([token]) => token)))];

export interface Weight { name: string; value: string }
export const weightsIn = (name: string, css: string): Weight[] => { const found: Weight[] = []; postcss.parse(css).walkDecls("font-weight", ({ value }) => { found.push({ name, value }); }); return found; };

export function nearWeights(weights: readonly Weight[], values: Values): Near[] {
  const heavy = new Map<number, string>();
  for (const { name, value } of weights) {
    const weight = Number(workedOut(value, values).replace("bold", "700"));
    if (weight >= HEAVY && !heavy.has(weight)) heavy.set(weight, name);
  }
  const [first, ...more] = [...heavy].sort(([a], [b]) => a - b);
  return more.map(([weight, name]) => ({ what: "weight", one: first[1], two: name, says: `weight ${weight} in ${name} beside ${first[0]} in ${first[1]}: one weight for what is strong` }));
}
