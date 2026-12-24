/**
 * Which file holds each operation, so the command line loads the one file it needs and not the whole table
 * (the table costs about 50 ms to load; one file about 10). A test holds this list against the table.
 * "index" means the operation needs the table itself (the guide lists every tool).
 */
import type { Op } from "../ops.ts";

export const WHERE: Record<string, string> = {
  status: "read", guide: "index", list: "read", get: "read",
  search: "find", component_code: "find", tokens: "tokens",
  slop_audit: "check", lint: "check", contrast: "check", measure_image: "check", compare: "check", curve: "check", compare_sheet: "check", geometry: "geometry", details: "details",
  render: "render",
  component_new: "component", component_variant: "component", component_done: "component",
  ref_add: "write", facet_add: "write", recipe_add: "write", sync: "write",
  remix_start: "remix", remix_check: "remix", remix_bank: "remix",
  registry_merge: "merge", language_build: "language",
  house: "house", house_new: "house", house_part: "house", house_sync: "house", house_report: "house",
  round_pick: "round", round_try: "round", round_check: "round", round_decide: "round", round_same: "round", round_history: "round",
};

export const opName = (name: string): string => name.replace(/^farm_/, "").replace(/-/g, "_");
const isOp = (v: unknown): v is Op => typeof v === "object" && v !== null && typeof (v as Op).run === "function" && typeof (v as Op).name === "string";

/** One operation by name, loading only its file. */
export async function loadOp(name: string): Promise<Op | undefined> {
  const key = opName(name);
  const file = WHERE[key];
  if (!file) return undefined;
  if (file !== "index") {
    const mod = (await import(`./${file}.ts`)) as Record<string, unknown>;
    const found = Object.values(mod).flat().find((v) => isOp(v) && v.name === key);
    if (found) return found as Op;
  }
  return (await import("./index.ts")).findOp(key);
}
