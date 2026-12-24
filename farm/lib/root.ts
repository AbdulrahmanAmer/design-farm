import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** The farm folder: FARM_ROOT when set (tests use a copy), else the folder this code lives in. */
export const farmRoot = (): string =>
  resolve(process.env.FARM_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..", ".."));

export const leaves = (root: string, path: string): boolean => {
  const way = relative(resolve(root), resolve(path));
  return way === ".." || way.startsWith(`..${sep}`) || isAbsolute(way);
};

export const rel = (root: string, path: string): string =>
  (leaves(root, path) ? resolve(path) : relative(resolve(root), resolve(path))).replace(/\\/g, "/");
