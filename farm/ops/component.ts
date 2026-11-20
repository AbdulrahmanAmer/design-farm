/** component_new: a role-only component scaffold, registered as a draft. "Variant before new" is enforced here. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { needRef } from "../lib/grow.ts";
import { lintFiles } from "../lib/lint.ts";
import { AXES, cssPathOf, examplePathOf, loadRegistry, saveRegistry, type Component, type Registry } from "../lib/registry.ts";
import { kebab, LAYER_FOLDER, scaffold, words, type Layer } from "../lib/scaffold.ts";

/** The ids of `from` that the farm does not hold: a reference, component, language, recipe, facet (axis/id) or principle (<run>/<keep-id>). */
function unknownOrigins(root: string, reg: Registry, ids: string[]): string[] {
  const known = new Set<string>([
    ...reg.refs.map((r) => r.id), ...reg.components.map((x) => x.name), ...reg.kits.map((k) => k.id), ...Object.keys(reg.recipes),
    ...AXES.flatMap((axis) => reg.facets[axis].map((f) => `${axis}/${f.id}`)),
  ]);
  return ids.filter((id) => {
    if (known.has(id)) return false;
    const [run, keep, more] = id.split("/");
    const contract = join(root, "remix", run, "contract.json");
    if (!keep || more || !existsSync(contract)) return true;
    try { return !(JSON.parse(readFileSync(contract, "utf8")).keep ?? []).some((k: { id: string }) => k.id === keep); } catch { return true; }
  });
}

export const componentNew = defineOp({
  name: "component_new",
  title: "Scaffold a new component",
  description:
    "Scaffolds a working, role-only component: ui/components/<folder>/<Name>.tsx, .css (reads only --ds-* roles) and .example.tsx, adds its export to ui/index.ts and registers it as a draft. Variant before new: refuses, with the candidates, when a registered component has the same name or shares a word with it (StatCard and StatTile share Stat); add a variant prop to the existing one (and record it with farm_component_variant), or say it is deliberately another thing: variant_of names the registered component it sits beside, force true when it sits beside none. from records the ids the idea came from (a reference, component, language, recipe, facet as axis/id, or principle as <run>/<keep-id>; an id the farm does not hold is refused); the purpose is kept as the entry's note; variant_of names a registered component this one deliberately sits beside. Next: farm_lint on the CSS, farm_render, and farm_component_done when it is finished.",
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
    const strangers = unknownOrigins(root, reg, from ?? []);
    if (strangers.length) throw new FarmError(`from names ${strangers.length} id(s) the farm does not hold: ${strangers.join(", ")}.`, "Give ids as farm_search lists them: a reference (001-planify-dashboard), a component (TaskList), a language or recipe (ledger), a facet (palette/ink) or a principle (001-farm-home/depth-is-now).");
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
    if (near.length && !force && !variant_of) {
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
    const entry: Component = { name, file: files[0][0], layer, note: purpose };
    if (ref) entry.ref = ref;
    const origin = [...(from ?? []), ...(variant_of ? [variant_of] : [])];
    if (origin.length) entry.from = origin;
    entry.status = "draft";
    reg.components.push(entry);
    return {
      summary: `Scaffolded ${name} (${layer}) in ${base}.tsx with its CSS and example; registered as a draft, root class ds-${kebab(name)}.`,
      data: { name, layer, files: files.map(([p]) => p), class: `ds-${kebab(name)}`, export: line },
      changed: [...files.map(([p]) => p), "ui/index.ts", saveRegistry(root, reg)],
      next: [`farm_lint: check ${base}.css and the TSX against the farm rules`, "farm_render: look at it under several palette and depth mixes", "farm_component_done: take it off draft once it is written, linted and looked at"],
    };
  },
});

