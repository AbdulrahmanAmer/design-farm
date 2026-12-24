import fs from "node:fs";
import path from "node:path";
import { FILE, houseAbove, readHouse, under, type Placed } from "./config.ts";
import { exportsOf, wornIn, type Worn } from "./rules.ts";

export interface Source { file: string; text: string }
export interface Part { name: string; folder: string; files: string[]; codes: Source[]; sheets: Source[]; states: Source | null; exports: string[]; worn: Worn; inside: string[]; on: string[] }
export interface Tree { parts: Part[]; pages: Source[]; loose: Source[]; tokens: Source[]; finished: Source[]; beside: Source[]; placed: Placed }

const read = (placed: Placed, file: string): Source => ({ file, text: fs.readFileSync(path.join(placed.root, file), "utf8").replaceAll("\r\n", "\n") });
const isCode = (file: string): boolean => /\.[jt]sx$/.test(file) && !/\.(?:test|spec|stories|example)\.[jt]sx$/.test(file);
const small = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const tagsIn = (text: string): Set<string> => new Set([...text.matchAll(/<([A-Z]\w*)/g)].map(([, name]) => name));

function joined(codes: readonly Source[]): Worn {
  const all: Worn = { exact: new Set(), begun: new Set(), tags: new Map() };
  for (const { text } of codes) {
    const { exact, begun, tags } = wornIn(text);
    for (const name of exact) all.exact.add(name);
    for (const name of begun) all.begun.add(name);
    for (const [name, on] of tags) all.tags.set(name, new Set([...(all.tags.get(name) ?? []), ...on]));
  }
  return all;
}

function partFrom(placed: Placed, name: string, folder: string, files: string[]): Part {
  const states = files.find((file) => /\/states\.[jt]sx$/.test(file));
  const codes = files.filter((file) => isCode(file) && file !== states).map((file) => read(placed, file));
  return {
    name, folder, files, codes, sheets: files.filter((file) => file.endsWith(".css")).map((file) => read(placed, file)), states: states ? read(placed, states) : null,
    exports: [...new Set(codes.flatMap(({ text }) => exportsOf(text)))], worn: joined(codes), inside: [], on: [],
  };
}

export function partsOf(placed: Placed): Part[] {
  return placed.house.parts.flatMap((folder) => {
    const at = path.join(placed.root, folder);
    if (!fs.existsSync(at)) return [];
    return fs.readdirSync(at, { withFileTypes: true }).flatMap((one) => {
      if (one.isDirectory()) {
        if (placed.house.parts.includes(`${folder}/${one.name}`)) return [];
        const files = under(path.join(at, one.name), () => true).map((file) => `${folder}/${one.name}/${file}`);
        return files.some(isCode) ? [partFrom(placed, one.name, `${folder}/${one.name}`, files)] : [];
      }
      return isCode(one.name) ? [partFrom(placed, small(one.name.replace(/\.\w+$/, "")), folder, [`${folder}/${one.name}`])] : [];
    });
  }).filter(({ exports }) => exports.length).sort((a, b) => (a.name < b.name ? -1 : 1));
}

export const finishedFiles = ({ root, house: { classes } }: Placed): string[] => (classes ? under(path.join(root, classes), (file) => file.endsWith(".css")).map((file) => (file ? `${classes}/${file}` : classes)) : []);

export function treeOf(placed: Placed): Tree {
  const { house, root } = placed;
  const parts = partsOf(placed);
  const isPart = (file: string) => house.parts.some((folder) => file.startsWith(`${folder}/`));
  const pages = house.pages.flatMap((folder) => under(path.join(root, folder), isCode).map((file) => (file ? `${folder}/${file}` : folder)))
    .filter((file) => !isPart(file) && file !== house.house && !file.startsWith(`${house.house}/`)).map((file) => read(placed, file));
  const sheetsAt = (folders: readonly string[]) => folders.flatMap((folder) => under(path.join(root, folder), (file) => file.endsWith(".css")).map((file) => read(placed, file ? `${folder}/${file}` : folder)));
  const owner = new Map(parts.flatMap((part) => part.exports.map((name): [string, Part] => [name, part])));
  const holders = new Map<string, Part[]>();
  for (const part of parts) {
    const inside = new Set(part.codes.flatMap(({ text }) => [...tagsIn(text)]).flatMap((tag) => owner.get(tag)?.name ?? []).filter((name) => name !== part.name));
    part.inside = [...inside].sort();
    for (const name of inside) holders.set(name, [...(holders.get(name) ?? []), part]);
  }
  const direct = new Map<string, Set<string>>();
  for (const { file, text } of pages) for (const tag of tagsIn(text)) { const part = owner.get(tag); if (part) direct.set(part.name, (direct.get(part.name) ?? new Set()).add(file)); }
  const reach = (part: Part, seen: Set<string>): string[] => {
    if (seen.has(part.name)) return [];
    seen.add(part.name);
    return [...(direct.get(part.name) ?? []), ...(holders.get(part.name) ?? []).flatMap((one) => reach(one, seen))];
  };
  for (const part of parts) part.on = [...new Set(reach(part, new Set()))].sort();
  const besides = under(path.join(root, house.house), (file) => file.endsWith(".css") && !/^(?:rounds|history)\//.test(file)).map((file) => read(placed, `${house.house}/${file}`));
  return { parts, pages, loose: sheetsAt(house.sheets), tokens: sheetsAt(house.tokens), finished: finishedFiles(placed).map((file) => read(placed, file)), beside: besides, placed };
}

export function placedHere(from: string): Placed {
  const file = houseAbove(from);
  if (!file) throw new Error(`no ${FILE} at or above ${from}`);
  return readHouse(file);
}
