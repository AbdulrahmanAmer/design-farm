import { cutAt } from "./colour.ts";
import { pxOf } from "./values.ts";

export interface Met { classes: string[]; states: string[]; isOwn: boolean; named: string[] }

const isComma = (sign: string): boolean => sign === ",";
const ESCAPE = /\\(?:([0-9a-f]{1,6})\s?|([\s\S]))/gi;
export const unescaped = (name: string): string => name.replace(ESCAPE, (_, code: string | undefined, sign: string | undefined) => (code ? String.fromCodePoint(parseInt(code, 16) || 0xfffd) : sign ?? ""));

const NAME = String.raw`(?:\\[0-9a-f]{1,6}\s?|\\[^\n]|[\w-]|[^\x00-\x7f])+`;
const CLASS = new RegExp(String.raw`\.(${NAME})`, "giu");
const PIECE = new RegExp(String.raw`^(?:\.(${NAME})|#${NAME}|(::?)(${NAME})|(\[)|[*&]|${NAME})`, "iu");

function closing(text: string, from: number): number {
  let depth = 0;
  let quote = "";
  for (let at = from; at < text.length; at += 1) {
    const sign = text[at];
    if (sign === "\\") at += 1;
    else if (quote) { if (sign === quote) quote = ""; } else if (sign === '"' || sign === "'") quote = sign;
    else if (sign === "(" || sign === "[") depth += 1;
    else if ((sign === ")" || sign === "]") && (depth -= 1) === 0) return at;
  }
  return text.length - 1;
}

function compoundsOf(selector: string): string[] {
  const out: string[] = [];
  let piece = "";
  for (let at = 0; at < selector.length;) {
    const sign = selector[at];
    const escape = sign === "\\" ? /^\\(?:[0-9a-f]{1,6}\s?|[\s\S])/i.exec(selector.slice(at))?.[0] ?? sign : null;
    if (escape) { piece += escape; at += escape.length; continue; }
    if (sign === "(" || sign === "[") { const end = closing(selector, at) + 1; piece += selector.slice(at, end); at = end; continue; }
    if (/[\s>+~]/.test(sign)) { if (piece) out.push(piece); piece = ""; } else piece += sign;
    at += 1;
  }
  if (piece) out.push(piece);
  return out;
}

interface Read { classes: string[]; states: string[]; isBeside: boolean }
const SAME_BOX = /^(?:root|host|scope)$/;
const BESIDE = /^(?:before|after|first-line|first-letter|placeholder)$/;

function labelOf(compound: string): string {
  const { classes, states } = readCompound(compound);
  return [...classes, ...states].join(" ");
}
const labelIn = (compound: string): string => labelOf(compound) || (/^[a-z][\w-]*$/i.test(compound) ? `<${compound}>` : "");

function readCompound(compound: string): Read {
  const read: Read = { classes: [], states: [], isBeside: false };
  for (let rest = compound; rest;) {
    const piece = PIECE.exec(rest);
    if (!piece) return { ...read, states: [...read.states, rest] };
    const [text, name, colons, pseudo, bracket] = piece;
    let end = text.length;
    if (name) read.classes.push(unescaped(name));
    else if (bracket) {
      end = closing(rest, 0) + 1;
      const inside = rest.slice(1, end - 1).replace(/["']/g, "").trim();
      read.states.push(inside.replace(/^data-(?:theme|mode)=/, ""));
    } else if (pseudo) {
      const args = rest[end] === "(" ? rest.slice(end + 1, closing(rest, end)) : null;
      if (args !== null) end = closing(rest, end) + 1;
      const [first = ""] = args === null ? [] : cutAt(args, isComma);
      if (colons === "::" || BESIDE.test(pseudo)) read.isBeside = true;
      else if (args === null) { if (!SAME_BOX.test(pseudo)) read.states.push(pseudo); }
      else if (/^(?:is|where)$/.test(pseudo)) read.states.push(...compoundsOf(first).filter((one) => one !== "*").map((one, _, all) => (all.length === 1 ? labelIn(one) : labelOf(one))).filter(Boolean));
      else if (pseudo === "not") read.states.push(`not ${compoundsOf(args).map(labelOf).join(" ")}`);
      else read.states.push(`${pseudo}(${unescaped(args)})`);
    }
    rest = rest.slice(end);
  }
  return read;
}

const NOT_OFF = /^(?:enabled|not (?:disabled|aria-disabled(?:=true)?|data-disabled(?:=true)?))$/;

export function meet(selector: string): Met[] {
  const whole = /^:(?:is|where)\(/.test(selector) && closing(selector, selector.indexOf("(")) === selector.length - 1;
  if (whole) return cutAt(selector.slice(selector.indexOf("(") + 1, -1), isComma).flatMap(meet);
  const compounds = compoundsOf(selector);
  const subject = readCompound(compounds.at(-1) ?? "");
  const around = compounds.slice(0, -1).map(labelOf).filter(Boolean);
  const states = [...new Set([...around, ...subject.states])];
  const kept = states.some((state) => !NOT_OFF.test(state)) ? states.filter((state) => !NOT_OFF.test(state)) : states;
  return [{ classes: subject.classes, states: kept, isOwn: subject.classes.length > 0 && !subject.isBeside, named: [...selector.matchAll(CLASS)].map(([, name]) => unescaped(name)) }];
}

export const nested = (selectors: readonly string[], parents: readonly string[]): string[] =>
  parents.flatMap((parent) => selectors.map((selector) => (/(?<!\\)&/.test(selector) ? selector.replace(/(?<!\\)&/g, () => parent) : `${parent} ${selector}`)));

const px = (text: string): string => { const got = pxOf(text.trim()); return got === null ? text.trim() : `${got}px`; };

export function mediaStates(params: string): string[] | null {
  const states: string[] = [];
  const text = params.toLowerCase().replace(/\bonly\b/g, "").trim();
  if (/^not\b.*\(\s*(?:any-)?hover\s*:\s*hover\s*\)/.test(text)) return null;
  for (const one of text.split(/\band\b/).map((part) => part.trim())) {
    if (!one || one === "screen" || one === "all" || /^\(\s*(?:any-)?(?:hover\s*:\s*hover|pointer\s*:\s*fine)\s*\)$/.test(one)) continue;
    const inside = one.replace(/^\(\s*|\s*\)$/g, "");
    const bound = /^(min-width|max-width)\s*:\s*(.+)$/.exec(inside) ?? /^width\s*(>=|>|<=|<)\s*(.+)$/.exec(inside);
    const scheme = /^prefers-color-scheme\s*:\s*(\w+)$/.exec(inside)?.[1];
    if (bound) states.push(`${/^(?:min-width|>=|>)$/.test(bound[1]) ? "from" : bound[1] === "<" ? "below" : "up to"} ${px(bound[2])}`);
    else states.push(scheme ?? (/^prefers-reduced-motion\s*:\s*reduce$/.test(inside) ? "reduced motion" : inside));
  }
  return states;
}

const BOUND = /^(from|below|up to) ([\d.]+)px$/;
export function isImplied(state: string, by: readonly string[]): boolean {
  if (by.includes(state)) return true;
  const mine = BOUND.exec(state);
  return mine !== null && by.some((one) => { const other = BOUND.exec(one); return other !== null && (other[1] === "from") === (mine[1] === "from") && (mine[1] === "from" ? Number(other[2]) >= Number(mine[2]) : Number(other[2]) <= Number(mine[2])); });
}
