import { colourOf, cutAt } from "./colour.ts";
import type { Book, Line, Rule } from "./finished.ts";
import type { Placing } from "./lists.ts";
import { isImplied } from "./selector.ts";
import { pxOf, workedOut, type Values } from "./values.ts";

export interface State { label: string; parts: readonly string[]; isTheme: boolean }
export type Worn = Readonly<Record<string, string>>;
export interface Dressed { values: Worn; states: State[]; wornIn: (state: State | null) => Worn }

const SIDES = ["top", "right", "bottom", "left"] as const;
const CORNERS = ["top-left", "top-right", "bottom-right", "bottom-left"] as const;
const AXES: Readonly<Record<string, readonly string[]>> = { block: ["top", "bottom"], inline: ["left", "right"], "block-start": ["top"], "block-end": ["bottom"], "inline-start": ["left"], "inline-end": ["right"], top: ["top"], right: ["right"], bottom: ["bottom"], left: ["left"] };
const ENDS: Readonly<Record<string, string>> = { "start-start": "top-left", "start-end": "top-right", "end-end": "bottom-right", "end-start": "bottom-left" };
const STYLE = /^(?:none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset)$/;
const words = (value: string): string[] => cutAt(value, (sign) => /\s/.test(sign));
const four = ([a, b = a, c = a, d = b]: readonly string[]): string[] => [a, b, c, d];

