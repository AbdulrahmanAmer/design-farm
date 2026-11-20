import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** The farm folder: FARM_ROOT when set (tests use a copy), else the folder this code lives in. */
export const farmRoot = (): string =>
  resolve(process.env.FARM_ROOT || join(dirname(fileURLToPath(import.meta.url)), "..", ".."));

/** Forward slashes, relative to the root: the form every operation reports paths in. */
export const rel = (root: string, path: string): string => resolve(path).slice(resolve(root).length + 1).replace(/\\/g, "/");
