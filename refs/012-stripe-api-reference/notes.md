# 012 · Stripe API reference: the Charge object

Earlier, partial use (kept as written): one idea was taken for the kit `kits/schematic-reference`. The full harvest is the section below.

Harvested 2026-11-20 for the kit `kits/schematic-reference` (recipe `schematic`). Measured with `tools/palette.py`; the page images stay local (gitignored).

Public page, https://docs.stripe.com/api/charges/object (Stripe).

- Taken: the definition row (`.defs`): a name in mono with its type beside it, the long text under it, a hairline between rows, a measure near 62 characters. It replaces a table whenever a cell would pass three lines.
- Left: the sticky code pane, the indigo link colour.

## Harvest of 2026-11-20 (job 3, through the MCP; record in docs/proof/e2e/job3.md)

The whole look, split into facets, with the page rebuilt from library components (`studio/rebuilds/Reference.tsx`,
on the stage as `page:reference`). The rebuilt page takes the structure, proportions and design language; its content
is the farm's own (the reference page of `farm_render`), with no name, mark or text of the reference's owner.

### Measured

`farm_measure_image` on crops gave the flat fills exactly; thin text comes back as a blend, so the inks were read
per pixel (Pillow).

| what | value | role |
|---|---|---|
| paper | `#ffffff` | `--ds-bg-app`, `--ds-bg-surface` |
| every rule and edge | `#d4dee9` | `--ds-border-default` |
| ink (title, names, body) | `#1a2c44` | `--ds-text-primary`, `--ds-ink` |
| second ink (side list, tools, types) | `#50617a` | `--ds-text-secondary` |
| accent (links, the current page) | `#533afd` | `--ds-bg-accent`, `--ds-text-accent` |
| current page fill | `#edebff` | `--ds-bg-accent-soft` |
| code and field ground | `#f4f7fa` | `--ds-bg-sunken` |
| code pane head | `#ecf1f6` | `--ds-bg-hover`; in CodePane: sunken mixed 25% toward the rule colour, which gives the same value |
| code string, number, null | `#217005`, `#b13600`, `#045ad0` | `--ds-text-success`, `--ds-text-warn`, `--ds-status-new` |
| corners | 4 px, 8 px, pill | `shape/steady` xs, md and lg; the pill is the base role |
| geometry at 1360 | side 250, bar 56, two 478 px columns 42 apart, 56 px gutters, rows 85 px, lines 22 px | the page's CSS |

### Reused

depth `flat` (no shadow in the frame; one rule draws every edge), type `system` (the reference's face is a commercial
one, not a Google font; the capture is in the platform face), density `comfortable` (the 4 px grid at x1).
Components as they are: TopBar, SearchInput, Button, IconButton.

### Added

- `palette/slate-indigo` (43 roles), `shape/steady`, recipe `manual`, language `kits/manual`.
- Components: `SectionNav` (navigation), `DefinitionList` and `CodePane` (widgets).
- A variant: `Button` `link` (an action set as a link: accent label, no ground).

### Compared with the reference (round 3, at 1360 x 2000)

{"verdict":"COPY","structure":0.129,"edges_sim":0.849,"ink_sim":0.871,"accent":0,"hue_gap":null,"surface":0.004,"pixel_diff":0.021}. The sheet is `refs/012-stripe-api-reference/rebuild-compare-round-3.png` (local, never committed).
All rounds: `docs/proof/e2e/job3/rounds.json`.

### Deviations (deliberate)

- `--ds-bg-canvas` is the sunken tone `#f4f7fa`, not white: the reference has no canvas behind its page, and the
  farm's framed pages need one that differs from the frame. The rebuilt page paints itself with `--ds-bg-app`.
- The reference has a second blue (`#045ad0`: the word null in code, a small flag link). The farm has no role for a
  second link colour, so both read `--ds-text-accent`; the value is kept in `--ds-status-new`.
- `--ds-text-muted` is `#64748b`, darker than the reference's lightest labels, so it holds 4.5:1 on white.
- Links in running text keep a quiet underline; the reference marks them by colour alone.
- The code pane's head is sentence case; the reference sets it in capitals.
- Danger, the soft grounds, the dashed border, hover and highlight are designed to sit with the measured values, not measured.

### Not done

No dark partner. The search field is the library's (36 px high, the reference's is 30). The registry's variant list
for Button does not name `link`: no tool writes a variant.
