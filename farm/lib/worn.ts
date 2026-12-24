import { colourOf } from "../../houses/react-vite/house/maker/colour.ts";
import type { Worn } from "../../houses/react-vite/house/maker/dress.ts";
import { blindTexts, listedIn, seenIn, themesOf, type Blind } from "../../houses/react-vite/house/maker/seen.ts";
import type { Tree } from "../../houses/react-vite/house/maker/tree.ts";
import { wordsIn } from "../../houses/react-vite/house/maker/rules.ts";
import { bookOf } from "../../houses/react-vite/house/maker/finished.ts";
import { auditText } from "./slop.ts";

const two = (channel: number): string => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0");
const plainColour = (value: string): string => { const read = colourOf(value); return read ? `#${read.rgb.map(two).join("")}${read.alpha < 1 ? two(read.alpha * 255) : ""}` : value; };

export function withPlainColours(value: string): string {
  const start = /(?:rgba?|hsla?|oklab|oklch|color-mix)\(/.exec(value);
  if (!start) return value;
  let end = start.index + start[0].length;
  for (let open = 1; end < value.length && open > 0; end += 1) open += value[end] === "(" ? 1 : value[end] === ")" ? -1 : 0;
  return `${value.slice(0, start.index)}${plainColour(value.slice(start.index, end))}${withPlainColours(value.slice(end))}`;
}

function bodyOf(worn: Worn): string {
  const { "border-width": width, "border-style": style = "solid", "border-color": colour, scale, ...rest } = worn;
  return [
    ...(width ? [`border: ${width} ${style} ${colour}`] : []),
    ...(scale ? [`transform: scale(${scale})`] : []),
    ...Object.entries(rest).map(([prop, value]) => `${prop}: ${value}`),
  ].map(withPlainColours).join("; ");
}

export interface Habit { file: string; line: number; found: string; rule: string }
export function habitsWorn(tree: Tree, names: readonly string[]): Habit[] {
  const { themes } = tree.placed.house;
  const listed = listedIn(tree, themesOf(tree, themes), true).filter(({ wearer }) => names.includes(wearer.part));
  return names.flatMap((name) => {
    const seen = new Set<unknown>();
    const mine = listed.filter(({ wearer, dressed }) => wearer.part === name && !seen.has(dressed) && seen.add(dressed));
    const lines = mine.flatMap(({ wearer, dressed }, at) => [null, ...dressed.states.filter(({ isTheme, parts }) => !isTheme && !parts.some((part) => part.startsWith("focus")))].map((state) => ({ wearer, text: `.worn-${at}${state?.parts.includes("hover") ? ":hover" : ""} { ${bodyOf(dressed.wornIn(state))}; }` })));
    const all = auditText(lines.map(({ text }) => text).join("\n"), name);
    const once = new Map<string, Habit>();
    for (const { rule, line, found } of all) {
      const { wearer } = lines[line - 1];
      const key = `${rule} ${wearer.file}:${wearer.line}`;
      if (!once.has(key)) once.set(key, { file: wearer.file, line: wearer.line, found, rule });
    }
    return [...once.values()];
  });
}

export function blindIn(tree: Tree, names: readonly string[]): string[] {
  const { wearers, blind, isStrange } = seenIn(tree);
  const isMine = (part: string) => names.includes(part);
  const files = new Set(tree.parts.filter(({ name }) => isMine(name)).flatMap((part) => part.files));
  const mine: Blind = { ...blind, parts: blind.parts.filter(isMine), unexplained: blind.lost.filter(({ part }) => isMine(part)).length, names: blind.names.filter(({ name }) => isStrange(name) && wearers.some((wearer) => isMine(wearer.part) && blind.lost.includes(wearer) && wearer.names.has(name))), unread: blind.unread.filter(({ file }) => files.has(file)) };
  return mine.unexplained || mine.unread.length ? blindTexts(mine, tree.placed.house.classes) : [];
}

export function classMoves(tree: Tree, name: string, before: readonly string[], after: readonly string[]): string[] {
  const { book, wearers, isStrange } = seenIn(tree);
  const [was, is] = [before, after].map((texts) => new Set(texts.flatMap((text) => [...wordsIn(text)])));
  const worn = new Set(wearers.filter(({ part }) => part === name).flatMap(({ names }) => [...names]));
  return [...new Set([...was, ...is])].filter((word) => was.has(word) !== is.has(word)).flatMap((word) => {
    const rules = (book.rules.get(word) ?? []).filter(({ isFinished, states, isOwn }) => isFinished && (states.length > 0 || !isOwn));
    const where = rules.length ? [...new Set(rules.map(({ states }) => states.join(" + ") || "what lies inside or beside it"))].join(", ") : is.has(word) && worn.has(word) && isStrange(word) ? "no sheet explains it" : "";
    return where ? [`class ${word}: ${was.has(word) ? "gone" : "new"} (${where})`] : [];
  });
}

const LEAST = 4;
export interface Undrawn { lost: string[]; strange: string[] }
export function undrawnIn(tree: Tree, names: readonly string[], drawn: readonly string[]): Undrawn {
  const { book, wearers, isStrange } = seenIn(tree);
  const { named } = bookOf(drawn, []);
  const worn = new Set(wearers.filter(({ part }) => names.includes(part)).flatMap((wearer) => [...wearer.names]));
  const bare = [...worn].filter((name) => !named.has(name));
  const strange = bare.filter(isStrange);
  if (tree.finished.length) return { lost: bare.filter((name) => book.rules.has(name) && !book.own.has(name)), strange };
  return { lost: strange.length >= LEAST && strange.length * 2 > worn.size ? strange : [], strange: [] };
}
