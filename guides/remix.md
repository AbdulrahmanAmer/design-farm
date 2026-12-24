# Job 4: produce a new design language from farmed designs

Keep why a reference works; drop what it looks like. The output must be visibly new and still good. The
reasoning is in `docs/remix.md`. Three roles that never merge: the **reader** sees the reference, the
**builders** never do, the **judge** built nothing.

## Steps

0. **Harvested first.** Every reference the run draws on is harvested (job 3: image to code, facets, recipe).
   `farm_remix_start` refuses a reference nothing was harvested from. Several references: `farm_guide` job `style-sheet`.
1. **Start.** `farm_remix_start` with the reference id and a slug: it opens `remix/NNN-slug/` with a contract
   skeleton and the reference's numbers. (`farm_measure_image` gives the same numbers for any image.)
2. **Reader: write `contract.json`.**
   - `subject`: the screen to design and its job, with real content. Every direction gets the same content.
   - `keep`: 3 to 6 principles, each with `principle`, `why` and a `check`: a metric with a target taken from the
     reference's own number (`accent_share`, `accent_hues`, `quiet`, `tone`, `contrast_span`) or
     `{"eye": "a yes/no question"}`. A principle that cannot be checked is an adjective: rewrite it.
   - `drop`: the signature, one trait per line with its axis, concrete enough to call absent or present.
   - `directions`: 3 or 4 seats; each fixes tone, hue, archetype, depth, shape, type, density. No two seats
     share a hue family (30 degrees apart, and from the reference) or a layout archetype. One flips the tone.
   Attack it before building: would a stranger design the reference again from these lines? Then KEEP is
   describing surface; move those lines to DROP.
3. **Builders: one per seat, in a clean room.** Each gets the contract and its seat, never the reference, the
   page rebuilt from it, components harvested from it, or another seat's folder. Each owns
   `remix/<id>/directions/<seat>/`: `facets.css` (new facets, ids prefixed by the seat; a palette fills every
   role), `page.html` (static, data attributes on `<html>`, no script, no network), `page.css` (roles only,
   `ds-` BEM), `notes.md` (where each KEEP lives, how each DROP is avoided, contrast, what is unproven).
   Separate agents make the best builders. Desktop first viewport and a real phone layout are both required.
4. **Render.** `farm_render` each `page.html` to `shot-1360.png` (1360 by 900) and `shot-390.png` (390 by 844),
   viewport only, one at a time.
5. **Measure.** `farm_remix_check`: a direction must be `NEW` against the reference (structure 0.60 or more
   **and** accent 0.12 or more with a hue gap of 30 degrees), distinct from every other direction, pass its
   measured KEEP checks, hold text contrast and lint clean. `RESKIN`, `PALETTE-LIFT` and `COPY` go back to their
   builder with the numbers. Two failed rounds end a direction. Never tune a threshold to pass.
   (`farm_compare` measures any two images the same way.)
6. **Judge.** Someone who built none of them answers every eye check and every DROP trait for every direction
   in `judgement.json`, ranks them and names one. `farm_remix_check` again: it writes the sheet the owner
   judges by eye (`proof/compare.local.png`, never committed).
7. **Bank.** `farm_remix_bank` the direction: its facets become farm facets under their new ids, with a recipe,
   marked `candidate` until the owner picks, then `picked`. A role the direction invented needs a default for
   every other look (`role_defaults`). Existing ids are never overwritten.
8. **Into the house now.** The run is closed; its pages are not worked on any more. `farm_round_try` with piece
   `style-look` and the banked recipe, or `farm_house_new` for a new project (`farm_guide` job `house`).

## Rules

- The reference image and `proof/compare.local.png` never enter git.
- Report the numbers, including failures and what nobody judged. A red check is a result.
- One commit per remix: `remix(<id>): …`. Never push without the owner's go-ahead.
