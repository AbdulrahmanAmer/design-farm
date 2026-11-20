# Outreach Engine Map: design language 2, "Lens ledger"

Farm recipe `map-lens` / `map-lens-night` (kit `D:\design-farm\kits\map-lens`). Built from the references first, not from the old map. Light and dark, every colour a token.

## What each reference put on the page

| Reference | What a viewer can point at |
|---|---|
| 013 workflow node cards (owner) | Every block is a white card on a lilac-grey canvas (`--bg #eceaf2`, measured `#eeedf0`). A 4px colour cap follows the card's top corners. A square tile carries the engine code (E1 to E4, K) on engine cards and as engine chips in tables. The band row at the foot of a module-group card. A port (dot in a ring) where a line starts, rounded elbows. Card radius 12 (traced: 10 on a 74px card). |
| 014 isometric workflow (owner) | The wiring picture is isometric: engines are slabs standing on the kernel slab, the slab's edge is the engine colour, hidden edges are dotted, every wire is named at a dot, outside services hang on dotted leaders. In the dark theme diagrams are white hairlines on nodes of 9% white. Hover lights a block. |
| 015 Whimsical templates (owner) | One slate for every diagram line (`--wire #4b5c6b`, measured). State ladder: filled start dot, doubled outline for an end state, red tint for a state only failure reaches. Line labels sit on small chips. A table card is a node with a header band. Key under every diagram. |
| Nightshift app, 016 (owner, added) and 007 | The wave rail (the app's own cap path) with a white tile for the current page, at 1280px and wider. Cards straight on the canvas, a hairline swirl behind them. The night theme is Nightshift's (`#0b0b1c`, `#1b1b36`), the light ink is its navy `#15153b`. Urbanist headings and figures. Status capsule (the stamp), segmented tabs, outlined step discs, code on a night plate in both themes. From 007: two-line nodes, dashed outline for what is not ours. |
| Router glass, 003 Lens and 004 Quiet (owner, added) | Panes: translucent body, lit top line, hairline rim, soft shadow, no `backdrop-filter`. The capsule nav bar and find box. The bead: one solid capsule marks the selected thing. Status banners with a tinted disc (the answer, the checks, what is left). Large tabular readouts (stat tiles). The wall's slow turn of colour and its rings. |
| 006 system map | The six-layer diagram names each layer in the gutter with a plain sub-line. |
| 008 Carbon | Table heads on a filled band, 600 ink. State is a shape as well as a colour (square, triangle, diamond). |
| 009 D2 sequence | Lifelines are dotted and lighter than messages; alternating step bands. |
| 010 C4 | A key under every diagram; outside is drawn differently from inside. |
| 012 Stripe API reference | Definition rows (`.defs`), the ring opener with plus and minus on collapsibles. |

## Where glass is used, and where it is not

- **Glass (panes):** nav capsule, find box, tabs, stamp, engine cards, stat tiles, module-group cards, check banners, the verdict pane, diagram frames, dark-theme diagram nodes. Hover panel and find results are 96 to 97% opaque, because text scrolls under them.
- **Solid (plates):** tables, table cards, opened details, code, the dialog. Long reading must not depend on what is behind it.
- Contrast is computed, not eyeballed: 162 text and mark pairs per run, glass composited over the canvas and both wall colours, light and dark. Lowest 4.73:1. Script: `contrast.mjs` in the farm kit.

## Facets

| Axis | Value | From |
|---|---|---|
| palette | `map-lens`: canvas `#eceaf2`, plates `#ffffff`, ink `#15153b`, muted `#545470`, wire `#4b5c6b`. `map-lens-night`: `#0b0b1c`, `#1b1b36`, ink `#ececf8`, wire `#dcdcec`. No accent hue. | 013, Nightshift, 015, 014 |
| engines | E1 `#0a7d72`, E2 `#3d4fe0`, E3 `#b45309`, E4 `#b02a86`, Kernel `#4b5c6b` (night: `#3fcfbd` `#97a4ff` `#f2a54a` `#f07fc6` `#a9b8c8`) | the map's own hues, 013's saturation |
| state | ok `#2f7016`, open `#7a6400`, gap `#c02a1c`; never an engine hue | |
| depth | glass panes and solid plates; shadows `--shadow-1` to `-3` | router 003, Nightshift |
| shape | 6 chips and tiles, 8 controls and nodes, 12 cards, 20 section panes, pill for controls | 013, Nightshift, router |
| type | Urbanist 600 (display, figures), Geist 400/500/600 (reading), Geist Mono (names the code uses). Sizes 11, 12, 13, 14, 16, 20, 26, 40 | Nightshift, 013 |
| density | compact, 4px grid | |
| diagram | 1.75px lines, open chevron heads, ports, rounded elbows r8, node = shade + rim + cap | 013, 014, 015 |

## Rules

1. Engine colour is a cap, a tile, a slab edge or a dot. Never text, never an outline.
2. State colour is a tinted disc with a glyph or a soft pill with a shape. No left stripes.
3. Selection is the bead (`--bead`); focus is a 2px `--focus` ring. No engine colour is an accent.
4. The failure path is `--gap`, dashed 5 4. Nothing else on a line is dashed. Outside is a dashed outline.
5. No option is ranked: no "recommended" styling exists in the sheet.
6. Sentence case everywhere, no tracked capitals, no gradient text, no glow, no motion beyond the find box widening.
7. Every colour is a token with light and dark values in the three-selector form. `color-mix` only mixes tokens.

## How to apply

1. `shell.html`: swap the font link for the one in the head of `tokens.css`; replace the three token blocks with `tokens.css`.
2. Replace `lib/page.css` with `components.css` (it also carries the shell base rules).
3. Replace `lib/diagrams.mjs` with `diagrams.next.mjs` (import path `./text.mjs`, same exports, same `KEY` and `wrapDia(svg, hinted, kind)`).
4. Replace the flat wiring `<svg>` in `shell.html` with the contents of `wiring.svg` inside `<div class="dia">` (drop its `<style>` block when inlined), and its `.scroll` wrapper with `.dia`.
5. Rebuild, then run `gate-all.mjs`.

Class names are unchanged. What the applier must know:

- New classes, all emitted by `diagrams.next.mjs` or the wiring picture: `.dg-sh`, `.dg-port`, `.ar-sub`, `.ar-elb`, `.isowire`, `.iso-eng`, `.iso-bus`, `.iso-ext`, `.iso-top`, `.iso-l`, `.iso-r`, `.iso-hid`, `.iso-lead`, `.iso-dot`, `.iso-t`, `.iso-s`, `.iso-m`. Reserved, styled, not emitted yet: `.dg-tile`, `.dg-tile-t`.
- Arrowheads are `<path>` (open chevron), no longer `<polygon>`; a sequence number is a `<circle class="sq-num">`, no longer a `<rect>`. A check that counts those elements must follow.
- The engine tile on `.strip` cards is drawn by CSS from the engine class (`--code`); the sixth card is matched by `href="#ecosystem"`. Nav dots are matched by `href="#e1"` to `#e4` and `#kernel`.
- `body` has no margin; `body::before` and `::after` are the wall. The rail starts at `min-width:1280px and min-height:700px`; below that the nav is a capsule bar. `--navh` is 64px (bar) and 12px (rail).
- `lib/text.mjs` estimates widths for IBM Plex. Geist is close but not measured (see the report).

## Files

`tokens.css`, `components.css`, `diagrams.next.mjs`, `wiring.svg`, `specimen.html` (built by `build-specimen.mjs` from `dist/index.html` and `data/`, read only), `specimen-light.png`, `specimen-dark.png`, `specimen-390-light.png`, `blend-b-rejected.png`, `side-by-side-baseline-vs-result.png`.
