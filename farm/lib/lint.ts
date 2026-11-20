/**
 * The farm's rules on CSS, and the contrast of a palette. The maths and the raw-colour rule live once, in
 * measure/remix.py (role_lint, contrast_report); this wraps them. Rules on TSX are added here.
 */
import { pyJson } from "./py.ts";

export type Finding = { file: string; line: number; rule: string; found: string; fix: string };
export type ContrastPair = { text: string; ground: string; ratio: number | null; min: number; must: boolean; ok: boolean | null };

/** Raw colours and [data-*] selectors in role-only CSS files (paths relative to the root, or absolute). */
export function lintCss(root: string, files: string[]): Finding[] {
  if (!files.length) return [];
  const { value } = pyJson<{ file: string; line: number; found: string; text: string }[]>(root, "remix.py", ["lint", ...files]);
  return value.map((f) => ({
    file: f.file.replace(/\\/g, "/"), line: f.line, rule: f.found === "[data-" ? "no-facet-selector" : "roles-only", found: f.text,
    fix: f.found === "[data-" ? "Component CSS never selects on data-* attributes; read a --ds-* role, and add a role to the facets if one is missing." : "Replace the raw colour with a --ds-* role; a colour that has no role yet becomes a new role with a value in the facets.",
  }));
}

/** WCAG ratios of the farm's text and ground pairs, from one or more CSS files that set the roles. */
export function contrastOf(root: string, files: string[]): ContrastPair[] {
  return pyJson<ContrastPair[]>(root, "remix.py", ["contrast", ...files]).value;
}