export function longhands(prop: string, value: string): [string, string][] {
  const around = /^(padding|border)(?:-(block|inline|block-start|block-end|inline-start|inline-end|top|right|bottom|left))?(?:-(width|style|color))?$/.exec(prop);
  if (around) {
    const [, box, axis, kind] = around;
    const sides = axis ? AXES[axis] : SIDES;
    if (box === "padding") { const each = words(value); return axis ? sides.map((side, at) => [`padding-${side}`, each[at] ?? each[0] ?? value]) : four(each).map((one, at) => [`padding-${SIDES[at]}`, one]); }
    if (kind) { const each = kind === "color" && /\(/.test(value) && words(value).length === 1 ? [value] : words(value); return axis ? sides.map((side, at) => [`border-${side}-${kind}`, each[at] ?? each[0] ?? value]) : four(each).map((one, at) => [`border-${SIDES[at]}-${kind}`, one]); }
    const each = words(value);
    const style = each.find((one) => STYLE.test(one)) ?? "none";
    const width = each.find((one) => /^(?:\.?\d|calc\(|thin$|medium$|thick$)/.test(one)) ?? (style === "none" ? "0px" : "medium");
    const colour = each.find((one) => one !== style && one !== width) ?? "currentcolor";
    return sides.flatMap((side): [string, string][] => [[`border-${side}-width`, width], [`border-${side}-style`, style], [`border-${side}-color`, colour]]);
  }
  if (prop === "border-radius") return four(words(value.split("/")[0])).map((one, at) => [`border-${CORNERS[at]}-radius`, one]);
  const end = /^border-((?:start|end)-(?:start|end))-radius$/.exec(prop)?.[1];
  if (end) return [[`border-${ENDS[end]}-radius`, value]];
  if (prop === "gap") { const [row, column = row] = words(value); return [["row-gap", row], ["column-gap", column]]; }
  if (prop === "background") return /gradient\(|url\(/.test(value) ? [["background-color", "transparent"], ["background-image", value]] : [["background-color", value], ["background-image", "none"]];
  return [[prop, value]];
}

const ROUND = 500;
function plain(value: string): string {
  if (/infinity/.test(value)) return "9999px";
  const px = /[a-z(]/.test(value) ? pxOf(value) : null;
  return px === null ? value : /(?:px|r?em)\b/.test(value) ? `${px}px` : String(px);
}
function colour(value: string): string { const read = colourOf(value); return read?.alpha === 0 ? "transparent" : value; }
export const castOf = (value: string): string => cutAt(value, (sign) => sign === ",").filter((layer) => { const each = words(layer).filter((one) => one !== "inset"); return !(each.slice(0, -1).every((one) => pxOf(one) === 0) && each.length > 2) && colourOf(each.at(-1) ?? "")?.alpha !== 0; }).join(", ") || "none";
const joined = (each: readonly (string | undefined)[]): string | null => (!each.some((one) => one !== undefined) ? null : each.every((one) => one === each[0]) ? each[0]! : each.map((one) => one ?? "0px").join(" "));

function gathered(raw: ReadonlyMap<string, string>, edge: string | null): Record<string, string> {
  const left = new Map(raw);
  const out: Record<string, string> = {};
  const take = (prop: string): string | undefined => { const value = left.get(prop); left.delete(prop); return value; };
  const put = (prop: string, value: string | null | undefined, nothing: RegExp) => { if (value !== null && value !== undefined && !nothing.test(value)) out[prop] = value; };
  const sides = (kind: string) => SIDES.map((side) => take(kind === "padding" ? `padding-${side}` : `border-${side}-${kind}`));
  const [top, right, bottom, start] = sides("padding").map((one) => one && plain(one));
  put("padding-block", joined([top, bottom]), /^$/);
  put("padding-inline", joined([start, right]), /^$/);
  const width = joined(sides("width").map((one) => one && plain(one)));
  const only = (each: readonly (string | undefined)[]) => joined(each.filter((one) => one !== undefined));
  const style = only(sides("style"));
  const line = only(sides("color").map((one) => one && colour(one)));
  if (width !== null && !/^0(?:px)?$/.test(width) && style !== "none") {
    out["border-width"] = width;
    put("border-style", style, /^solid$/);
    out["border-color"] = line ?? (edge ? colour(edge) : "currentcolor");
  }
  put("border-radius", joined(CORNERS.map((corner) => take(`border-${corner}-radius`)).map((one) => { if (one === undefined) return undefined; const px = plain(one); return (pxOf(px) ?? 0) >= ROUND ? "9999px" : px; })), /^0(?:px)?$/);
  put("gap", joined([take("row-gap"), take("column-gap")].map((one) => one && plain(one))), /^(?:0(?:px)?|normal)$/);
  const ground = take("background-color");
  put("background", ground && colour(ground), /^(?:transparent|none|initial)$/);
  put("background-image", take("background-image"), /^(?:none|initial)$/);
  const ink = take("color");
  put("color", ink && colour(ink), /^inherit$/);
  const size = take("font-size");
  put("font-size", size && plain(size), /^inherit$/);
  const leading = take("line-height");
  if (leading !== undefined) {
    const by = size === undefined ? null : pxOf(size);
    const lines = by === null || /(?:px|r?em|%)(?![\w-])/.test(leading) ? null : pxOf(`(${leading}) * ${by}`);
    out["line-height"] = lines === null ? plain(leading) : `${lines}px`;
  }
  for (const prop of ["font-weight", "letter-spacing", "min-height", "height"]) { const value = take(prop); put(prop, value && plain(value), /^(?:auto|inherit|normal)$/); }
  const cast = take("box-shadow");
  put("box-shadow", cast && castOf(cast), /^none$/);
  for (const [prop, value] of left) out[prop] = plain(value);
  return out;
}

interface Entry { states: readonly string[]; order: readonly number[]; prop: string; value: string }
const before = (one: readonly number[], two: readonly number[]): number => { for (let at = 0; at < one.length; at += 1) if (one[at] !== two[at]) return one[at] - two[at]; return 0; };
const EXPANDED = new WeakMap<Line, [string, string][]>();
const expanded = (line: Line): [string, string][] => { const known = EXPANDED.get(line); if (known) return known; const made = line.prop.startsWith("--") ? [[line.prop, line.value] as [string, string]] : longhands(line.prop, line.value); EXPANDED.set(line, made); return made; };

const setsOnly = ({ lines }: Rule, prop: string): boolean => lines.every((line) => line.prop === prop || line.prop.startsWith("--"));
const sameStates = (one: Rule, two: Rule): boolean => one.states.join() === two.states.join();

export const LOOK = new Set(["background", "background-image", "color", "border-width", "border-style", "border-color", "border-radius", "font-size", "font-weight", "line-height", "letter-spacing", "padding-block", "padding-inline", "min-height", "height", "gap", "box-shadow"]);

export function dressOf(placings: readonly Placing[], book: Book, themes: Readonly<Record<string, Values>>): Dressed {
  const [usual = ""] = Object.keys(themes);
  const has = new Set(placings.map(({ name }) => name));
  const worn = placings.map(({ name, index }) => ({ index, rules: (book.rules.get(name) ?? []).filter(({ isOwn, classes }) => isOwn && classes.every((one) => has.has(one))) }));
  const isDropped = (rule: Rule, index: number): boolean => index > 0 && (setsOnly(rule, "line-height") || rule.lines.some(({ prop }) => prop === "font-size")) && worn.some((later) => later.index > index && later.rules.some((one) => sameStates(one, rule) && one.lines.some(({ prop }) => prop === "font-size")));
  const entries = worn.flatMap(({ index, rules }) => rules.filter((rule) => !isDropped(rule, index)).flatMap((rule): Entry[] => {
    const states = rule.states.filter((state) => state !== usual);
    return rule.lines.flatMap((line) => expanded(line).map(([prop, value]) => ({ states, prop, value, order: [line.isMust ? 1 : 0, book.rankOf(rule.layer), states.length, index, rule.at] })));
  })).sort((one, two) => before(one.order, two.order));

  const known = new Map<string, Worn>();
  const wornIn = (state: State | null): Worn => {
    const parts = state?.parts ?? [];
    const key = parts.join("|");
    const old = known.get(key);
    if (old) return old;
    const theme = themes[parts.find((part) => Object.hasOwn(themes, part)) ?? usual] ?? new Map<string, string>();
    const props = new Map<string, string>();
    const own = new Map<string, string>();
    for (const { states, prop, value } of entries) if (states.every((one) => isImplied(one, parts))) (prop.startsWith("--") ? own : props).set(prop, value);
    const values = { get: (name: string) => own.get(name) ?? theme.get(name) ?? book.starts.get(name) };
    const now = gathered(new Map([...props].map(([prop, value]) => [prop, workedOut(value, values)])), book.edge && workedOut(book.edge, values));
    known.set(key, now);
    return now;
  };
  const rest = wornIn(null);
  const sets = new Map<string, State>();
  for (const { states } of entries) if (states.length) { const parts = [...states].sort(); sets.set(parts.join(" + "), { label: parts.join(" + "), parts, isTheme: false }); }
  for (const name of Object.keys(themes)) if (name !== usual && !sets.has(name)) sets.set(name, { label: name, parts: [name], isTheme: true });
  const states = [...sets.values()].filter((state) => { const now = wornIn(state); return Object.keys({ ...rest, ...now }).some((prop) => now[prop] !== rest[prop]); }).sort((a, b) => a.parts.length - b.parts.length || (a.label < b.label ? -1 : 1));
  return { values: Object.fromEntries(Object.entries(rest).filter(([prop]) => LOOK.has(prop)).sort(([a], [b]) => (a < b ? -1 : 1))), states, wornIn };
}
