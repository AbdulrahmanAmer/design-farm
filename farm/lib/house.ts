import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { FarmError } from "../ops.ts";
import { houseAbove, readHouse, under, type Look, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { noteRanges } from "../../houses/react-vite/house/maker/rules.ts";
import { blobOf, type Files } from "../../houses/react-vite/house/maker/versions.ts";
import { cssPathOf, examplePathOf, loadRegistry, type Component } from "./registry.ts";
import { kebab } from "./scaffold.ts";
import { fontsOf, mixRoles, resolveMix, rootBlock } from "./tokens.ts";

export const CODE = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const TEMPLATE = join(CODE, "houses", "react-vite");
export const FROM_FARM = ["house/maker", "house/stage", "house/lib"];
export const RECORD = "farm.json";
export const versionOf = (): string => (JSON.parse(readFileSync(join(CODE, "package.json"), "utf8")) as { version: string }).version;
export const projectInput = "The project: its folder, or any file in it; the nearest house.json above it says where the house is";
export const configInput = "A house.json that lies elsewhere, for a project that has none of its own yet (reading only)";

export function houseOf(root: string, project: string, config?: string): Placed {
  const at = resolve(root, project);
  if (!existsSync(at)) throw new FarmError(`${project} does not exist.`, "Give the project's folder, or a file in it.");
  const file = config ? resolve(root, config) : houseAbove(statSync(at).isDirectory() ? at : dirname(at));
  if (!file || !existsSync(file)) throw new FarmError(`${project} has no house: no house.json at or above it.`, "A new project gets one with farm_house_new. For an app that already stands, write house.json beside its package.json (docs/house.md) and point it at the folders it has.");
  try { return readHouse(file, config ? at : undefined); } catch (error) { throw new FarmError((error as Error).message, "docs/house.md has every field."); }
}

export const slugOf = ({ house, root }: Placed): string => `${house.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}-${createHash("sha1").update(root.toLowerCase()).digest("hex").slice(0, 6)}`;

const sum = (text: string): string => createHash("sha1").update(text).digest("hex").slice(0, 12);
export function lookText(root: string, { recipe, dark }: Pick<Look, "recipe" | "dark">): string {
  const mix = resolveMix(root, recipe);
  const fonts = fontsOf(loadRegistry(root), mix.type);
  const body = [
    ...(fonts ? [`@import url("https://fonts.googleapis.com/css2?${fonts}&display=swap");\n`] : []),
    rootBlock(mixRoles(root, mix)),
    ...(dark ? [rootBlock(mixRoles(root, resolveMix(root, dark))).replace(/^:root/, ':root[data-theme="dark"]')] : []),
  ].join("\n");
  return `/* design-farm ${versionOf()}, look ${recipe}${dark ? `, dark ${dark}` : ""}, sum ${sum(body)}: made by the farm, never by hand */\n${body}`;
}

export function withoutNotes(text: string): string {
  let out = text;
  for (const { pos, end } of noteRanges(text).reverse()) {
    const isWrapped = out[pos - 1] === "{" && out[end] === "}";
    let [from, to] = isWrapped ? [pos - 1, end + 1] : [pos, end];
    const lineStart = out.lastIndexOf("\n", from - 1) + 1;
    const lineEnd = out.indexOf("\n", to);
    if (lineEnd >= 0 && !out.slice(lineStart, from).trim() && !out.slice(to, lineEnd).trim()) [from, to] = [lineStart, lineEnd + 1];
    out = out.slice(0, from) + out.slice(to);
  }
  return out.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
const sheetWithoutNotes = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/[ \t]+$/gm, "").replace(/\n{2,}/g, "\n").trim() + "\n";

const partOf = (file: string): string => kebab(basename(file, ".tsx"));
const moved = (text: string): string => text
  .replace(/^import "\.\/\w+\.css";\n/gm, "")
  .replace(/from "\.\.?\/(?:\w+\/)?([A-Z]\w*)"/g, (_, name: string) => `from "../${kebab(name)}/${name}"`);

export interface TakenPart { name: string; component: string; files: [file: string, text: string][]; holds: string[] }

export function componentOf(root: string, name: string): Component {
  const all = loadRegistry(root).components;
  const found = all.find((one) => one.name.toLowerCase() === name.toLowerCase());
  if (!found) throw new FarmError(`No component "${name}" in the farm.`, `Components: ${all.map((one) => one.name).join(", ")}.`);
  return found;
}

export function takenPart(root: string, component: Component): TakenPart {
  const name = partOf(component.file);
  const main = basename(component.file, ".tsx");
  const code = moved(withoutNotes(readFileSync(join(root, component.file), "utf8")));
  const siblings = loadRegistry(root).components.filter(({ file }) => file === component.file);
  const examples = siblings.map(examplePathOf).filter((file) => existsSync(join(root, file)));
  const own = (text: string) => moved(withoutNotes(text)).replaceAll(`"../${name}/${main}"`, `"./${main}"`);
  const imports = new Map<string, Set<string>>();
  const drawn: string[] = [];
  const besides: string[] = [];
  for (const file of examples) {
    const text = own(readFileSync(join(root, file), "utf8"));
    const source = ts.createSourceFile("one.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const from = (node: ts.Node) => text.slice(node.getStart(), node.getEnd());
    for (const statement of source.statements) {
      if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
        const bindings = statement.importClause?.namedBindings;
        const way = statement.moduleSpecifier.text;
        const isType = statement.importClause?.isTypeOnly ?? false;
        if (bindings && ts.isNamedImports(bindings)) for (const one of bindings.elements) imports.set(way, (imports.get(way) ?? new Set()).add(`${isType && !one.isTypeOnly ? "type " : ""}${from(one)}`));
        continue;
      }
      const list = ts.isVariableStatement(statement) ? statement.declarationList.declarations.find(({ name: one }) => one.getText() === "examples") : undefined;
      if (!list?.initializer || !ts.isObjectLiteralExpression(list.initializer)) { besides.push(from(statement)); continue; }
      for (const one of list.initializer.properties) if (ts.isPropertyAssignment(one) && (ts.isStringLiteral(one.name) || ts.isIdentifier(one.name))) {
        const title = one.name.text;
        const draw = from(one.initializer);
        drawn.push(`  { name: ${JSON.stringify(examples.length > 1 ? `${posix.basename(file, ".example.tsx")}: ${title}` : title)},${/<Page\b/.test(draw) ? " wide: true," : ""} draw: ${draw} },`);
      }
    }
  }
  const states = [
    'import type { Drawn } from "../../stage/state";',
    ...[...imports].sort(([one], [two]) => (one < two ? -1 : 1)).map(([way, what]) => `import { ${[...what].sort().join(", ")} } from "${way}";`),
    "", ...besides.flatMap((one) => [one, ""]), "export const states: readonly Drawn[] = [", ...drawn, "];", "",
  ].join("\n");
  const css = cssPathOf(component);
  return {
    name, component: component.name,
    files: [[`${main}.tsx`, code.replaceAll(`"../${name}/${main}"`, `"./${main}"`)], ...(existsSync(join(root, css)) ? [[`${name}.css`, sheetWithoutNotes(readFileSync(join(root, css), "utf8"))] as [string, string]] : []), ["states.tsx", states]],
    holds: [...new Set([...`${code}\n${states}`.matchAll(/from "\.\.\/([a-z-]+)\/[A-Z]\w*"/g)].map(([, one]) => one).filter((one) => one !== name))],
  };
}

export function partsWith(root: string, names: readonly string[]): TakenPart[] {
  const all = loadRegistry(root).components;
  const found = new Map<string, TakenPart>();
  const take = (component: Component) => {
    const part = takenPart(root, component);
    if (found.has(part.name)) return;
    found.set(part.name, part);
    for (const held of part.holds) { const other = all.find(({ file }) => partOf(file) === held); if (other) take(other); }
  };
  names.forEach((name) => take(componentOf(root, name)));
  return [...found.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
}

export function writeAt(root: string, file: string, text: string): string {
  const to = join(root, file);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, text);
  return to.replaceAll("\\", "/");
}

export interface Record { farm: string; look: { recipe: string; dark?: string } | null; files: Files; parts: { [name: string]: string } }
export const recordFile = ({ root, house }: Placed): string => join(root, house.house, RECORD);
export const recordOf = (placed: Placed): Record | null => (existsSync(recordFile(placed)) ? JSON.parse(readFileSync(recordFile(placed), "utf8")) as Record : null);

export function farmFiles({ house }: Pick<Placed, "house">): [from: string, to: string][] {
  return FROM_FARM.flatMap((folder) => under(join(TEMPLATE, folder), () => true).map((file): [string, string] => [`${folder}/${file}`, `${folder.replace(/^house/, house.house)}/${file}`]));
}

export interface Drift { file: string; says: string; by: "farm" | "house" | "both" }
export function driftOf(root: string, placed: Placed): Drift[] {
  const { house } = placed;
  const record = recordOf(placed);
  const out: Drift[] = [];
  if (house.look) {
    const at = join(placed.root, house.look.file);
    const now = existsSync(at) ? readFileSync(at, "utf8").replaceAll("\r\n", "\n") : null;
    const head = /^\/\* design-farm (\S+), look ([\w-]+)(?:, dark ([\w-]+))?, sum (\w+)/.exec(now ?? "");
    const body = now?.slice(now.indexOf("*/\n") + 3) ?? "";
    if (now === null) out.push({ file: house.look.file, says: "is missing", by: "house" });
    else if (!head) out.push({ file: house.look.file, says: "was not made by the farm", by: "house" });
    else {
      const wanted = lookText(root, house.look);
      const bodyNow = wanted.slice(wanted.indexOf("*/\n") + 3);
      if (sum(body) !== head[4]) out.push({ file: house.look.file, says: "was changed by hand", by: "house" });
      else if (head[2] !== house.look.recipe || head[3] !== house.look.dark) out.push({ file: house.look.file, says: `wears ${head[2]}${head[3] ? ` with ${head[3]}` : ""}, house.json asks for ${house.look.recipe}${house.look.dark ? ` with ${house.look.dark}` : ""}`, by: "house" });
      else if (body !== bodyNow) out.push({ file: house.look.file, says: `is the look of farm ${head[1]}; the farm's ${house.look.recipe} has moved on`, by: "farm" });
    }
  }
  if (record) for (const [from, to] of farmFiles(placed)) {
    const at = join(placed.root, to);
    const wanted = blobOf(join(TEMPLATE, from));
    const now = existsSync(at) ? blobOf(at) : null;
    if (now === wanted) continue;
    const isHouse = now !== (record.files[to] ?? null);
    const isFarm = wanted !== record.files[to];
    out.push({ file: to, says: now === null ? "is missing" : isHouse && isFarm ? "was changed in the house and in the farm" : isHouse ? "was changed in the house" : `is the one of farm ${record.farm}; the farm's has moved on`, by: isHouse && isFarm ? "both" : isHouse ? "house" : "farm" });
  }
  return out;
}
