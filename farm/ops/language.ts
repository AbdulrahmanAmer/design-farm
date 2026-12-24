import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { ID } from "../lib/grow.ts";
import { AXES, BUILT, loadRegistry, saveRegistry, type Component, type Kit, type Registry, cssPathOf, examplePathOf } from "../lib/registry.ts";
import { mixRoles, resolveMix, rootBlock } from "../lib/tokens.ts";

const CODE = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** CSS as one kit file would carry it: the relative @imports go (the kit has no tokens/ folder beside it). */
const flat = (css: string) => css.replace(/@import\s+"\.[^"]*";\s*/g, "").trim();

/** The roles of `partner` under both dark selectors, so the kit follows a toggle and the system setting. */
function darkCss(roles: Record<string, string>): string {
  const body = rootBlock(roles);
  return (
    body.replace(/^:root/, ':root[data-theme="dark"]') +
    `\n@media (prefers-color-scheme: dark) {\n${body.replace(/^:root/, '  :root:not([data-theme="light"])').split("\n").map((l, i) => (i === 0 || !l ? l : "  " + l)).join("\n").trimEnd()}\n}\n`
  );
}

/** One component in the specimen: its name, its source file, and its example file when it has one. */
type Group = { name: string; file: string; example: string | null };

/** Render each example file once with Vite's SSR loader and react-dom/server into static markup. */
async function renderExamples(root: string, groups: Group[]): Promise<Map<string, { title: string; html: string }[] | string>> {
  const out = new Map<string, { title: string; html: string }[] | string>();
  const todo = groups.filter((g) => g.example);
  if (!todo.length) return out;
  const { createServer } = await import("vite");
  const { createElement } = await import("react");
  const server = await import("react-dom/server");
  const vite = await createServer({
    configFile: join(CODE, "studio", "vite.config.ts"),
    clearScreen: false, logLevel: "error", appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, disabled: true }, // SSR needs no pre-bundling; with it on, closing prints "The build was canceled"
    resolve: { dedupe: ["react", "react-dom", "lucide-react"] },
  });
  try {
    for (const g of todo) {
      try {
        const mod = (await vite.ssrLoadModule(join(root, g.example!))) as { examples?: Record<string, () => unknown> };
        if (!mod.examples || typeof mod.examples !== "object") throw new Error(`${g.example} exports no "examples" object`);
        out.set(g.name, Object.entries(mod.examples).map(([title, Example]) => ({ title, html: server.renderToStaticMarkup(createElement(Example as () => never)) })));
      } catch (e) {
        out.set(g.name, (e as Error).message.split("\n")[0]);
      }
    }
  } finally {
    await vite.close();
  }
  return out;
}

function specimen(title: string, recipe: string, dark: string | undefined, groups: Group[], rendered: Map<string, { title: string; html: string }[] | string>, fonts: string[]): string {
  const blocks = groups.map((g) => {
    if (!g.example) return "";
    const r = rendered.get(g.name);
    const head = `<h2 class="sp-block__name">${esc(g.name)}</h2><p class="sp-note">${esc(g.file)}</p>`;
    if (!Array.isArray(r)) return `<section class="sp-block" data-file="${esc(g.file)}">${head}<p class="sp-note">Its example failed: ${esc(String(r))}</p></section>`;
    return `<section class="sp-block" data-file="${esc(g.file)}">${head}${r.map((e) => `<div class="sp-example"><p class="sp-note">${esc(e.title)}</p><div class="sp-body">${e.html}</div></div>`).join("")}</section>`;
  });
  const none = groups.filter((g) => !g.example).map((g) => g.name);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}: specimen</title>
