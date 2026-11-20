# Outreach Engine Map: design language

One language for the whole map. Built in the design farm (`D:\design-farm`) as the recipe **`schematic`** and the kit
`kits/schematic-reference`, so it can be reused on any dense technical reference. This folder is the copy for the map.

Files here: `tokens.css`, `components.css`, `diagrams.next.mjs` (proposed copy of `lib/diagrams.mjs`),
`layers-stack.svg`, `build-specimen.mjs`, `specimen.html`, `specimen-light.png`, `specimen-dark.png`.

## 1. Where it comes from

Nine references went through the farm (`refs/NNN/notes.md` holds what was measured, taken and left).

| Ref | What it is | What the language took |
|---|---|---|
| 013 node cards (owner) | workflow node UI | a node is a white card on a grey canvas, a coloured cap on top, tile + title + sub-line |
| 014 isometric flow (owner) | dark monochrome diagram | colour only for what matters, a dot starts a line, layers as a stack of slabs |
| 015 Whimsical templates (owner's link) | block, state, data-flow, class diagrams | caption above and key below every diagram, label on its line, rounded elbows, the bus as one solid slab, a tinted node for a failed state, a table as a node with a header band |
| 008 IBM Carbon | status indicators | IBM Plex, column heads on a band, state as shape plus colour, no accent hue |
| 010 C4 model | container diagram | a key under every diagram, a verb on every line, outside drawn differently |
| 012 Stripe API reference | attribute list | the definition row for text too long for a table cell |
| 009 D2 | sequence diagrams | lifelines lighter than messages |
| 006, 007 (own maps) | System Map, Nightshift map | warm-neutral paper, two-line blocks, hint line over a diagram |

Facets chosen from the farm, and why:

- **palette `schematic` / `schematic-night`** (new): neutral paper and no accent hue, so colour can only mean an engine or a state.
- **depth `flat`**: structure from hairlines and from card-on-canvas contrast. No shadows: 600 flows on one page would turn grey with them.
- **shape `crisp`**: 2px chips and marks, 4px controls and state nodes, 6px cards, nodes and frames. Today's map is square; the references the owner picked are cards, and 6px reads as a card without becoming a pill. Cells inside a hairline grid stay square.
- **type `plex`** (new): IBM Plex Sans to read, Sans Condensed for headings and figures, Mono for names the code uses.
- **density `compact`**: the 4px grid with the lower step for padding (12 to 14px in a card). It is a reference people scan.

## 2. Rules, each with its reason

Tokens
1. Colour has two jobs only. **Identity**: `--e1` teal, `--e2` blue, `--e3` amber, `--e4` magenta, `--e0` slate. **State**: `--ok`, `--warn`, `--gap`. Selection and focus are ink. Reason: today E2 blue is also the focus ring and the default number colour, so blue stops meaning E2.
2. State never shares a hue with an engine: `--warn` moved from amber to olive (it was E3's colour), `--ok` moved off teal. E3 is one step darker (`#96590a`) to reach 4.5:1 on the page.
3. Type has eight sizes: 11, 12, 13, 14, 16, 20, 26, 40. No half sizes. Body 14/20, lede 16/24, small 13/18, label 12/16.
4. Small labels are sentence case, Plex Sans 500, 12px, muted. No tracked capitals anywhere (column heads, kickers, layer names).
5. Three line weights: 1px hairline, 1.5px for every outline and wire, 4px for the engine cap (3px for a state edge).
6. Every colour is a token with a light and a dark value. New tokens: `--surface-2`, `--canvas`, `--line-strong`, `--wire`, `--focus`, `--on-mark`, `--fs-1..8`, `--sp-1..7`, `--r-0..3`, `--sw-*`, `--measure`, `--measure-cell`.

Components
7. **Engine = a cap on top** (4px), a square swatch, an engine tile, or the fill of a data mark. Never text colour, never an outline. Reason: one channel for "whose is it".
8. **State = an edge on the left** (3px), a shape (square ok, triangle open, diamond gap) or the fill of a data mark. Reason: top and left never mean the same thing.
9. The engine cap appears only where engines sit side by side (overview strip, gates, gap grid). Inside one engine's pages the page head says it once; cards there are neutral.
10. One number mark for everything numbered: a 20px square, mono 600 11px, filled (steps, fixes, gaps, sequence rows, fix grid).
11. Tiles and stat blocks are cells of one hairline grid with a 6px outer corner. Figures are Condensed 600 26px, tabular.
12. Tables: column heads on a `--surface-2` band, 600 ink; cells 13/18; rows split by `--line-soft`; a cell is at most 56ch wide.
13. Notes are muted 13px with no box. A warning, a "since" note, a verdict and a gap are cards with a state edge.
14. Bars come in three heights: 8 (inline), 12 (comparison rows), 20 (stacked with words). Track is `--surface-2`.
15. Floating layers (find results, hover panel, dialog) are lifted by a 1px ink border, not a shadow.
16. Nothing in the language ranks options: no "recommended" colour, no heavier outline for one choice. Emphasis is only state or selection.

## 3. Diagram rules

1. A diagram sits on the **canvas** (`--canvas`); its nodes are **white cards** with a 1.5px `--line-strong` outline and 6px corners (state nodes 4px).
2. **One wire**: `--wire`, 1.5px, orthogonal, elbows rounded 6px. **One arrowhead**: a filled 8 by 8 triangle. **One origin dot**: r 2.5.
3. **One label style**: 12px Sans for reading, 11px Sans muted for notes, 11px Mono for names the code uses. An edge label sits on its line with a halo of the canvas.
4. **Engine**: a 4px cap that follows the node's top corners (`.dg-eng`). The **kernel** is the bus: the one solid node (`.dg-bus`).
5. **Failure path**: `--gap`, dashed 5 4, arrowhead and label in `--gap` (wrap the block in `<g class="fail">`). It is the only dashed line. A state reached only by failure is tinted (`.sm-failed`).
6. **Outside our system**: a node with a dashed 5 4 outline and no fill. **Used but never declared**: the same in `--gap`.
7. A way back in a state ladder is a solid wire whose target reads `↑ STATE`; a way forward reads `→ STATE`.
8. Lifelines and leaders are dotted 1 4 in `--line-strong`: they guide the eye and are not relations.
9. Every diagram has a one-line caption above (`.dcap`) and a key below (`.dkey`) that lists only the marks it uses.
10. Step strips: a held step is the engine colour at 30%, a break is solid `--gap`. Fix cells are number marks in the engine colour.

## 4. Density and reading

- Prose 68ch, lede 60ch, captions 72ch, list items 80ch, table cells 56ch.
- A cell that would pass three lines becomes a definition row (`.defs`): name in mono, type beside it, text under it.
- A picture replaces text when: three or more actors act in order (sequence); a thing has three or more states (ladder); counts of like things are compared (bars); a whole is split (stacked bar); five or more parallel numbers (tiles).
- Phone: 16px gutter, every wide thing scrolls inside its own box (`.scroll`, `.dia`, `.tabs`, `.navlinks`).

## 5. How to apply

`shell.html`
1. Replace the three token blocks (`:root`, the `@media` block, `:root[data-theme="dark"]`) with `tokens.css`.
2. Replace the base rules after them (from `*{box-sizing:border-box}` to the `.lanes` rules) with nothing: `components.css` carries them.
3. Font link: add weight 600 to IBM Plex Mono (`IBM+Plex+Mono:wght@400;500;600`). Mono 600 is used and is faked today.
4. Wiring SVG: follow the specimen's version. Boxes get `rx="6"` and a cap path instead of `stroke="var(--eN)"`; the kernel becomes `<rect class="dg-bus e0">` with `dg-bus-t` on its texts; elbows become arcs; the marker becomes 8 by 8 `userSpaceOnUse`; remove the inline `style="fill:var(--eN)"` on ids; "SHARED" and "OUTSIDE" become "Shared" and "Outside".

`lib/page.css`
5. Replace the whole file with `components.css` (same class names). It also holds `--navh` through `tokens.css`.

`lib/diagrams.mjs` (the full result is `diagrams.next.mjs`; these are the constants)
6. Add helpers `fail()`, `cap()`, `rpath()`.
7. `seqSvg`: actor text 10.5 to 11 and line pitch 12.5 to 13; `headH = 16 + lines * 13`; head `rx="6"` plus `cap()` when the lane is an engine; number mark `<circle r=9.5>` to `<rect 18x18 rx=2>`; origin dot r 3 to 2.5; `steps[i].fail` wraps the row.
8. `smSvg`: `fs` 11.5 to 12 and line pitch 13.5 to 14; target text 10 to 11; node `rx` 12 to 4 (inner 9 to 1.5); start dot r 4.5 to 4; junction r 2.6 to 2.5; back target `↑`; `t.fail` wraps the lane; `sm-failed` for a state all of whose ways in are failures.
9. `archSvg`: layer names in sentence case; note text 10.5 to 11; edge label 10 to 11 and its y from `y1 - 3.5` to `y1 + 3.5`; boxes `rx="6"`; edge path through `rpath()`; `e.fail` wraps the edge.
10. `wrapDia`: add the caption and the key around each diagram (markup in the specimen).

`build.mjs` (small)
11. Overview note: "A dark square is where it stopped" becomes "A red square". The tick icon may become the square tick of the specimen.
12. Where a failure is known in the data (a transition into a failed or retired state, a step that records a failure), set `fail: true`.

Class changes the main session must make
- No renames. New: `.dg-eng`, `.dg-bus`, `.dg-bus-t`, `.fail`, `.sm-failed`, `.dcap`, `.dkey` (+ `.k-eng .k-bus .k-out .k-end .k-bad .k-wire .k-fail`), `.defs`, `.etile`, `.key`, `.isostack`.
- Changed meaning: `.nb-owner` no longer uses `--e4`; `.need-owner` is muted; `.trow .mini i.break` is `--gap`, not ink; `.sm-wire.back` and `.ar-skip` are solid; `.sm-first` is no longer thicker (the start dot marks it); `.ar-core` and `.ar-data` look like every other node.

Rebuild the specimen after any change: `node docs/engine-map/design-language/build-specimen.mjs`.
