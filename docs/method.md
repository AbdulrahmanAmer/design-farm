# Method

How design-farm turns a picture into reusable code, and the environment lessons behind the tools.

## The model

```
reference image ──► measure (measure/palette.py) ──► facets ──► recipe
                                                 │
                                                 └──► components (role-only) ──► page ──► verify ──► registry
```

- **Roles, not values.** Components ask for `--ds-bg-surface`, `--ds-shadow-control`, `--ds-bg-selected`, and so
  on. They never know which palette or depth model is active.
- **Facets are independent axes.** A palette supplies colours plus the light physics (`--ds-light`,
  `--ds-shade`). A depth facet turns that physics into shadows. Shape supplies radii, type supplies fonts, and
  density multiplies spacing.
- **A recipe is one choice per axis**, applied as `data-palette`, `data-depth`, `data-shape`, `data-type` and
  `data-density` attributes on `<html>` (see `applyRecipe`). Because facets only override roles, any combination
  is valid. That is where looks no reference had come from.
- **Depth may override surfaces.** Neumorphism requires surface = background, so `depth/neumorphic.css` sets
  `--ds-bg-surface: var(--ds-bg-app)`. This is why `tokens/index.css` imports depth after palette.
- **Glass is paint.** A palette names the body colour of a pane (`--ds-glass`) and may carry a wall
  (`--ds-wall`: gradient layers the body paints over the canvas, tuned so text holds 4.5:1 on it). A glass
  depth turns the pane colour into a translucent surface, clears the app frame and draws the lit edge with
  box-shadows. Nothing uses `backdrop-filter`: a lens or a blur stays in the app that needs it.

## Fidelity loop (from screenshot-to-code)

1. Extract the design system first: measure it, then write the facets.
2. Build the page to full fidelity, with every element and real content.
3. Screenshot it, list concrete differences from the reference, fix them, and repeat.
4. Keep it production-grade: accessible, responsive, and working in every recipe.

## What each axis sets

| Axis | Roles it sets |
|---|---|
| palette | every colour role (including danger and warn), selection and highlight, `--ds-ink`, the light physics `--ds-light` / `--ds-shade`, the pane body `--ds-glass`, and optionally a wall `--ds-wall` (gradient layers the body paints over the canvas) |
| depth | `--ds-shadow-0…3`, `-frame`, `-accent`, `-inset(-sm)`, `-control`, `-tile`, `-selected`, `--ds-filter-1/2` (drop-shadow for SVG shapes), `--ds-track-size`, `--ds-rail-*`; a depth may also re-map surfaces (`glass`, `glass-still`: translucent panes, no app frame) |
| shape | `--ds-radius-xs…2xl` |
| type | `--ds-font-sans`, `--ds-font-display`, `--ds-font-mono`; the registry's `fonts` field names the web fonts to load |
| density | `--ds-density`, which scales every `--ds-space-*` and control height (×0.8, ×1, ×1.2) |

Base scales (all recipes): type 11 / 12 / 13 / 14 / 16 / 20 / 26 / 40; weights 300 (large figures) / 400 / 500 /
600 / 700; spacing on a 4px grid × density; controls 28 / 36 / 40 × density. What exists on each axis:
`farm list --kind facet --axis <axis>`; what one facet sets: `farm get --kind facet --id palette/ink`.

## Tools

Every tool is an operation of one table (see [architecture.md](architecture.md)): `node bin/farm.mjs help` lists
them, `node bin/farm.mjs <operation> --help` gives the inputs, and the same names with the prefix `farm_` are the
MCP tools. The pixel work behind `farm_measure_image`, `farm_compare` and `farm_remix_check` is `measure/palette.py`
(quantized surfaces, exact accent fills, ink, a CSS stub) and `measure/remix.py` (fingerprint, structure and palette
distance, the remix gate; see [remix.md](remix.md)). `guides/snippets/` holds two browser-console helpers:
`frame-viewport.js` (a 1440px page scaled into a narrow pane) and `measure.js` (boxes, pitch and gaps of a selector).

## Environment gotchas (learned the hard way)

- **Windows Store build of the desktop app virtualizes `%AppData%`.** A dev server launched *by the app* reads a
  stale copy under `AppData\Local\Packages\…\LocalCache`. Run `npm run dev` from your own shell, or keep the repo
  outside AppData (it lives on `D:\`).
- **Preview panes crop emulated viewports instead of scaling them.** Use `frame-viewport.js` to judge desktop
  layouts.
- **Windows console encoding is cp1252.** Python tools call `sys.stdout.reconfigure(encoding="utf-8")`, and the farm starts Python with `-X utf8`.
- **Git Bash heredocs** break on some quote mixes inside long payloads. Write files with an editor or tool, not
  giant heredocs.
- **Lucide `fill`** fills every closed path. Only silhouette icons survive `filled`.

## Licences

- design-farm itself: MIT (see `LICENSE`).
- `vendor/screenshot-to-code`: MIT © Abi Raja.
- `guides/unslop.md` and `guides/unslop/`: adapted from unslop, CC BY 4.0, Damir Sokolovsky. Keep the credit in any adaptation.
- `refs/`: the reference images are third-party work. They are gitignored and never leave your machine; only the
  measured `notes.md` is committed.
