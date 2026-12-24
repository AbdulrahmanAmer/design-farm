import { existsSync } from "node:fs";
import { join } from "node:path";
import { FarmError } from "../ops.ts";
import { buildApart, clear, copyOf, mustDraw, serveFolder } from "./bench.ts";
import { lookText, slugOf } from "./house.ts";
import type { Placed } from "../../houses/react-vite/house/maker/config.ts";
import { treeOf } from "../../houses/react-vite/house/maker/tree.ts";

export const PART = /^part:([A-Za-z0-9-]+)$/;

export function partNamed(placed: Placed, name: string): string {
  const { parts } = treeOf(placed);
  const found = parts.find((part) => part.name === name || part.exports.includes(name));
  if (!found) throw new FarmError(`${placed.house.name} has no part "${name}".`, `Parts: ${parts.map((part) => part.name).join(", ")}.`);
  if (!found.states) throw new FarmError(`${found.name} has no drawn state, so there is nothing to show.`, `Write ${found.folder}/states.tsx (docs/house.md).`);
  return found.name;
}

export async function onStage<T>(root: string, placed: Placed, wear: { recipe?: string; dark?: string }, work: (address: (look: { parts?: readonly string[]; theme: string; lang: string; at?: number }) => string) => Promise<T>): Promise<T> {
  const bench = join(root, "shots", "stages", slugOf(placed));
  const dir = join(bench, "work");
  const { look } = placed.house;
  if (wear.recipe && !look) throw new FarmError(`${placed.house.name} has its own look, so it cannot put on a recipe of the farm.`, "Leave recipe out: its own themes are shown.");
  try {
    copyOf(placed, dir, "", wear.recipe && look ? new Map([[look.file, Buffer.from(lookText(root, { recipe: wear.recipe, dark: wear.dark }))]]) : null);
    mustDraw(placed, await buildApart(placed, dir, [], bench, false));
  } finally { if (existsSync(dir)) clear(dir); }
  const { origin, close } = await serveFolder(join(bench, "stage"));
  try {
    return await work(({ parts, theme, lang, at }) => `${origin}/?${new URLSearchParams({ ...(parts ? { part: parts.join(",") } : {}), theme, lang, ...(at === undefined ? {} : { at: String(at) }) })}&bare`);
  } finally { await close(); }
}
