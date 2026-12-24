import postcss from "postcss";
import { deltaE2000, lab, rgbOf } from "./colour.ts";

export type Values = ReadonlyMap<string, string>;
export type Themes = Readonly<Record<string, Values>>;

const BASE = /^(?::root|html|:host)$/;
const themeOf = (selector: string): string | null => /^(?::root|html)?(?:\.|\[data-theme=["']?)([a-z][a-z0-9-]*)["']?\]?$/.exec(selector)?.[1] ?? null;

export function themesIn(sheets: readonly string[], names: readonly string[]): Themes {
  const base = new Map<string, string>();
  const own = new Map(names.map((name) => [name, new Map<string, string>()]));
  for (const sheet of sheets) postcss.parse(sheet).walkRules((rule) => {
    const parent = rule.parent;
    if (parent?.type === "atrule" && (parent as { name?: string }).name !== "layer") return;
    const targets = rule.selectors.flatMap((one) => (BASE.test(one) ? [base] : own.get(themeOf(one) ?? "") ?? []));
    if (targets.length) rule.each((line) => { if (line.type === "decl" && line.prop.startsWith("--")) for (const target of targets) target.set(line.prop, line.value.replace(/\s+/g, " ")); });
  });
  return Object.fromEntries(names.map((name) => [name, new Map([...base, ...own.get(name)!])]));
}

function replaceVars(text: string, values: Values, depth: number): string {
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
export const workedOut = (value: string, values: Values): string => replaceVars(value, values, 0).replaceAll("VAR(", "var(").replace(/\s+/g, " ").trim();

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

export function nearTokens(themes: Themes, sheets: readonly string[]): Near[] {
  const [values] = Object.values(themes);
  if (!values) return [];
  const usedFor = (prop: RegExp) => {
    const used = new Set(sheets.flatMap((sheet) => [...sheet.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)].filter(([, name]) => prop.test(name)).flatMap(([, , value]) => [...value.matchAll(/var\((--[\w-]+)/g)].map(([, token]) => token))));
    const stems = new Set([...used].map(stemOf));
    return [...values.keys()].filter((token) => used.has(token) || (stemOf(token) !== token && stems.has(stemOf(token))));
  };
  const colours = [...values.keys()].flatMap((token) => {
    const seen = Object.values(themes).map((one) => rgbOf(workedOut(one.get(token)!, one)));
    return seen.every((rgb) => rgb !== null) ? [{ token, text: seen.join("|"), labs: seen.map((rgb) => lab(rgb!)) }] : [];
  });
  const near = colours.flatMap((one, at) => colours.slice(at + 1).flatMap((two): Near[] => {
    if (one.text === two.text) return [];
    const far = Math.max(...one.labs.map((value, theme) => deltaE2000(value, two.labs[theme])));
    return far < SEEN ? [{ what: "colour", one: one.token, two: two.token, says: `${one.token} beside ${two.token}: ${far.toFixed(1)} apart, nobody sees two colours` }] : [];
  }));
  return [...stepsNear("text", usedFor(/^font-size$/), values), ...stepsNear("radius", usedFor(/^border(?:-\w+)*-radius$/), values), ...near];
}

export function nearWeights(sheets: readonly { name: string; css: string }[], values: Values): Near[] {
  const heavy = new Map<number, string>();
  for (const { name, css } of sheets) postcss.parse(css).walkDecls("font-weight", (line) => {
    const weight = Number(workedOut(line.value, values).replace("bold", "700"));
    if (weight >= HEAVY && !heavy.has(weight)) heavy.set(weight, name);
  });
  const [first, ...more] = [...heavy].sort(([a], [b]) => a - b);
  return more.map(([weight, name]) => ({ what: "weight", one: first[1], two: name, says: `weight ${weight} in ${name} beside ${first[0]} in ${first[1]}: one weight for what is strong` }));
}
