import { castOf, dressOf, type Dressed } from "./dress.ts";
import { bookOf, type Book } from "./finished.ts";
import { choicesOf, readerOf, tokensIn, wornBy, type Unread, type Wearer } from "./lists.ts";
import { blockOf } from "./rules.ts";
import type { Part, Tree } from "./tree.ts";
import { themesIn, workedOut, type Themes, type Values } from "./values.ts";

export interface Blind { lists: number; lost: Wearer[]; unexplained: number; parts: string[]; names: { name: string; times: number }[]; unread: Unread[]; handed: number; missing: string | null }
export interface Seen { book: Book; wearers: Wearer[]; blind: Blind; isStrange: (name: string) => boolean }

export const themesOf = (tree: Tree, names: readonly string[]): Themes => themesIn([...tree.tokens, ...tree.loose].map(({ text }) => text), names, tree.finished.map(({ text }) => text));

const MARK = /^(?:[\w-]+:)?(?:group|peer)(?:\/\S+)?$/;
const REMEMBERED = new WeakMap<Tree, Seen>();
export function seenIn(tree: Tree): Seen {
  const known = REMEMBERED.get(tree);
  if (known) return known;
  const texts = (sources: readonly { text: string }[]) => sources.map(({ text }) => text);
  const book = bookOf(texts(tree.finished), texts([...tree.parts.flatMap(({ sheets }) => sheets), ...tree.loose]), texts([...tree.tokens, ...tree.beside]));
  const reader = readerOf(tree.placed, new Set(tree.parts.flatMap((part) => part.exports)));
  const wearers = tree.parts.flatMap((part) => part.codes.flatMap(({ file }) => reader.wearersIn(part.name, file)));
  const plain = [...book.named].filter((name) => book.own.has(name) || !book.rules.has(name));
  const blocks = new Set([...book.own].filter((name) => /__|--/.test(name)).map(blockOf));
  const isStrange = (name: string): boolean => !book.named.has(name) && !blocks.has(name) && !MARK.test(name);
  const isKind = ({ start }: Unread): boolean => start !== undefined && start.length > 1 && plain.some((name) => name.startsWith(start));
  const times = new Map<string, number>();
  const lost = wearers.filter(({ names }) => {
    const strange = [...names].filter(isStrange);
    for (const name of strange) times.set(name, (times.get(name) ?? 0) + 1);
    return strange.length > 0;
  });
  const unread = new Map([...wearers.flatMap((wearer) => wearer.unread.filter((one) => !isKind(one))), ...reader.idle()].map((one) => [`${one.file}:${one.line} ${one.says}`, one]));
  const { classes } = tree.placed.house;
  const seen: Seen = {
    book, wearers, isStrange,
    blind: {
      lists: wearers.length, lost, unexplained: lost.length, parts: [...new Set(lost.map(({ part }) => part))], names: [...times].map(([name, count]) => ({ name, times: count })).sort((a, b) => b.times - a.times || (a.name < b.name ? -1 : 1)),
      unread: [...unread.values()], handed: wearers.filter(({ isHanded }) => isHanded).length, missing: classes && !tree.finished.length ? classes : null,
    },
  };
  REMEMBERED.set(tree, seen);
  return seen;
}

const many = (count: number, one: string, more = `${one}s`): string => `${count} ${count === 1 ? one : more}`;
const some = (all: readonly string[], most: number): string => `${all.slice(0, most).join(", ")}${all.length > most ? ` and ${all.length - most} more` : ""}`;
export function blindTexts({ unexplained, parts, names, unread, missing }: Blind, classes: string | undefined): string[] {
  const toDo = missing ? `house.json names ${missing}, and there is no sheet: build the project once` : classes ? `they are not in ${classes}: build the project again, and what is still named then sets nothing` : "when they come out of a build, such as Tailwind, build the project once and name its finished style sheet as \"classes\" in house.json";
  return [
    ...(unexplained ? [`${many(unexplained, "class list")} in ${many(parts.length, "part")} ${unexplained === 1 ? "wears" : "wear"} classes that no named sheet explains (${some(names.map(({ name }) => name), 6)}): ${toDo}`] : missing ? [toDo] : []),
    ...(unread.length ? [`${many(unread.length, "class list")} not readable, put together at run time: ${some(unread.map(({ file, line, says }) => `${file}:${line} ${says}`), 6)}`] : []),
  ];
}

