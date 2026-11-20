# Remix mode

Harvest copies a reference faithfully and splits it into facets. Remix does the opposite job: it takes **real
inspiration** from a reference and produces something **new and good**. It keeps why the reference works and
drops what it looks like.

```
reference ──► contract (KEEP principles, DROP signature, seats) ──► clean-room builders ──► renders
                  ▲ one reader sees the reference                    never see it            │
                  │                                                                          ▼
              bank the pick  ◄── judge (by eye, fresh) ◄── measure (pixels: structure, palette, KEEP metrics)
```

## The five parts

1. **Contract** (`remix/<NNN>-<slug>/contract.json`). One reader looks at the reference and writes:
   - **KEEP**: 3 to 6 principles, each with *why it works* and a **check**: a number the tool measures
     (`accent_share`, `accent_hues`, `quiet`, `tone`, `contrast_span`) or a yes/no question a judge answers from
     the render. Targets come from the reference's own fingerprint, not from taste.
   - **DROP**: the signature, trait by trait (palette, skeleton, motif, type, shape). None of it may come along.
   - **Subject**: the screen to design, with real content. The same content for every direction.
   - **Seats**: 3 or 4 directions, each given a different tone, hue family, layout archetype, depth, shape, type and
     density before anything is drawn. Seats use the farm's facets where they fit and name new ones where not.
2. **Clean room.** Each direction is built by its own builder from the contract alone. Builders never open the
   reference, the page rebuilt from it, or each other's folders. What they cannot see they cannot copy.
3. **Measure** (`tools/remix.py check`). From the rendered PNGs, on axes that are independent of each other:
   - **structure**: edge map and ink map on a coarse grid, colour-blind, shift-tolerant, also tried mirrored;
   - **palette**: the accent (coloured pixels) as weighted OKLab clusters, plus the hue gap in degrees;
   - verdict per direction against the reference: `NEW` needs both far. Otherwise `RESKIN` (same skeleton, new
     paint), `PALETTE-LIFT` (new skeleton, same paint) or `COPY`. The same test runs between every two
     directions, so three directions cannot be one direction three times;
   - the KEEP metrics, text contrast from the palette roles, and a lint that the page CSS reads roles only.
4. **Judge.** Someone who did not build them looks at the renders, answers the eye checks and the DROP list in
   `judgement.json`, ranks, picks one and says why. All passing directions are kept, not only the pick.
5. **Bank.** After the owner picks, the direction's `facets.css` blocks move into `tokens/facets/` as new options
   and a recipe, with `remix` provenance in `registry.json`. New ids only: an existing facet or recipe is never
   overwritten, so the approved looks stay as they are.

## How the design got here

First draft: extract principles, generate 3 or 4 directions, render each and compare with the reference using
`bench diff`/`compare`, judge the best. Attacked, then revised:

| Weak point found | Revision |
|---|---|
| Pixel diff cannot tell a reskin from new work: in the calibration below reskins score 0.02 to 0.83 and unrelated screens 0.09 to 0.74 | Two independent axes, structure and palette, each with a measured threshold |
| "Principles" written as adjectives lead to generic output and cannot be checked | Every principle carries a why and a check; metric targets come from the reference's fingerprint |
| Novelty alone rewards random output | Two-sided contract: KEEP must hold and DROP must be gone |
| One designer drawing three directions draws one direction three times | Seats fixed first, one builder per seat, pairwise distance measured |
| A builder who has seen the reference drifts back to it | Clean room: only the contract reader sees the reference |
| The builder knows the measure and can game it (mirror the layout, shift it, recolour) | Mirrored and shifted comparisons; hue-family rule; the judge is not the builder |
| "Looks different to me" from the same agent that built it | Numbers from pixels, and a judge in a fresh context for what pixels cannot see |

Rejected:

- **Pixel diff as the anti-copy measure**: see the table; it measures alignment, not likeness.
- **Mixer shuffle as "remix"**: it recombines harvested facets, so it can only return what references already had.
- **Showing builders the reference "for feel"**: it pulls every direction to the same surface.
- **A single novelty score to maximise**: far from the reference is easy and worthless without the KEEP side.
- **Picking one and deleting the rest**: the owner keeps liked themes as options.
- **A `bank` command**: `registry.json` is hand-formatted; banking stays the documented harvest step, done by hand.
- **Image models or embeddings for similarity**: no GPU here, a new dependency, and not needed for flat UI.

