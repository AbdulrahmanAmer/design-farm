/**
 * The text of a new component: TSX, role-only CSS and the example file the Studio reads.
 * Written to read like ui/components/primitives/Card and Badge: roles only, ds- BEM, spacing through calc().
 */

export type Layer = "primitive" | "layout" | "navigation" | "widget" | "illustration";

/** Where each layer lives under ui/components/. */
export const LAYER_FOLDER: Record<Layer, string> = {
  primitive: "primitives", layout: "navigation", navigation: "navigation", widget: "widgets", illustration: "illustrations",
};

export const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** The words of a PascalCase name, lowercase: StatCard gives stat, card. */
export const words = (name: string): string[] => kebab(name).split("-");

export type Scaffold = { tsx: string; css: string; example: string };

export function scaffold(name: string, purpose: string): Scaffold {
  const cls = `ds-${kebab(name)}`;
  const tsx = `import type { HTMLAttributes } from "react";
import { cx } from "../../lib/cx";
import "./${name}.css";

export type ${name}Props = HTMLAttributes<HTMLDivElement> & {
  className?: string;
};

/** ${purpose.replace(/\*\//g, "* /")} */
export function ${name}({ className, children, ...rest }: ${name}Props) {
  return (
    <div className={cx("${cls}", className)} {...rest}>
      {children}
    </div>
  );
}
`;
  const css = `/* Farm rules for component CSS (AGENTS.md):
   - read only --ds-* roles: no raw colour (hex, rgb, hsl, oklch) and no facet name;
   - never select on [data-*]; a missing role is added to the facets, not written here as a literal;
   - class names are ds- plus BEM (${cls}__part, ${cls}--variant); state classes are is-active, is-disabled;
   - spacing goes through calc(var(--ds-space-N)) so the density facet scales it. */
.${cls} {
  box-sizing: border-box;
  min-width: 0;
  padding: calc(var(--ds-space-3)) calc(var(--ds-space-4));
  border-radius: var(--ds-radius-md);
  background: var(--ds-bg-surface);
  color: var(--ds-text-primary);
  box-shadow: var(--ds-shadow-1);
}
.${cls}.is-active {
  box-shadow: var(--ds-shadow-selected);
}
`;
  const example = `import { ${name} } from "./${name}";

export const examples: Record<string, () => JSX.Element> = {
  "Default": () => <${name}>${name}</${name}>,
};
`;
  return { tsx, css, example };
}