<script>(function(){var t=new URLSearchParams(location.search).get('theme');if(t)document.documentElement.setAttribute('data-theme',t)})();</script>
${fonts.map((q) => `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${esc(q)}&display=swap">`).join("\n")}
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">
<style>
.sp-page { max-width: 72rem; margin: 0 auto; padding: var(--ds-space-6); }
.sp-head { display: flex; flex-wrap: wrap; gap: var(--ds-space-3); align-items: baseline; justify-content: space-between; margin-bottom: var(--ds-space-6); }
.sp-head a { color: var(--ds-text-secondary); margin-left: var(--ds-space-3); }
.sp-block + .sp-block { margin-top: var(--ds-space-10); }
.sp-block__name { font-size: var(--ds-text-xl); font-weight: var(--ds-weight-semibold); margin-bottom: var(--ds-space-1); }
.sp-note { color: var(--ds-text-secondary); font-size: var(--ds-text-sm); margin: 0 0 var(--ds-space-2); }
.sp-example { margin-top: var(--ds-space-4); }
.sp-body { display: flex; flex-wrap: wrap; gap: var(--ds-space-4); align-items: flex-start; }
</style></head>
<body><main class="sp-page">
<header class="sp-head"><h1>${esc(title)}</h1><nav aria-label="Theme"><span class="sp-note">Recipe ${esc(recipe)}${dark ? `, dark: ${esc(dark)}` : ""}</span>${dark ? `<a href="?theme=light">Light</a><a href="?theme=dark">Dark</a>` : ""}</nav></header>
${blocks.filter(Boolean).join("\n")}
${none.length ? `<section class="sp-block"><h2 class="sp-block__name">No example yet</h2><p class="sp-note">${esc(none.join(", "))}</p></section>` : ""}
</main></body></html>
`;
}

function languageMd(title: string, reg: Registry, recipe: string, dark: string | undefined, roles: Record<string, string>, darkRoles: Record<string, string> | undefined, comps: Component[], rules: string): string {
  const mix = reg.recipes[recipe];
  const rows = AXES.map((axis) => {
    const f = reg.facets[axis].find((x) => x.id === mix[axis]);
    return `| ${axis} | ${mix[axis]} | ${f?.ref ?? "—"} | ${f?.remix ?? "—"} | ${f?.status ?? "—"} |`;
  });
  const differing = darkRoles ? Object.entries(darkRoles).filter(([k, v]) => roles[k] !== v) : [];
  return [
    `# ${title}`, "",
    `Recipe \`${recipe}\`${dark ? `, dark partner \`${dark}\`` : ""}. Built by farm_language_build from the farm's tokens and components; \`tokens.css\`, \`components.css\` and \`specimen.html\` sit beside this file, for looking at it: an app takes the look into its house, never these files. These four files are build output; the rules below are kept in \`RULES.md\`.`, "",
    "## Facets", "", "| Axis | Facet | From (reference) | Remix run | Status |", "|---|---|---|---|---|", ...rows, "",
    "## Roles", "", "| Role | Value |", "|---|---|", ...Object.entries(roles).map(([k, v]) => `| \`${k}\` | \`${v}\` |`), "",
    ...(dark ? ["## Dark roles", "", `Where \`${dark}\` differs (${differing.length} roles), under \`:root[data-theme="dark"]\` and the system dark setting.`, "", "| Role | Value |", "|---|---|", ...differing.map(([k, v]) => `| \`${k}\` | \`${v}\` |`), ""] : []),
    "## Components", "", ...comps.map((c) => `- ${c.name} (${c.layer})`), "",
    "## Rules", "", rules.trim(), "",
  ].join("\n");
}

const RULES = "RULES.md";
const IGNORE = `# Build output of farm_language_build (from registry.json, tokens/ and ui/). farm_sync writes it again.\n${BUILT.join("\n")}\n`;
const rulesStarter = (title: string) => `# Rules of ${title}\n\n<!-- What this language is for and what never to do with it. Written by hand; farm_language_build copies it into LANGUAGE.md. -->\n`;

type Spec = { id: string; recipe: string; dark?: string; title?: string; components?: string[] };
const specOf = (k: Kit): Spec => ({ id: k.id, recipe: k.recipe, dark: k.dark, title: k.title, components: k.components });
const sameSpec = (a: Spec, b: Spec) => JSON.stringify([a.recipe, a.dark ?? null, a.title ?? null, a.components ?? null]) === JSON.stringify([b.recipe, b.dark ?? null, b.title ?? null, b.components ?? null]);