## Calibration (2026-11-20)

Thresholds: structure ≥ 0.60, accent ≥ 0.12 and hue gap ≥ 30°. Labelled pairs from the farm's own images
(`tools/remix-calibration.json`; the images are local, so the run skips pairs it cannot find; `rebuild-1360.png` is a
1360×900 shot of the built playground dashboard):

| pair | expect | structure | edges sim | ink sim | accent | hue gap | surface | pixel diff | verdict |
|---|---|---|---|---|---|---|---|---|---|
| 001 vs itself, 60% size | COPY | 0.0 | 1.0 | 1.0 | 0.0 | 0.0 | 0.0 | 0.001 | COPY |
| 001 vs itself, cropped 3% (shifted) | COPY | 0.116 | 0.852 | 0.884 | 0.007 | 0.2 | 0.007 | 0.066 | COPY |
| 001 vs itself, mirrored | COPY | 0.0 (m) | 1.0 | 1.0 | 0.0 | 0.0 | 0.0 | 0.095 | COPY |
| 001 vs itself, hue turned 60 | RESKIN | 0.003 | 0.984 | 0.997 | 0.204 | 47.2 | 0.021 | 0.017 | RESKIN |
| 001 vs itself, hue turned 150 | RESKIN | 0.005 | 0.969 | 0.995 | 0.331 | 142.5 | 0.031 | 0.041 | RESKIN |
| 001 vs itself, hue turned 150 and mirrored | RESKIN | 0.005 (m) | 0.969 | 0.995 | 0.331 | 142.5 | 0.031 | 0.098 | RESKIN |
| 001 vs itself, inverted (dark) | RESKIN | 0.069 | 0.931 | 0.927 | 0.318 | 169.7 | 0.781 | 0.833 | RESKIN |
| 001 vs the farm's faithful rebuild (playground dashboard, 1360x900) | COPY or RESKIN | 0.443 | 0.468 | 0.557 | 0.032 | 2.9 | 0.022 | 0.089 | COPY |
| 003 home: nocturne vs daybreak | RESKIN or COPY | 0.151 | 0.849 | 0.638 | 0.542 | 6.5 | 0.602 | 0.548 | COPY |
| 003 home: nocturne vs tide | RESKIN | 0.057 | 0.943 | 0.911 | 0.308 | 96.0 | 0.153 | 0.136 | RESKIN |
| 003 home: nocturne vs ember | RESKIN | 0.141 | 0.859 | 0.699 | 0.193 | 96.0 | 0.139 | 0.18 | RESKIN |
| 004 home: ink vs porcelain | RESKIN | 0.088 | 0.912 | 0.387 | 0.195 | 55.6 | 0.739 | 0.807 | RESKIN |
| 004 home: ink vs ember | RESKIN | 0.036 | 0.964 | 0.312 | 0.277 | 170.9 | 0.064 | 0.086 | RESKIN |
| 004 home: ink vs celadon | RESKIN | 0.061 | 0.939 | 0.428 | 0.185 | 42.2 | 0.724 | 0.785 | RESKIN |
| 016 queue: dark vs light | COPY or RESKIN | 0.193 | 0.807 | 0.49 | 0.109 | 0.3 | 0.533 | 0.509 | COPY |
| 003 nocturne: home vs devices (same paint, other screen) | PALETTE-LIFT or COPY | 0.158 | 0.478 | 0.842 | 0.038 | 0.6 | 0.035 | 0.068 | COPY |
| 004 ink: home vs devices (same paint, other screen) | PALETTE-LIFT or COPY | 0.148 | 0.494 | 0.852 | 0.027 | 2.4 | 0.012 | 0.04 | COPY |
| 016 dark: queue vs results (same paint, other screen) | PALETTE-LIFT or COPY | 0.525 | 0.267 | 0.475 | 0.044 | 1.3 | 0.017 | 0.075 | COPY |
| 001 vs 002 soft widgets | NEW | 0.817 (m) | 0.183 | -0.057 | 0.226 | 7.9 | 0.116 | 0.182 | PALETTE-LIFT (strict reject) |
| 001 vs 003 home nocturne | NEW | 0.826 | 0.104 | 0.174 | 0.326 | 10.6 | 0.659 | 0.638 | PALETTE-LIFT (strict reject) |
| 001 vs 004 home porcelain | NEW | 0.836 | 0.164 | 0.12 | 0.145 | 12.8 | 0.05 | 0.101 | PALETTE-LIFT (strict reject) |
| 001 vs 008 carbon status | INFO | 0.762 (m) | 0.161 | 0.238 | 1.0 | None | 0.05 | 0.094 | NEW |
| 001 vs 012 stripe api reference | INFO | 0.78 (m) | 0.22 | -0.003 | 1.0 | None | 0.046 | 0.096 | NEW |
| 001 vs 013 workflow node cards | INFO | 0.726 | 0.274 | -0.258 | 0.268 | 121.4 | 0.056 | 0.097 | NEW |
| 001 vs 016 queue dark | INFO | 0.64 | 0.36 | 0.336 | 0.325 | 3.1 | 0.701 | 0.736 | PALETTE-LIFT |
| 002 vs 012 stripe api reference | INFO | 0.756 (m) | 0.175 | 0.244 | 1.0 | None | 0.134 | 0.196 | NEW |
| 003 home nocturne vs 004 home ink (same screen, two languages) | INFO | 0.217 | 0.783 | 0.158 | 0.281 | 79.0 | 0.144 | 0.202 | RESKIN |
27 pairs: 0 false accepts (a copy or reskin passed as NEW; must be 0), 3 strict rejects (new work turned away), 0 skipped

