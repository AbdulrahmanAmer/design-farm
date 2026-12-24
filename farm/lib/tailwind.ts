import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join } from "node:path";
import type { Plugin } from "vite";
import { under } from "../../houses/react-vite/house/maker/config.ts";

export function packageAt(root: string, name: string): string | null {
  for (let at = root; ; at = dirname(at)) {
    const found = join(at, "node_modules", name);
    if (existsSync(found)) return realpathSync(found);
    if (dirname(at) === at) return null;
  }
}

interface Written { content: string; extension: string }
interface Compiler { features: number; sources: object[]; build(names: string[]): string }
interface Tools { compile(text: string, how: object): Promise<Compiler>; Scanner: new (how: { sources: object[] }) => { scan(): string[]; scanFiles(files: Written[]): string[] } }

function toolsOf(root: string): Tools | null {
  for (const name of ["vite", "postcss", "cli", "node"]) {
    const at = packageAt(root, `@tailwindcss/${name}`);
    if (!at) continue;
    const need = createRequire(join(at, "package.json"));
    const { compile } = need("@tailwindcss/node") as Tools;
    const { Scanner } = need("@tailwindcss/oxide") as Tools;
    return { compile, Scanner };
  }
  return null;
}

export function tailwindOf(root: string, dir: string, onCompiled: () => void): Plugin[] {
  const tools = toolsOf(root);
  if (!tools) return [];
  const written = under(dir, (file) => /\.(?:[cm]?[jt]sx?|html|mdx?)$/.test(file)).map((file): Written => ({ content: readFileSync(join(dir, file), "utf8"), extension: extname(file).slice(1) }));
  return [{
    name: "farm-tailwind",
    enforce: "pre",
    async transform(text, id) {
      const [file] = id.split("?");
      if (!file.endsWith(".css") || /[?&](?:raw|url)\b/.test(id)) return null;
      const compiler = await tools.compile(text, { base: dirname(file), shouldRewriteUrls: true, onDependency: () => undefined });
      if (!compiler.features) return null;
      const scanner = new tools.Scanner({ sources: compiler.sources });
      onCompiled();
      return { code: compiler.build([...scanner.scan(), ...scanner.scanFiles(written)]), map: null };
    },
  }];
}
