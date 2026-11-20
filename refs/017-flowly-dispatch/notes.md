# 017 · Flowly dispatch dashboard (own work: the screen job 1 fixed)

Harvested 2026-11-20. Origin: Own work: docs/proof/e2e/job1/after.html, rendered by farm_render at 1280 px

The run that harvested it, call by call: `docs/proof/e2e/job3-own-work.md` (job 3 on own work, through the MCP server).

## Measured

`farm_measure_image` on the whole frame and on the lead figure (crop 272,280,180,80), against the screen's own
stylesheet, which is known here because the reference is own work:

| role | measured | in the stylesheet | |
|---|---|---|---|
| ground | `#f3f4f1` (86% of the frame) | `#f3f4f1` | exact |
| accent | `#0b5c68` (crop), `#0c5c68` (fill, whole frame) | `#0b5c68` | exact in the crop |
| ink | `#18181c` (suggested text-primary) | `#161a1d` | two steps off: thin text is mostly edge pixels |
| sunken (bar tracks) | not among the 8 colours | `#e8eae5` | too small a share; taken from the stylesheet |

Character: accent share 0.0115, one accent hue (188), quiet 0.664, tone 0.947.
The whole-frame measure also proposed `#f4c08c` as a highlight (share 0.0017). The screen has no such colour: it
is the coloured edge of sub-pixel text. `farm_render` now draws text with grey edges, so a later measure of a
farm render does not see it.

## Reused

depth `flat` (the reference has no shadow; rules separate), shape `crisp` (it uses 2 and 4 px), type `system`
(Segoe UI here, weights 400 and 600), density `comfortable` (the 4 px grid at x1). Components: nothing new;
StatCard, ProgressBar, SideRail and Button cover it.

## Added

- `palette/dispatch`: 43 roles, every role `palette/violet` sets. Every must pair passes; worst
  `--ds-text-accent` on `--ds-bg-app` 6.93:1.
- recipe `dispatch`: dispatch · flat · crisp · system · comfortable.
- language `kits/dispatch` (tokens, component CSS, specimen, LANGUAGE.md).

## Deviations

- The reference has four neutrals and one accent; a palette needs 43 roles. Danger, warning, the soft fills,
  highlight and the status colours are designed to sit with it, not measured.
- `--ds-border-default` is `#d0d4cd`, one step darker than the reference's rule (`#d9dcd6`), so a control's edge
  holds on the surface colour.

## Not done

The reference was not rebuilt as a page of library components (guide step 6) and so not compared against its
rebuild. The look was checked on the library's dashboard page (`docs/proof/e2e/job3-own-work/dashboard`), and with glass,
capsule, manrope and roomy in place of its own facets (`docs/proof/e2e/job3-own-work/other-facets`).