/** Everything about a language that needs no rendering: what goes in, the registry entry, and three of its four files. */
function plan(root: string, reg: Registry, spec: Spec) {
  const { id, recipe, dark, components } = spec;
  for (const [what, name] of [["recipe", recipe], ["dark recipe", dark]] as const)
    if (name && !reg.recipes[name]) throw new FarmError(`No ${what} "${name}".`, `Known recipes: ${Object.keys(reg.recipes).join(", ")}.`);
  const chosen = components
    ? components.map((n) => {
        const c = reg.components.find((x) => x.name.toLowerCase() === n.toLowerCase());
        if (!c) throw new FarmError(`No component "${n}".`, `Registered components: ${reg.components.map((x) => x.name).slice(0, 60).join(", ")}.`);
        return c;
      })
    : reg.components.filter((c) => existsSync(join(root, cssPathOf(c))));
  const picked = reg.components.filter((c) => chosen.includes(c));
  const roles = mixRoles(root, resolveMix(root, recipe));
  const darkRoles = dark ? mixRoles(root, resolveMix(root, dark)) : undefined;
  const cssFiles = ["ui/styles/base.css", ...new Set(picked.map(cssPathOf).filter((f) => existsSync(join(root, f))))];
  const facets = AXES.map((axis) => reg.facets[axis].find((f) => f.id === reg.recipes[recipe][axis]));
  const refs = [...new Set([...facets.map((f) => f?.ref), reg.recipeRefs[recipe]].filter((r): r is string => Boolean(r)))];
  const title = spec.title ?? id;
  const dir = `kits/${id}`;
  const entry: Kit = {
    id, dir, recipe, refs, note: `${title}: recipe ${recipe}${dark ? ` with dark partner ${dark}` : ""}, built by farm_language_build.`,
    generated: true, ...(dark ? { dark } : {}), ...(spec.title ? { title: spec.title } : {}), ...(components ? { components } : {}),
  };
  const read = (name: string) => (existsSync(join(root, dir, name)) ? readFileSync(join(root, dir, name), "utf8") : null);
  const rules = (read(RULES) ?? rulesStarter(title)).replace(/^# .*\n+/, "");
  const files: [string, string][] = [
    ["tokens.css", rootBlock(roles) + (darkRoles ? "\n" + darkCss(darkRoles) : "")],
    ["components.css", cssFiles.map((f) => `/* ${f} */\n${flat(readFileSync(join(root, f), "utf8"))}\n`).join("\n")],
    ["LANGUAGE.md", languageMd(title, reg, recipe, dark, roles, darkRoles, picked, rules)],
  ];
  /** A built file that is missing or no longer what the farm would write (the specimen: missing only). */
  const stale = [...files.filter(([name, text]) => read(name) !== text).map(([name]) => name), ...(read("specimen.html") === null ? ["specimen.html"] : [])];
  return { entry, dir, title, picked, facets, files, stale, read };
}

/** Write a language's files: the three planned ones and the specimen (the one step that renders). */
async function write(root: string, spec: Spec, p: ReturnType<typeof plan>) {
  const groups: Group[] = p.picked.map((c) => ({ name: c.name, file: c.file, example: existsSync(join(root, examplePathOf(c))) ? examplePathOf(c) : null }));
  const rendered = await renderExamples(root, groups);
  const fonts = [...new Set([p.facets[3]?.fonts].filter((f): f is string => Boolean(f)))];
  const files: [string, string][] = [...p.files, ["specimen.html", specimen(p.title, spec.recipe, spec.dark, groups, rendered, fonts)]];
  const kept: [string, string][] = [[".gitignore", IGNORE], ...(p.read(RULES) === null ? [[RULES, rulesStarter(p.title)] as [string, string]] : [])];
  const changed = [...files, ...kept].filter(([name, text]) => p.read(name) !== text);
  mkdirSync(join(root, p.dir), { recursive: true });
  for (const [name, text] of changed) writeFileSync(join(root, p.dir, name), text);
  return {
    changed: changed.map(([name]) => `${p.dir}/${name}`),
    examples: groups.filter((g) => g.example).length,
    no_example: groups.filter((g) => !g.example).map((g) => g.name),
    example_failed: groups.filter((g) => typeof rendered.get(g.name) === "string").map((g) => g.name),
  };
}

/** Build every language whose files are missing or stale; with check, only say which. What farm_sync and farm serve call. */
export async function buildLanguages(root: string, opts: { check?: boolean } = {}): Promise<{ id: string; files: string[] }[]> {
  const reg = loadRegistry(root);
  const out: { id: string; files: string[] }[] = [];
  for (const kit of reg.kits.filter((k) => k.generated)) {
    const p = plan(root, reg, specOf(kit));
    if (!p.stale.length) continue;
    out.push({ id: kit.id, files: opts.check ? p.stale.map((f) => `${p.dir}/${f}`) : (await write(root, specOf(kit), p)).changed });
  }
  return out;
}

export const languageBuild = defineOp({
  name: "language_build",
  title: "Build a design language",
  description:
    "Builds a whole design language (a kit) from a recipe in kits/<id>/, to look at and to keep its rules; an app never copies it, it takes the look into its house (farm_house_new, or farm_round_try with recipe). Files: tokens.css (the recipe's roles as one :root block, plus the dark partner's roles under data-theme dark and the system dark setting), components.css (ui base plus every chosen component's CSS, once each), specimen.html (static, links the two CSS files, shows each component's examples; ?theme=dark switches) and LANGUAGE.md (facets with where each came from, roles, components, rules). Those four are build output: not committed, written again by farm_sync, so they never drift from the farm. What is kept is the registry entry and kits/<id>/RULES.md, which you write: what the language is for and what never to do with it. The same call again builds only what is missing or stale (after you wrote RULES.md, or a facet changed). Never overwrites another language: an id with another recipe, or a kit made by hand, is refused; refresh true changes the dark partner, title or components of a language built from the same recipe. Use it last in job 3 or 4, after farm_render shows the look is right.",
  kind: "write",
  overwrites: true,
  jobs: [3, 4],
  input: z.strictObject({
    id: z.string().regex(ID, "lowercase words joined by hyphens").describe("Kit id and folder name, e.g. ledger-night"),
    recipe: z.string().min(1).describe("The recipe whose roles become tokens.css"),
    dark: z.string().min(1).optional().describe("A second recipe whose roles apply in dark mode"),
    title: z.string().min(1).optional().describe("Heading of the specimen and LANGUAGE.md; the id when left out"),
    components: z.array(z.string().min(1)).optional().describe("Component names to include; every registered component with a CSS file when left out"),
    refresh: z.boolean().optional().describe("For a language already built from this recipe: build it again, keeping its dark partner, title and components unless you give new ones"),
  }),
  example: { id: "example-language", recipe: "quiet-ink" },
  async run({ id, recipe, dark, title, components, refresh }, { root }) {
    const reg = loadRegistry(root);
    const old = reg.kits.find((k) => k.id === id);
    if (old && !old.generated) throw new FarmError(`Language "${id}" was made by hand, not by farm_language_build (${old.dir}).`, "Its files are kept as they are. Build under a new id instead.");
    if (old && old.recipe !== recipe) throw new FarmError(`Language "${id}" already exists (${old.dir}), from recipe ${old.recipe}.`, "A kit id is never given to another recipe: choose a new id, for example with a version suffix.");
    if (!old && existsSync(join(root, "kits", id))) throw new FarmError(`kits/${id} already exists and the registry does not know it.`, "Choose a new id, or remove the folder if it is a leftover.");
    const asked: Spec = { id, recipe, dark, title, components };
    const spec: Spec = old && refresh ? { id, recipe, dark: dark ?? old.dark, title: title ?? old.title, components: components ?? old.components } : asked;
    if (old && !refresh && !sameSpec(specOf(old), asked)) throw new FarmError(`Language "${id}" already exists with another dark partner, title or list of components.`, "Pass refresh true to change them (what you leave out stays as it was), or choose a new id.");
    const p = plan(root, reg, spec);
    const entryChanged = JSON.stringify(old) !== JSON.stringify(p.entry);
    if (old && !entryChanged && !p.stale.length) return { summary: `Language ${id} is already built as asked; nothing changed.`, data: { id, dir: p.dir }, changed: [] };

    const done = await write(root, spec, p);
    if (old) Object.assign(old, p.entry);
    else reg.kits.push(p.entry);
    if (entryChanged) saveRegistry(root, reg);
    return {
      summary: `${old ? "Rebuilt" : "Built"} language ${id} from recipe ${recipe}${spec.dark ? ` and dark ${spec.dark}` : ""}: ${p.picked.length} components, ${done.examples} example files rendered, in ${p.dir}. Its rules are ${p.dir}/${RULES}; the other four files are build output and are not committed.`,
      data: { id, dir: p.dir, recipe, dark: spec.dark ?? null, refs: p.entry.refs, components: p.picked.map((c) => c.name), no_example: done.no_example, example_failed: done.example_failed, rules: `${p.dir}/${RULES}`, built: BUILT.map((f) => `${p.dir}/${f}`) },
      changed: [...done.changed, ...(entryChanged ? ["registry.json"] : [])],
      next: [`Open the specimen with farm_render (target: ${p.dir}/specimen.html)`, `Write ${p.dir}/${RULES}, then call farm_language_build again: LANGUAGE.md takes the rules in`, `Into the house now: farm_round_try with the project, piece style-look and recipe ${recipe}; farm_house_new for a new project`],
    };
  },
});

export const languageOps: Op[] = [languageBuild];
