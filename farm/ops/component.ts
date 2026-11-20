/** component_new: a role-only component scaffold, registered as a draft. "Variant before new" is enforced here. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "zod/v4";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { needRef } from "../lib/grow.ts";
import { loadRegistry, saveRegistry, type Component } from "../lib/registry.ts";
import { kebab, LAYER_FOLDER, scaffold, words, type Layer } from "../lib/scaffold.ts";

export const componentNew = defineOp({
  name: "component_new",
  title: "Scaffold a new component",
  description:
    "Scaffolds a working, role-only component: ui/components/<folder>/<Name>.tsx, .css (reads only --ds-* roles) and .example.tsx, adds its export to ui/index.ts and registers it as a draft. Variant before new: refuses, with the candidates, when a registered component has the same name or shares a word with it (StatCard and StatTile share Stat); add a variant prop to the existing one, or pass force true when it is truly different. from records the ids the idea came from (references, components, principles); variant_of names a registered component this one deliberately sits beside. Next: farm_lint on the CSS, then farm_render.",
  kind: "write",
  jobs: [2, 5],
  input: z.strictObject({
    name: z.string().regex(/^[A-Z][A-Za-z0-9]*$/).describe("PascalCase component name"),
    layer: z.enum(["primitive", "layout", "navigation", "widget", "illustration"]),
    purpose: z.string().min(1).describe("One sentence: what it is for"),
    ref: z.string().optional().describe("Reference id it was taken from"),
    from: z.array(z.string()).optional().describe("Ids the idea came from: references, components, principles"),
    variant_of: z.string().optional().describe("A registered component this one deliberately sits beside"),
    force: z.boolean().optional().describe("Skip the shared-word refusal"),
  }),
  example: { name: "LedgerSlip", layer: "widget", purpose: "A slip of paper that marks the current entry in a ruled list.", from: ["001-planify-dashboard"] },
  run({ name, layer, purpose, ref, from, variant_of, force }, { root }) {
    const reg = loadRegistry(root);
    needRef(reg, ref);
    if (variant_of && !reg.components.some((c) => c.name === variant_of)) {
      throw new FarmError(`variant_of "${variant_of}" is not a registered component.`, `Registered: ${reg.components.map((c) => c.name).slice(0, 60).join(", ")}.`);
    }
    const folder = LAYER_FOLDER[layer as Layer];
    const base = `ui/components/${folder}/${name}`;
    const text = scaffold(name, purpose);
    const files: [string, string][] = [[`${base}.tsx`, text.tsx], [`${base}.css`, text.css], [`${base}.example.tsx`, text.example]];
    const same = reg.components.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (same) {
      if (same.name === name && same.file === files[0][0] && files.every(([p, t]) => existsSync(join(root, p)) && readFileSync(join(root, p), "utf8") === t)) {
        return { summary: `Component ${name} is already scaffolded as asked; nothing changed.`, data: { name, files: files.map(([p]) => p) }, changed: [] };
      }
      throw new FarmError(`A component named ${same.name} is registered (${same.file}).`, `Variant before new: add a variant prop to ${same.name}, or choose a different name. force does not allow a duplicate name.`);
    }
    const mine = words(name);
    const near = reg.components
      .filter((c) => c.name !== variant_of)
      .map((c) => ({ name: c.name, shared: words(c.name).filter((w) => mine.includes(w)) }))
      .filter((c) => c.shared.length);
    if (near.length && !force) {
      throw new FarmError(
        `${name} shares a word with registered components: ${near.map((c) => `${c.name} (${c.shared.join(", ")})`).join(", ")}.`,
        `Variant before new: add a variant prop to one of them (farm_component_code shows its source). If ${name} is truly a different thing, call again with force true, or with variant_of naming the one it sits beside.`,
      );
    }
    for (const [p] of files) if (existsSync(join(root, p))) throw new FarmError(`${p} already exists but is not registered.`, "Choose another name, or register the file by hand after checking it.");
    mkdirSync(join(root, "ui", "components", folder), { recursive: true });
    for (const [p, t] of files) writeFileSync(join(root, p), t);
    const index = join(root, "ui", "index.ts");
    const line = `export * from "./components/${folder}/${name}";`;
    const lines = readFileSync(index, "utf8").replace(/\n+$/, "").split("\n");
    const last = lines.map((l, i) => (l.includes(`./components/${folder}/`) ? i : -1)).filter((i) => i >= 0).at(-1);
    lines.splice(last === undefined ? lines.length : last + 1, 0, line);
    writeFileSync(index, lines.join("\n") + "\n");
    const entry: Component = { name, file: files[0][0], layer };
    if (ref) entry.ref = ref;
    const origin = [...(from ?? []), ...(variant_of ? [variant_of] : [])];
    if (origin.length) entry.from = origin;
    entry.status = "draft";
    reg.components.push(entry);
    return {
      summary: `Scaffolded ${name} (${layer}) in ${base}.tsx with its CSS and example; registered as a draft, root class ds-${kebab(name)}.`,
      data: { name, layer, files: files.map(([p]) => p), class: `ds-${kebab(name)}`, export: line },
      changed: [...files.map(([p]) => p), "ui/index.ts", saveRegistry(root, reg)],
      next: [`farm_lint: check ${base}.css and the TSX against the farm rules`, "farm_render: look at it under several palette and depth mixes"],
    };
  },
});

export const componentOps: Op[] = [componentNew];
