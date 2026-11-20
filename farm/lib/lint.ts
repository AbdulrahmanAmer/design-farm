/**
 * The farm's rules on CSS and TSX, and the contrast of a palette. The maths and the raw-colour rule live once, in
 * measure/remix.py (role_lint, contrast_report); this wraps them. The class-name and TSX rules are here.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import { FarmError } from "../ops.ts";
import { pyJson } from "./py.ts";

export type Finding = { file: string; line: number; rule: string; found: string; fix: string };
export type ContrastPair = { text: string; ground: string; ratio: number | null; min: number; must: boolean; ok: boolean | null };

/** Forward slashes, relative to the root when the file is inside it, else as given. */
export function shown(root: string, abs: string): string {
  const r = relative(resolve(root), resolve(abs));
  return (r && !r.startsWith("..") && !isAbsolute(r) ? r : resolve(abs)).replace(/\\/g, "/");
}

/**
 * Files named by a list of files and folders (absolute, or relative to the root), by extension, in a stable order.
 * Folders are walked; node_modules, dist, vendor and dot-folders are skipped. A missing path is a FarmError.
 */
export function collectFiles(root: string, paths: string[], exts: string[], skip: string[] = ["node_modules", "dist", "vendor"]): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.name.startsWith(".") || skip.includes(e.name)) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (exts.includes(extname(e.name).toLowerCase())) out.push(p);
    }
  };
  for (const p of paths) {
    const abs = isAbsolute(p) ? p : resolve(root, p);
    if (!existsSync(abs)) throw new FarmError(`${p} does not exist.`, "Give a file or folder, absolute or relative to the farm root.");
    if (statSync(abs).isDirectory()) walk(abs);
    else out.push(abs); // a file named outright is read whatever its extension
  }
  return [...new Set(out)];
}

/** Raw colours and [data-*] selectors in role-only CSS files (paths relative to the root, or absolute). */
export function lintCss(root: string, files: string[]): Finding[] {
  if (!files.length) return [];
  const { value } = pyJson<{ file: string; line: number; found: string; text: string }[]>(root, "remix.py", ["lint", ...files]);
  return value.map((f) => ({
    file: shown(root, f.file), line: f.line, rule: f.found === "[data-" ? "no-facet-selector" : "roles-only", found: f.text,
    fix: f.found === "[data-" ? "Component CSS never selects on data-* attributes; read a --ds-* role, and add a role to the facets if one is missing." : "Replace the raw colour with a --ds-* role; a colour that has no role yet becomes a new role with a value in the facets.",
  }));
}

/** WCAG ratios of the farm's text and ground pairs, from one or more CSS files that set the roles (the first file to set a role wins). */
export function contrastOf(root: string, files: string[]): ContrastPair[] {
  return pyJson<ContrastPair[]>(root, "remix.py", ["contrast", ...files]).value;
}