export const componentDone = defineOp({
  name: "component_done",
  title: "Take a component off draft",
  description:
    "Says a component is finished: checks that its TSX, CSS and example exist, that the example is no longer the scaffold's, and that farm_lint finds nothing in the three files; then removes the draft mark in the registry. A failed check is a refusal that lists what is left. It cannot see the component: look at farm_render under several looks first. The same call again changes nothing.",
  kind: "write",
  jobs: [2, 5],
  input: z.strictObject({ name: z.string().min(1).describe("The registered component name, e.g. \"Rundown\"") }),
  example: { name: "Button" },
  run({ name }, { root }) {
    const reg = loadRegistry(root);
    const entry = reg.components.find((x) => x.name === name);
    if (!entry) throw new FarmError(`No component "${name}".`, `Drafts: ${reg.components.filter((x) => x.status === "draft").map((x) => x.name).join(", ") || "none"}. farm_list with kind component shows all.`);
    if (entry.status !== "draft") return { summary: `${name} is not a draft; nothing changed.`, data: { name, status: entry.status ?? "done" }, changed: [] };
    const files = [entry.file, cssPathOf(entry), examplePathOf(entry)];
    const left: string[] = files.filter((p) => !existsSync(join(root, p))).map((p) => `${p} is missing`);
    if (!left.length) {
      if (readFileSync(join(root, files[2]), "utf8") === scaffold(name, entry.note ?? "").example) left.push(`${files[2]} is still the scaffold: show every variant and state with real content`);
      const lint = lintFiles(root, files);
      for (const f of lint.findings.slice(0, 8)) left.push(`${f.file}:${f.line} ${f.rule} (${f.found})`);
      if (lint.total > 8) left.push(`and ${lint.total - 8} more lint finding(s)`);
    }
    if (left.length) throw new FarmError(`${name} is not finished: ${left.join("; ")}.`, "Fix these (farm_lint gives each finding with its fix), look at farm_render again, then call farm_component_done again.");
    delete entry.status;
    return { summary: `${name} is off draft: its three files exist, the example is its own, and lint is clean.`, data: { name, status: "done", files }, changed: [saveRegistry(root, reg)], next: ["farm_status: the registry and the files must agree", "farm_language_build: a language built now includes it"] };
  },
});

export const componentVariant = defineOp({
  name: "component_variant",
  title: "Record a variant of a component",
  description:
    "Variant before new, recorded. After you have added a variant to an existing component (a value of its variant prop, and the CSS for it), this checks that the component's TSX names the value in quotes and that its CSS has a modifier class ending in --<variant>, then adds the value to the component's variants in the registry. It does not write the code: you do, and farm_lint and farm_render check it. The same call again changes nothing.",
  kind: "write",
  jobs: [2, 3, 5],
  input: z.strictObject({
    name: z.string().min(1).describe("The registered component, e.g. \"Button\""),
    variant: z.string().regex(/^[a-z][a-z0-9-]*$/).describe("The variant's value, lowercase with hyphens, e.g. \"link\""),
  }),
  example: { name: "Button", variant: "primary" },
  run({ name, variant }, { root }) {
    const reg = loadRegistry(root);
    const entry = reg.components.find((x) => x.name === name);
    if (!entry) throw new FarmError(`No component "${name}".`, "farm_list with kind component shows the names; farm_search finds one by what it does.");
    if (entry.variants?.includes(variant)) return { summary: `${name} already lists the variant ${variant}; nothing changed.`, data: { name, variants: entry.variants }, changed: [] };
    const read = (p: string) => (existsSync(join(root, p)) ? readFileSync(join(root, p), "utf8") : "");
    const left: string[] = [];
    if (!new RegExp(`["'\`]${variant}["'\`]`).test(read(entry.file))) left.push(`${entry.file} does not name "${variant}" (add it to the variant type)`);
    if (!new RegExp(`--${variant}(?![a-z0-9-])`).test(read(cssPathOf(entry)))) left.push(`${cssPathOf(entry)} has no class ending in --${variant}`);
    if (left.length) throw new FarmError(`${name} has no variant ${variant} yet: ${left.join("; ")}.`, "Write the variant first (farm_component_code shows the source), then call again.");
    entry.variants = [...(entry.variants ?? []), variant];
    return { summary: `Recorded the variant ${variant} of ${name} (${entry.variants.length} variants).`, data: { name, variants: entry.variants }, changed: [saveRegistry(root, reg)], next: [`Show it in ${examplePathOf(entry)}, then farm_render`] };
  },
});

export const componentOps: Op[] = [componentNew, componentVariant, componentDone];
