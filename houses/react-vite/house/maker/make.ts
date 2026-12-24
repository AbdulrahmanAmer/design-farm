import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { under, type Placed } from "./config.ts";
import { placedHere, treeOf } from "./tree.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const isMain = (): boolean => Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
const pathFrom = (from: string, to: string): string => { const way = path.posix.relative(from, to); return way.startsWith(".") ? way : `./${way}`; };
const varOf = (name: string): string => name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());

export function wordsOf({ root, house }: Placed): Record<string, Record<string, string>> {
  const said: Record<string, Record<string, string>> = Object.fromEntries(house.langs.map((lang) => [lang, {}]));
  if (!house.words) return said;
  for (const file of under(path.join(root, house.words), (one) => one.endsWith(".json"))) {
    const lines = JSON.parse(fs.readFileSync(path.join(root, house.words, file), "utf8")) as Record<string, Record<string, string | Record<string, string>>>;
    for (const [key, line] of Object.entries(lines)) for (const lang of house.langs) {
      const name = `${file.replace(/\.json$/, "").replaceAll("/", ".")}.${key}`;
      const word = line[lang] ?? "";
      const forms = typeof word === "string" ? [[name, word]] : Object.entries(word).map(([form, text]) => [`${name}.${form}`, text]);
      if (!forms.length || forms.some(([, text]) => typeof text !== "string" || !text.trim())) throw new Error(`${name} has no word in ${lang}`);
      for (const [key, text] of forms) said[lang][key] = text;
    }
  }
  return said;
}

export function made(placed: Placed): Record<string, string> {
  const { house } = placed;
  const { parts, tokens } = treeOf(placed);
  const at = `${house.house}/made`;
  const words = wordsOf(placed);
  const names = Object.keys(words[house.langs[0]]);
  const base = `${house.house}/lib/base.css`;
  const shown = parts.filter(({ states }) => states);
  return {
    [`${at}/house.css`]: [...tokens.map(({ file }) => file), base, ...parts.flatMap(({ sheets }) => sheets.map(({ file }) => file))].map((file) => `@import "${pathFrom(at, file)}";\n`).join(""),
    [`${at}/index.ts`]: `import "./house.css";\n\nexport * from "${pathFrom(at, `${house.house}/lib/words`)}";\n${parts.flatMap(({ codes }) => codes.map(({ file }) => `export * from "${pathFrom(at, file.replace(/\.tsx$/, ""))}";\n`)).join("")}`,
    [`${at}/words.ts`]: `export const WORDS = ${JSON.stringify(words, null, 2)} as const;\nexport type Lang = keyof typeof WORDS;\nexport type Word = ${names.length ? names.map((name) => JSON.stringify(name)).join(" | ") : "never"};\n`,
    [`${at}/warehouse.ts`]: `${shown.map(({ name, states }) => `import { states as ${varOf(name)} } from "${pathFrom(at, states!.file.replace(/\.tsx$/, ""))}";\n`).join("")}\nexport const WAREHOUSE = [\n${shown.map(({ name, folder, inside, on }) => `  { name: ${JSON.stringify(name)}, folder: ${JSON.stringify(folder)}, states: ${varOf(name)}, inside: ${JSON.stringify(inside)}, on: ${JSON.stringify(on)} },`).join("\n")}\n] as const;\n`,
  };
}

export function make(placed: Placed = placedHere(HERE)): string[] {
  return Object.entries(made(placed)).flatMap(([file, text]) => {
    const to = path.join(placed.root, file);
    if (fs.existsSync(to) && fs.readFileSync(to, "utf8").replaceAll("\r\n", "\n") === text) return [];
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, text);
    return [file];
  });
}

if (isMain()) {
  const written = make();
  console.log(written.length ? `written: ${written.join(", ")}` : "nothing to write");
}