Reading it: every same-skeleton pair is at or below 0.53 on structure and every unrelated pair at or above
0.64, so 0.60 sits in the gap. No labelled copy or reskin passes as new (constructed attacks that do are under Limits), including the farm's own faithful rebuild of 001
shot at another crop and zoom (structure 0.44, accent 0.03). The pixel-diff column is there to show why it was
rejected: it cannot order these pairs. Three pairs of unrelated work are turned away
because their accents are within 30° of each other (blue next to violet): that strictness is deliberate. A false
reject costs one more try; a false accept ships a copy.

## Limits

- Pixels cannot see a borrowed motif in a new place, a borrowed typeface or a borrowed illustration style. Those
  are the DROP list's eye checks, answered by the judge.
- The thresholds were set on 27 pairs of flat UI. Photographic or illustrated references are untested.
- Zoom and crop weaken the structure axis: the faithful rebuild at another crop scores 0.44, closer to the 0.60
  line than any other copy. A copy that is recoloured *and* heavily re-cropped could pass the pixels; the clean room
  and the judge are what stand against that.
- Review attack of 2026-11-20 (27 transformations of reference 001): rotation, noise, blur, aspect change, mirror,
  zoom up to 1.5 and recolour plus crop all stay COPY or RESKIN. Seven passed as `NEW`: the recoloured reference
  shrunk inside a 25 % border (structure 0.764), its halves swapped left/right (0.659) or top/bottom (0.934),
  inverted with halves swapped (0.662), placed above the fold of a page three times taller (0.808), beside a blank
  half (0.811), or tiled 2×2 (0.809). The measure compares whole frames, so a copy moved, shrunk or cut into
  rearranged blocks is not seen. `check` now refuses any render that is not exactly the 1360×900 (or 390×844)
  viewport, which closes the tall, wide and tiled cases; the border and swapped-halves cases are open and rest on
  the clean room and the judge (`tools/remix_test.py`, `KnownLimits`, holds one as an expected failure).
- Only the 1360 render is measured. `check --width 390` runs the same test on the phone renders, but phone layouts
  converge on one column: on 001-farm-home it calls ledger and observatory one direction (structure 0.356) although
  both pass at 1360. The phone renders are judged by eye only.
- The reference image is third-party work. It is read locally and never committed; `proof/compare.local.png`
  (the reference beside the directions) is gitignored for the same reason.
- "Good" is still a judgement. The tool can reject a copy and a broken principle; it cannot certify beauty.

Process for agents: [`.claude/skills/remix/SKILL.md`](../.claude/skills/remix/SKILL.md). First run:
[`remix/001-farm-home/`](../remix/001-farm-home/).