const stripCss = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const lineOf = (text: string, offset: number) => text.slice(0, offset).split("\n").length;
const BEM = /^ds-[a-z0-9]+(?:-[a-z0-9]+)*(?:__[a-z0-9]+(?:-[a-z0-9]+)*)?(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?$/;
const STATE = /^is-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const okClass = (c: string) => BEM.test(c) || STATE.test(c);
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/;

const BAD_CLASS_FIX = "Name it ds-<block>, ds-<block>__<element> or ds-<block>--<modifier>; a state is is-<state>.";

/** Class selectors in CSS rule preludes that are not ds- BEM or an is- state. */
export function lintClassSelectors(css: string): Omit<Finding, "file">[] {
  const text = stripCss(css);
  const out: Omit<Finding, "file">[] = [];
  for (const m of text.matchAll(/([^{};]+)\{/g)) {
    const prelude = m[1];
    if (prelude.trim().startsWith("@")) continue;
    for (const c of prelude.matchAll(/\.([A-Za-z_][\w-]*)/g)) {
      if (okClass(c[1])) continue;
      out.push({ line: lineOf(text, (m.index ?? 0) + (c.index ?? 0)), rule: "ds-bem", found: `.${c[1]}`, fix: BAD_CLASS_FIX });
    }
  }
  return out;
}

/** The text of the JSX tag that starts at `from` (just after "<Name"), to its closing ">": braces and quotes are skipped. */
function tagAttrs(text: string, from: number): string {
  let depth = 0;
  let quote = "";
  for (let i = from; i < text.length; i++) {
    const ch = text[i];
    if (quote) { if (ch === quote && text[i - 1] !== "\\") quote = ""; continue; }
    if (ch === '"' || ch === "'" || (ch === "`" && depth > 0)) quote = ch;
    else if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === ">" && depth === 0) return text.slice(from, i);
  }
  return text.slice(from);
}

/** Farm rules on one TSX file: ds-/is- class names, no raw colour in inline styles, labelled icon-only controls. */
export function lintTsx(text: string): Omit<Finding, "file">[] {
  const out: Omit<Finding, "file">[] = [];
  const classes = (raw: string, at: number) => {
    for (const c of raw.split(/\s+/).filter(Boolean)) {
      if (okClass(c)) continue;
      out.push({ line: lineOf(text, at), rule: "ds-classes", found: c, fix: "Use ds-<block> BEM classes (and is-<state>); a look comes from --ds-* roles in the component's CSS, not from utility classes. A modifier a prop completes is written \`ds-block--${variant}\` or \"ds-block--\" + variant." });
    }
  };
  for (const m of text.matchAll(/className\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*(?:"([^"]*)"|'([^']*)'|`([^`$]*)`)\s*\})/g)) classes(m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? "", m.index ?? 0);
  for (const call of text.matchAll(/\bcx\(([^()]*)\)/g)) {
    // a template literal is partly dynamic and a string after === is a value, not a class: neither is checked
    const args = call[1].replace(/`[^`]*`/g, "``").replace(/[!=]==?\s*(?:"[^"]*"|'[^']*')/g, "");
    for (const s of args.matchAll(/"([^"]*)"|'([^']*)'/g)) {
      // "ds-block--" + variant: the string is the start of a class, the prop is its end
      const open = /^\s*\+/.test(args.slice((s.index ?? 0) + s[0].length)) && /(--|__)$/.test(s[1] ?? s[2] ?? "");
      classes((s[1] ?? s[2] ?? "") + (open ? "x" : ""), (call.index ?? 0) + call[0].indexOf(s[0]));
    }
  }
  for (const m of text.matchAll(/style\s*=\s*\{\{([\s\S]*?)\}\}/g)) {
    const c = RAW_COLOUR.exec(m[1]);
    if (c) out.push({ line: lineOf(text, (m.index ?? 0) + m[0].indexOf(c[0])), rule: "inline-raw-colour", found: c[0], fix: "Use a role: style={{ color: \"var(--ds-text-primary)\" }}. A colour with no role yet becomes a new role in the facets." });
  }
  for (const m of text.matchAll(/<IconButton\b/g)) {
    const attrs = tagAttrs(text, (m.index ?? 0) + m[0].length);
    if (!/\blabel\s*=|\baria-label\s*=|\{\s*\.\.\./.test(attrs))
      out.push({ line: lineOf(text, m.index ?? 0), rule: "icon-button-label", found: "<IconButton", fix: "An icon-only control needs a name for screen readers: add label=\"…\" (or aria-label)." });
  }
  return out.sort((a, b) => a.line - b.line);
}

export type LintResult = { files: string[]; findings: Finding[]; total: number };

/**
 * Farm rules over files and folders (.css and .tsx). Files under tokens/ are where raw colours belong, so they
 * are refused with a hint instead of being reported.
 */
export function lintFiles(root: string, paths: string[]): LintResult {
  const files = collectFiles(root, paths, [".css", ".tsx"]);
  const names = files.map((f) => shown(root, f));
  const inTokens = names.filter((n) => n.startsWith("tokens/"));
  if (inTokens.length)
    throw new FarmError(`${inTokens.slice(0, 3).join(", ")}${inTokens.length > 3 ? ", …" : ""} is under tokens/, where raw colours are the point.`, "Lint component and page files (ui/…, kits/…, remix/…). To check a palette use farm_contrast.");
  const other = names.find((n) => ![".css", ".tsx"].includes(extname(n).toLowerCase()));
  if (other) throw new FarmError(`${other} is not a .css or .tsx file.`, "farm_lint reads .css and .tsx. For an HTML page use farm_slop_audit.");
  if (!files.length) throw new FarmError("No .css or .tsx files found there.", "Name a .css or .tsx file, or a folder that holds some, e.g. ui/components.");
  const findings: Finding[] = [];
  const css = files.filter((f) => extname(f).toLowerCase() === ".css");
  findings.push(...lintCss(root, css));
  files.forEach((f, i) => {
    const text = readFileSync(f, "utf8");
    const extra = extname(f).toLowerCase() === ".css" ? lintClassSelectors(text) : lintTsx(text);
    findings.push(...extra.map((x) => ({ file: names[i], ...x })));
  });
  findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
  return { files: names, findings, total: findings.length };
}