const isFromFinished = ({ rules, own }: Book, name: string): boolean => rules.has(name) && !own.has(name);
export const isDressed = (tree: Tree, { name }: Part): boolean => tree.finished.length > 0 && seenIn(tree).wearers.some((wearer) => wearer.part === name && [...wearer.names].some((one) => isFromFinished(seenIn(tree).book, one)));

const LEAST = 4;
export interface Undrawn { lost: string[]; strange: string[] }
export function undrawnIn(tree: Tree, names: readonly string[], drawn: readonly string[]): Undrawn {
  const { book, wearers, isStrange } = seenIn(tree);
  const { named } = bookOf(drawn, []);
  const worn = new Set(wearers.filter(({ part }) => names.includes(part)).flatMap((wearer) => [...wearer.names]));
  const bare = [...worn].filter((name) => !named.has(name));
  const strange = bare.filter(isStrange);
  if (tree.finished.length) return { lost: bare.filter((name) => isFromFinished(book, name)), strange };
  return { lost: strange.length >= LEAST && strange.length * 2 > worn.size ? strange : [], strange: [] };
}

export interface Listed { wearer: Wearer; label: string; key: string; dressed: Dressed; beside: string[]; unsure: string[] }
export function listedIn(tree: Tree, themes: Themes, isOnlyFinished = false): Listed[] {
  if (!tree.finished.length) return [];
  const { book, wearers, isStrange } = seenIn(tree);
  const known = new Map<string, Dressed>();
  return wearers.flatMap((wearer): Listed[] => {
    if (![...wearer.names].some((name) => isFromFinished(book, name))) return [];
    return choicesOf(wearer.bits).map(({ label, chosen }) => {
      const placings = wornBy(wearer.bits, chosen).filter(({ name }) => !isOnlyFinished || isFromFinished(book, name));
      const text = placings.map(({ name, index }) => `${index ? "+" : ""}${name}`).join(" ");
      const dressed = known.get(text) ?? dressOf(placings, book, themes);
      known.set(text, dressed);
      const strangers = placings.filter(({ name }) => isStrange(name)).map(({ name }) => `.${name} is in no sheet`);
      return { wearer, label, key: placings.map(({ key }) => key).sort().join("|"), dressed, beside: [...new Set(placings.map(({ name }) => name).filter((name) => book.rules.get(name)?.some(({ isOwn }) => !isOwn)))].sort(), unsure: [...new Set([...wearer.unread.map(({ says }) => says), ...strangers])] };
    });
  });
}

export interface Used { part: string; file: string; prop: string; value: string; isBare: boolean }
const isEveryStep = (value: string): boolean => /infinity|\b\d{7,}px/.test(value);

export function usedIn(tree: Tree, values: Values): Used[] {
  if (!tree.finished.length) return [];
  const { book, wearers } = seenIn(tree);
  const seen = new Set<string>();
  return wearers.flatMap((wearer) => tokensIn(wearer.bits).flatMap(({ name, key }): Used[] => {
    if (seen.has(`${key} ${name}`) || !isFromFinished(book, name)) return [];
    seen.add(`${key} ${name}`);
    const last = new Map<string, { prop: string; value: string }>();
    const own = new Map<string, string>();
    for (const { lines, states, isOwn } of book.rules.get(name)!) for (const { prop, value } of lines) {
      if (prop.startsWith("--")) own.set(prop, value);
      else last.set(`${states.join()} ${isOwn} ${prop}`, { prop, value });
    }
    const all = { get: (asked: string) => own.get(asked) ?? values.get(asked) ?? book.starts.get(asked) };
    const isWritten = name.includes("[");
    return [...last.values()].map(({ prop, value }) => ({ part: wearer.part, file: wearer.file, prop, value: prop === "box-shadow" ? castOf(workedOut(value, all)) : workedOut(value, all), isBare: !isEveryStep(value) && (prop === "box-shadow" ? isWritten && [...own.values()].every((one) => !/var\(--(?!tw-)/.test(one)) : !value.includes("var(")) }));
  }));
}

