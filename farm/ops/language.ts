/** language_build: a whole design language (a kit) as plain files that need neither the farm nor a build step. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as z from "zod/v4";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { ID } from "../lib/grow.ts";
import { AXES, loadRegistry, saveRegistry, type Component, type Registry } from "../lib/registry.ts";
import { mixRoles, resolveMix, rootBlock } from "../lib/tokens.ts";

const CODE = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cssPath = (c: Component) => c.file.replace(/\.tsx$/, ".css");
const examplePath = (c: Component) => c.file.replace(/\.tsx$/, ".example.tsx");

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

type Group = { file: string; names: string[]; example: string | null };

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
        out.set(g.file, Object.entries(mod.examples).map(([title, Example]) => ({ title, html: server.renderToStaticMarkup(createElement(Example as () => never)) })));
      } catch (e) {
        out.set(g.file, (e as Error).message.split("\n")[0]);
      }
    }
  } finally {
    await vite.close();
  }
  return out;
}

function specimen(title: string, recipe: string, dark: string | undefined, groups: Group[], rendered: Map<string, { title: string; html: string }[] | string>, fonts: string[]): string {
  const blocks = groups.map((g) => {
    const r = rendered.get(g.file);
    const head = `<h2 class="sp-block__name">${esc(basename(g.file, ".tsx"))}</h2><p class="sp-note">${esc(g.names.join(", "))} · ${esc(g.file)}</p>`;
    if (!Array.isArray(r)) return `<section class="sp-block" data-file="${esc(g.file)}">${head}<p class="sp-note">${r ? "Its example failed: " + esc(r) : "No example yet."}</p></section>`;
    return `<section class="sp-block" data-file="${esc(g.file)}">${head}${r.map((e) => `<div class="sp-example"><p class="sp-note">${esc(e.title)}</p><div class="sp-body">${e.html}</div></div>`).join("")}</section>`;
  });
  const none = groups.filter((g) => !g.example).flatMap((g) => g.names);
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
${blocks.join("\n")}
${none.length ? `<section class="sp-block"><h2 class="sp-block__name">No example yet</h2><p class="sp-note">${esc(none.join(", "))}</p></section>` : ""}
</main></body></html>
`;
}

function languageMd(title: string, reg: Registry, recipe: string, dark: string | undefined, roles: Record<string, string>, darkRoles: Record<string, string> | undefined, comps: Component[]): string {
  const mix = reg.recipes[recipe];
  const rows = AXES.map((axis) => {
    const f = reg.facets[axis].find((x) => x.id === mix[axis]);
    return `| ${axis} | ${mix[axis]} | ${f?.ref ?? "—"} | ${f?.remix ?? "—"} | ${f?.status ?? "—"} |`;
  });
  const differing = darkRoles ? Object.entries(darkRoles).filter(([k, v]) => roles[k] !== v) : [];
  return [
    `# ${title}`, "",
    `Recipe \`${recipe}\`${dark ? `, dark partner \`${dark}\`` : ""}. Built by farm_language_build from the farm's tokens and components; \`tokens.css\`, \`components.css\` and \`specimen.html\` sit beside this file and need no build step.`, "",
    "## Facets", "", "| Axis | Facet | From (reference) | Remix run | Status |", "|---|---|---|---|---|", ...rows, "",
    "## Roles", "", "| Role | Value |", "|---|---|", ...Object.entries(roles).map(([k, v]) => `| \`${k}\` | \`${v}\` |`), "",
    ...(dark ? ["## Dark roles", "", `Where \`${dark}\` differs (${differing.length} roles), under \`:root[data-theme="dark"]\` and the system dark setting.`, "", "| Role | Value |", "|---|---|", ...differing.map(([k, v]) => `| \`${k}\` | \`${v}\` |`), ""] : []),
    "## Components", "", ...comps.map((c) => `- ${c.name} (${c.layer})`), "",
    "## Rules", "", "<!-- The agent that uses this language writes its rules here: what to use it for, what never to do. -->", "",
  ].join("\n");
}

export const languageBuild = defineOp({
  name: "language_build",
  title: "Build a design language",
  description:
    "Builds a whole design language (a kit) from a recipe as plain files in kits/<id>/: tokens.css (the recipe's roles as one :root block, plus the dark partner's roles under data-theme dark and the system dark setting), components.css (ui base plus every chosen component's CSS, once each), specimen.html (static, links the two CSS files, shows each component's examples; ?theme=dark switches), LANGUAGE.md (facets with where each came from, roles, components, an empty Rules section for you to write) and registers it in registry.json. Never overwrites an existing id; the same call again is a no-op. Use it last in job 3 or 4, after farm_render shows the look is right.",
  kind: "write",
  jobs: [3, 4],
  input: z.strictObject({
    id: z.string().regex(ID, "lowercase words joined by hyphens").describe("Kit id and folder name, e.g. ledger-night"),
    recipe: z.string().min(1).describe("The recipe whose roles become tokens.css"),
    dark: z.string().min(1).optional().describe("A second recipe whose roles apply in dark mode"),
    title: z.string().min(1).optional().describe("Heading of the specimen and LANGUAGE.md; the id when left out"),
    components: z.array(z.string().min(1)).optional().describe("Component names to include; every registered component with a CSS file when left out"),
  }),
  example: { id: "example-language", recipe: "quiet-ink" },
  async run({ id, recipe, dark, title, components }, { root }) {
    const reg = loadRegistry(root);
    for (const [what, name] of [["recipe", recipe], ["dark recipe", dark]] as const)
      if (name && !reg.recipes[name]) throw new FarmError(`No ${what} "${name}".`, `Known recipes: ${Object.keys(reg.recipes).join(", ")}.`);
    const chosen = components
      ? components.map((n) => {
          const c = reg.components.find((x) => x.name.toLowerCase() === n.toLowerCase());
          if (!c) throw new FarmError(`No component "${n}".`, `Registered components: ${reg.components.map((x) => x.name).slice(0, 60).join(", ")}.`);
          return c;
        })
      : reg.components.filter((c) => existsSync(join(root, cssPath(c))));
    const picked = reg.components.filter((c) => chosen.includes(c));

    const roles = mixRoles(root, resolveMix(root, recipe));
    const darkRoles = dark ? mixRoles(root, resolveMix(root, dark)) : undefined;
    const tokens = rootBlock(roles) + (darkRoles ? "\n" + darkCss(darkRoles) : "");
    const cssFiles = ["ui/styles/base.css", ...new Set(picked.map(cssPath).filter((p) => existsSync(join(root, p))))];
    const componentsCss = cssFiles.map((p) => `/* ${p} */\n${flat(readFileSync(join(root, p), "utf8"))}\n`).join("\n");

    const facets = AXES.map((axis) => reg.facets[axis].find((f) => f.id === reg.recipes[recipe][axis]));
    const refs = [...new Set([...facets.map((f) => f?.ref), reg.recipeRefs[recipe]].filter((r): r is string => Boolean(r)))];
    const entry = { id, dir: `kits/${id}`, recipe, refs, note: `${title ?? id}: recipe ${recipe}${dark ? ` with dark partner ${dark}` : ""}, built by farm_language_build.` };

    const dir = join(root, entry.dir);
    const old = reg.kits.find((k) => k.id === id);
    const read = (name: string) => (existsSync(join(dir, name)) ? readFileSync(join(dir, name), "utf8") : null);
    if (old || existsSync(dir)) {
      const same = old && JSON.stringify(old) === JSON.stringify(entry) && read("tokens.css") === tokens && read("components.css") === componentsCss && existsSync(join(dir, "LANGUAGE.md")) && existsSync(join(dir, "specimen.html"));
      if (same) return { summary: `Language ${id} is already built as asked; nothing changed.`, data: { id, dir: entry.dir }, changed: [] };
      throw new FarmError(`Language "${id}" already exists (${entry.dir}).`, "A kit id is never overwritten: choose a new id, for example with a version suffix.");
    }

    const byFile = new Map<string, Group>();
    for (const c of picked) {
      const g = byFile.get(c.file) ?? { file: c.file, names: [], example: existsSync(join(root, examplePath(c))) ? examplePath(c) : null };
      g.names.push(c.name);
      byFile.set(c.file, g);
    }
    const groups = [...byFile.values()];
    const rendered = await renderExamples(root, groups);
    const fonts = [...new Set([facets[3]?.fonts].filter((f): f is string => Boolean(f)))];
    const heading = title ?? id;

    mkdirSync(dir, { recursive: true });
    const files: [string, string][] = [
      ["tokens.css", tokens],
      ["components.css", componentsCss],
      ["specimen.html", specimen(heading, recipe, dark, groups, rendered, fonts)],
      ["LANGUAGE.md", languageMd(heading, reg, recipe, dark, roles, darkRoles, picked)],
    ];
    for (const [name, text] of files) writeFileSync(join(dir, name), text);
    reg.kits.push(entry);
    saveRegistry(root, reg);

    const noExample = groups.filter((g) => !g.example).flatMap((g) => g.names);
    const failed = groups.filter((g) => typeof rendered.get(g.file) === "string").map((g) => g.file);
    return {
      summary: `Built language ${id} from recipe ${recipe}${dark ? ` and dark ${dark}` : ""}: ${picked.length} components, ${groups.filter((g) => g.example).length} example files rendered, in ${entry.dir}.`,
      data: { id, dir: entry.dir, recipe, dark: dark ?? null, refs, components: picked.map((c) => c.name), no_example: noExample, example_failed: failed },
      changed: [...files.map(([name]) => `${entry.dir}/${name}`), "registry.json"],
      next: ["Open the specimen with farm_render (target: the specimen.html), then write the Rules section of LANGUAGE.md"],
    };
  },
});

export const languageOps: Op[] = [languageBuild];
