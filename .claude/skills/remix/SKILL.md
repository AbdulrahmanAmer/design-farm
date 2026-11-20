---
name: remix
description: Take real inspiration from a reference and produce something new, not a copy. Writes an inspiration contract (principles to keep with checks, signature to drop), has 3 or 4 deliberately different directions built in a clean room from farm tokens, measures each render against the reference with measure/remix.py (structure and palette, RESKIN / PALETTE-LIFT / COPY are rejected), then judges and banks the pick as new facets. Use when the owner says "remix", "be inspired by", "something new from this", "don't copy it", or wants several new directions from a reference. Not for a faithful rebuild (harvest, screenshot-to-code).
---

# Remix: keep why it works, drop what it looks like

Harvest is the faithful path. Remix is the other one: the output must be visibly new and still good. Read
`docs/remix.md` once for the reasoning. Work in this order and do not merge the roles: the **reader** sees the
reference, the **builders** never do, the **judge** did not build.

## 1. Start

```bash
python -I measure/remix.py init <ref-id> <slug>        # remix/<NNN>-<slug>/contract.json + the reference's numbers
python -I measure/remix.py fingerprint <image>         # the same numbers for any image
```

The reference must be in `refs/` (register it as in the harvest skill, step 1; a full harvest is not needed).

## 2. Reader: write the contract

Look at the reference and its fingerprint, then fill `contract.json`:

- `subject`: the screen to design and its job, with real content. Every direction gets the same content.
- `keep`: 3 to 6 principles. Each has `principle` (what it does), `why` (why that works) and `check`:
  `{"metric": "accent_share", "min": 0.01, "max": 0.2}` with a target taken from the reference's own number, or
  `{"eye": "a yes/no question answered from the render"}`. Metrics: `accent_share`, `accent_hues`, `quiet`,
  `tone`, `contrast_span`. A principle that cannot be checked is an adjective: rewrite it.
- `drop`: the signature, one trait per line with its axis (palette, structure, motif, type, shape). Be concrete
  enough that a judge can say "absent" or "present".
- `directions`: 3 or 4 seats. Each seat fixes `tone`, `hue`, `archetype`, `depth`, `shape`, `type`, `density`.
  No two seats share a hue family (30° apart at least, and from the reference) or a layout archetype. At least
  one flips the reference's tone. Use existing farm facets where they fit ("flat (farm)") and say "new" where not.

Attack your own contract before building: would a stranger design the reference again from these lines? Then the
KEEP list is describing surface; move those lines to DROP.

## 3. Builders: one per direction, clean room

Each builder gets the contract and its own seat, and owns `remix/<id>/directions/<seat>/`:

- `facets.css`: new facet blocks in the farm format with new ids prefixed by the seat
  (`[data-palette="<seat>-…"]`); a palette fills every role `tokens/facets/palette/violet.css` fills.
- `page.html`: static, `data-palette/-depth/-shape/-type/-density` on `<html>`, links `tokens/index.css`, then
  `facets.css`, then `page.css`. No script, no network, system font stacks.
- `page.css`: reads only `--ds-*` roles (`check` lints this). `ds-` + BEM classes.
- `notes.md`: where each KEEP lives, how each DROP is avoided, the recipe, contrast pairs, what is unproven.

A builder must not open the reference, the playground page rebuilt from it, components harvested from it, or
another seat's folder. Separate agents (separate contexts) make the best builders: put the seat and these rules
in each brief. A desktop first viewport (1360×900) and a real phone layout (390) are both required.

## 4. Render and measure

Render each `page.html` to `shot-1360.png` (1360×900, scale 1) and `shot-390.png` (390×844) with any headless
browser, one at a time. Viewport shots only, never full page: `check` refuses any other size (`WRONG SIZE`). Then:

```bash
python -I measure/remix.py check remix/<id> --reference <reference image>   # exit 1 if any measured check fails
python -I measure/remix.py sheet remix/<id> --reference <reference image>
```

`--reference` can be left out when the image sits at the contract's path in this checkout (it is gitignored, so a
fresh clone or worktree needs the flag or `DESIGN_FARM_REFS=<farm>/refs`). Only the 1360 render is measured; the
390 render is judged by eye.

`check` writes `proof/numbers.json` and `proof/report.md`. A direction must be `NEW` against the reference
(structure ≥ 0.60 **and** accent ≥ 0.12 with a hue gap ≥ 30°), distinct from every other direction by the same
test, pass its measured KEEP checks, hold text contrast, and lint clean. `RESKIN`, `PALETTE-LIFT` and `COPY` go
back to their builder with the numbers. Two failed rounds end a direction: drop it and say so. Never tune a
threshold to make a direction pass; thresholds change only with new labelled pairs in
`measure/remix-calibration.json` (`python -I measure/remix.py calibrate measure/remix-calibration.json`).

## 5. Judge

Someone who built none of them looks at every render beside the reference and writes `judgement.json`:

```json
{ "judge": "who", "keep": { "<seat>": { "<keep-id>": { "pass": true, "evidence": "what in the render shows it" } } },
  "drop": { "<seat>": { "<drop-id>": { "absent": true, "evidence": "" } } },
  "ranking": ["<seat>", "…"], "chosen": "<seat>", "why": "two or three sentences" }
```

Answer every eye check and every DROP trait for every direction. Run `check` and `sheet` again: a direction is
`PASS` only with measured checks green and every answer yes. Keep all passing directions; the pick is a
recommendation, the owner decides by looking at `proof/compare.local.png`.

## 6. Bank (after the owner picks)

Follow the harvest skill, steps 3, 4 and 7, with the direction as the source: move its facet blocks to
`tokens/facets/<axis>/<id>.css`, import them in `tokens/index.css`, add the facets and a recipe to `registry.json`
with `"remix": "<remix id>"`, turn page blocks worth keeping into role-only components (variant before new).
Use new ids only: never overwrite an existing facet, recipe or component.

## Rules

- The reference image and `proof/compare.local.png` never enter git.
- One commit per remix: `remix(<id>): …`. Do not push without the owner's go-ahead.
- Report the numbers, including failures and what is unjudged. A red check is a result.
