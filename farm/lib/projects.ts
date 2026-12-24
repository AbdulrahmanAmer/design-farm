import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { slugOf } from "./house.ts";
import { privateDir, writeJson } from "./witness.ts";
import { FILE, readHouse, type Placed } from "../../houses/react-vite/house/maker/config.ts";

const file = (): string => join(privateDir(), "projects.json");
const known = (): string[] => (existsSync(file()) ? JSON.parse(readFileSync(file(), "utf8")) as string[] : []);

export function remember({ root }: Placed): void {
  const at = resolve(root);
  if (!known().includes(at)) writeJson(file(), [...known(), at]);
}
export const projects = (): Placed[] => known().flatMap((root) => { try { return existsSync(join(root, FILE)) ? [readHouse(join(root, FILE))] : []; } catch { return []; } });
export const projectOf = (id: string): Placed | null => projects().find((placed) => slugOf(placed) === id) ?? null;
