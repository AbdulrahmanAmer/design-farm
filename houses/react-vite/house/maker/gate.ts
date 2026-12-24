import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { alikeIn, looksOf } from "./alike.ts";
import { placeOf, under, type Placed } from "./config.ts";
import { made } from "./make.ts";
import { pageFaults, partFaults, sheetFaults, type Kind } from "./rules.ts";
import { placedHere, treeOf, type Tree } from "./tree.ts";
import { nearTokens, nearWeights, themesIn } from "./values.ts";
import { ROUNDS, versionFaults } from "./versions.ts";

export interface Red { kind: Kind | "made" | "version"; at: string; line?: number; says: string }

const isMain = (): boolean => Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));

export function roundFaults(placed: Placed): Red[] {
  const { root, house } = placed;
  const rounds = `${house.house}/${ROUNDS}/`;
  return under(root, (file) => /\.(?:[jt]sx?|css|html)$/.test(file) && !file.startsWith(rounds) && !file.startsWith(`${house.house}/maker/`)).flatMap((file): Red[] => {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    if (!text.includes(ROUNDS)) return [];
    return [...text.matchAll(/(?:from|import|import\(|@import|url\(|src=|href=)\s*["'(]*([^"'()\s]+)/g)].map(([, way]) => way)
      .filter((way) => way.includes(`${ROUNDS}/`) && (path.posix.normalize(path.posix.join(path.posix.dirname(file), way)).startsWith(rounds) || way.includes(rounds)))
      .map((way) => ({ kind: "look", at: file, says: `takes a candidate that nobody has approved: ${way}` }));
  });
}

export function treeFaults(placed: Placed, tree: Tree): Red[] {
  const { house } = placed;
  const red: Red[] = [];
  const names = new Map<string, string>();
  for (const part of tree.parts) for (const name of part.exports) {
    if (names.has(name)) red.push({ kind: "copy", at: part.folder, says: `a second ${name}, ${names.get(name)} has one` });
    else names.set(name, part.name);
  }
  for (const part of tree.parts) {
    const others = tree.parts.filter((one) => one !== part);
    const sheet = part.sheets.map(({ text }) => text).join("\n");
    for (const { file, text } of part.sheets) red.push(...sheetFaults(text, part.worn, others).map((fault) => ({ ...fault, at: file })));
    for (const { file, text } of part.codes) red.push(...partFaults(text, sheet, part.states?.text ?? "").map((fault) => ({ ...fault, at: file })));
  }
  for (const { file, text } of tree.pages) red.push(...pageFaults(text, { file, house: house.house, names: new Set(names.keys()), words: Boolean(house.words) }).map((fault) => ({ ...fault, at: file })));
  return red;
}

export function alikeFaults(placed: Placed, tree: Tree): Red[] {
  const themes = themesIn([...tree.tokens, ...tree.loose].map(({ text }) => text), placed.house.themes);
  const [values] = Object.values(themes);
  const sheets = [...tree.parts.flatMap((part) => part.sheets), ...tree.loose];
  return [
    ...[...nearTokens(themes, sheets.map(({ text }) => text)), ...nearWeights(sheets.map(({ file, text }) => ({ name: file, css: text })), values)].map(({ says }) => ({ kind: "alike" as const, at: placed.house.tokens[0] ?? placed.house.house, says })),
    ...alikeIn(looksOf(tree, values)).map(({ sort, one, two, differ }) => ({ kind: "alike" as const, at: two.file, line: two.line, says: `${two.of} is nearly ${one.of} of ${one.part} (${sort}): ${differ.join(", ") || "no difference"}` })),
  ];
}

export function outsideFaults(placed: Placed): Red[] {
  const { root, house } = placed;
  return under(root, (file) => /\.(?:css|scss|less)$/.test(file) && ["page", "outside"].includes(placeOf(house, file))).map((file) => ({ kind: "look", at: file, says: "a style sheet outside the house" }));
}

export function gate(placed: Placed = placedHere(path.dirname(fileURLToPath(import.meta.url)))): { red: Red[]; unseen: string[]; parts: number } {
  const tree = treeOf(placed);
  const versions = versionFaults(placed);
  const makes = Object.entries(made(placed)).filter(([file, text]) => { const to = path.join(placed.root, file); return !fs.existsSync(to) || fs.readFileSync(to, "utf8").replaceAll("\r\n", "\n") !== text; });
  return {
    red: [
      ...makes.map(([file]) => ({ kind: "made" as const, at: file, says: "is not what the maker makes: run npm run house" })),
      ...treeFaults(placed, tree), ...alikeFaults(placed, tree), ...outsideFaults(placed), ...roundFaults(placed),
      ...versions.faults.map((says) => ({ kind: "version" as const, at: placed.house.house, says })),
    ],
    unseen: versions.unseen, parts: tree.parts.length,
  };
}

if (isMain()) {
  const { red, unseen, parts } = gate();
  for (const { at, line, says } of red) console.error(`${at}${line ? `:${line}` : ""}: ${says}`);
  if (unseen.length) console.log(`never seen by a human: ${unseen.join(", ")}`);
  console.log(red.length ? `house gate: ${red.length} red` : `house gate: green, ${parts} parts`);
  process.exitCode = red.length ? 1 : 0;
}
