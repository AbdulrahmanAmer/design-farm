import * as z from "../lib/schema.ts";
import { FarmError } from "../ops.ts";
import { houseOf } from "../lib/house.ts";
import { onStage, PART, partNamed } from "../lib/stage.ts";
import { targetUrl } from "./render.ts";

export const ofHouse = {
  project: z.string().min(1).optional().describe("A project with a house: target is then part:<name>, one of its real parts"),
  config: z.string().min(1).optional().describe("With project: a house.json that lies elsewhere, reading only"),
  theme: z.string().min(1).optional().describe("With project: the theme; the first of the house when left out"),
  lang: z.string().min(1).optional().describe("With project: the language; the first of the house when left out"),
};

export async function atTarget<T>(root: string, { target, project, config, theme, lang }: { target: string; project?: string; config?: string; theme?: string; lang?: string }, read: (url: string) => Promise<T>): Promise<T> {
  if (!project) {
    if (PART.test(target)) throw new FarmError(`${target} is a part of a house.`, "Say which: project is the project's folder.");
    return read(targetUrl(root, target).url);
  }
  const placed = houseOf(root, project, config);
  const asked = PART.exec(target)?.[1];
  if (!asked) throw new FarmError(`With project, target is part:<name>, not ${target}.`, "A page of the running app is measured without project, by its local address.");
  const parts = [partNamed(placed, asked)];
  return onStage(root, placed, {}, (address) => read(address({ parts, theme: theme ?? placed.house.themes[0], lang: lang ?? placed.house.langs[0] })));
}
