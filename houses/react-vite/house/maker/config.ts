import fs from "node:fs";
import path from "node:path";

export interface Look { recipe: string; dark?: string; file: string }
export interface House {
  shape: 1; name: string; house: string; parts: string[]; tokens: string[]; words?: string; pages: string[]; take: Record<string, string>;
  stage?: string; gate?: string; themes: string[]; langs: string[]; look?: Look; classes?: string; views: Record<string, string>; sheets: string[]; free: string[]; guard?: "warn" | "block";
}
export interface Placed { root: string; file: string; house: House }

export const FILE = "house.json";
export const slashed = (file: string): string => file.replaceAll("\\", "/");

const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const isPath = (value: unknown): value is string => isText(value) && !path.isAbsolute(value) && !/^[a-z]:/i.test(value) && !value.includes("\\") && !value.split("/").includes("..");
const isPaths = (value: unknown): value is string[] => Array.isArray(value) && value.every(isPath);

const NEEDED: Readonly<Record<string, (value: unknown) => boolean>> = {
  shape: (value) => value === 1,
  name: isText,
  house: isPath,
  parts: (value) => isPaths(value) && value.length > 0,
  tokens: isPaths,
  pages: (value) => isPaths(value) && value.length > 0,
  take: (value) => typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every(isPath),
};
const OPEN: Readonly<Record<string, (value: unknown) => boolean>> = {
  words: isPath, stage: isPath, classes: isPath, gate: isText, guard: (value) => value === "warn" || value === "block", sheets: isPaths, free: isPaths,
  themes: (value) => Array.isArray(value) && value.length > 0 && value.every(isText),
  langs: (value) => Array.isArray(value) && value.length > 0 && value.every(isText),
  views: (value) => typeof value === "object" && value !== null && !Array.isArray(value) && Object.values(value).every((one) => isText(one) && one.startsWith("/")),
  look: (value) => {
    const look = value as Partial<Look> | null;
    return typeof look === "object" && look !== null && isText(look.recipe) && isPath(look.file) && (look.dark === undefined || isText(look.dark));
  },
};

export function shapeFaults(raw: unknown): string[] {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return ["is not one object"];
  const given = raw as Record<string, unknown>;
  return [
    ...Object.entries(NEEDED).flatMap(([key, fits]) => (!(key in given) ? [`${key} is missing`] : fits(given[key]) ? [] : [`${key} is not what docs/house.md asks for`])),
    ...Object.entries(OPEN).flatMap(([key, fits]) => (key in given && !fits(given[key]) ? [`${key} is not what docs/house.md asks for`] : [])),
    ...Object.keys(given).filter((key) => !(key in NEEDED) && !(key in OPEN)).map((key) => `${key} is not a field`),
  ];
}

export function readHouse(file: string, root = path.dirname(file)): Placed {
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch (error) { throw new Error(`${slashed(file)} cannot be read: ${(error as Error).message}`); }
  const faults = shapeFaults(raw);
  if (faults.length) throw new Error(`${slashed(file)}: ${faults.join("; ")}`);
  return { root: path.resolve(root), file, house: { sheets: [], free: [], views: {}, themes: ["light"], langs: ["en"], ...(raw as Omit<House, "sheets" | "free" | "views" | "themes" | "langs">) } };
}

export function houseAbove(from: string): string | null {
  for (let at = path.resolve(from); ; at = path.dirname(at)) {
    const file = path.join(at, FILE);
    if (fs.existsSync(file)) return file;
    if (path.dirname(at) === at) return null;
  }
}

const isUnder = (file: string, folder: string): boolean => file === folder || file.startsWith(`${folder}/`);
const LEFT_OUT = /(?:^|\/)(?:node_modules|dist|build|coverage|made|\.git)(?:\/|$)/;

export type Place = "free" | "part" | "inside" | "page" | "outside";
export function placeOf({ house, tokens, parts, sheets, stage, words, pages, free, classes }: House, file: string): Place {
  if (LEFT_OUT.test(file) || [...free, ...(classes ? [classes] : [])].some((one) => isUnder(file, one))) return "free";
  if (parts.some((one) => isUnder(file, one))) return "part";
  if ([house, ...tokens, ...sheets, stage, words].some((one) => one !== undefined && isUnder(file, one))) return "inside";
  return pages.some((one) => isUnder(file, one)) ? "page" : "outside";
}

export function under(dir: string, fits: (file: string) => boolean): string[] {
  if (!fs.existsSync(dir)) return [];
  if (fs.statSync(dir).isFile()) return fits(slashed(dir)) ? [""] : [];
  const out: string[] = [];
  const walk = (at: string) => {
    for (const one of fs.readdirSync(path.join(dir, at), { withFileTypes: true })) {
      const file = at ? `${at}/${one.name}` : one.name;
      if (LEFT_OUT.test(file)) continue;
      if (one.isDirectory()) walk(file);
      else if (fits(file)) out.push(file);
    }
  };
  walk("");
  return out.sort();
}
