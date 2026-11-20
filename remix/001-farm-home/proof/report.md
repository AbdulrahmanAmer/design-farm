# Remix proof: 001-farm-home

Reference: 001-planify-dashboard. Subject: Farm home: one screen that says what the design farm holds (references, facets per axis, recipes, components), what came in last, and what to do next. Real numbers from registry.json.

Thresholds: structure >= 0.6, accent >= 0.12 and hue gap >= 30.0 degrees.
Reference metrics: {"tone": 0.921, "contrast_span": 0.385, "accent_share": 0.0699, "accent_hues": 1, "accent_hue": 281.0, "quiet": 0.201}, accent #726ef1, #6c67ee, #7a76ec.

## Each direction against the reference

| direction | structure | accent | hue gap | verdict | status |
|---|---|---|---|---|---|
| ledger | 0.933 | 0.294 | 113.3 | NEW | PASS |
| observatory | 0.768 | 0.309 | 120.7 | NEW | PASS |
| marquee | 0.868 | 0.396 | 164.3 | NEW | PASS |

## The directions against each other

| pair | structure | accent | hue gap | distinct |
|---|---|---|---|---|
| ledger / observatory | 0.77 | 0.283 | 126.0 | yes |
| ledger / marquee | 0.852 | 0.261 | 51.0 | yes |
| observatory / marquee | 0.744 | 0.392 | 75.0 | yes |

## KEEP: the principles

**ledger** (ground #f2ebde, accent #c33113, #c84327, #c5391c)
- one-hue: accent_hues = 1 (max 1) -> yes
- scarce-colour: accent_share = 0.028 (min 0.01 max 0.2) -> yes
- depth-is-now: by eye -> yes. Only the "No. 004 / Last entry" slip casts a shadow; it lies across two rules of the table. Everything else is rules on paper.
- steep-scale: by eye -> yes. Hero "Four references in, 1,980 looks out." at 84 px against 16 px body (builder figure, 5.2x); one size between (26 px slip title, table figures).
- one-irregular: by eye -> yes. The hand-drawn vermilion ring around "1,980 looks" is the only non-rectilinear mark on a page of rules and columns.
- air: quiet = 0.43 (min 0.2) -> yes
- DROP absent: violet-lavender yes; wave-rail yes; framed-app yes; card-mosaic yes; line-art yes; soft-geometric-sans yes; pill-controls yes
- contrast: all pairs hold, tightest --ds-text-muted on --ds-bg-app = 3.33
- role lint (page.css reads roles only): clean

**observatory** (ground #090f0d, accent #194e37, #1c5a3f, #15412d)
- one-hue: accent_hues = 1 (max 1) -> yes
- scarce-colour: accent_share = 0.0225 (min 0.01 max 0.2) -> yes
- depth-is-now: by eye -> yes. Only the 004 station in the harvest log has a lit border and glow; the other three stations and all bands are hairlines.
- steep-scale: by eye -> yes. Hero sentence about 56 px against 13 px labels (over 4x); the axis counts (about 20 px) are the one size between.
- one-irregular: by eye -> yes. The tilted field of 1,980 points hangs over the hero rule; every other element sits in full-width bands.
- air: quiet = 0.227 (min 0.2) -> yes
- DROP absent: violet-lavender yes; wave-rail yes; framed-app yes; card-mosaic yes; line-art yes; soft-geometric-sans yes; pill-controls yes
- contrast: all pairs hold, tightest --ds-text-muted on --ds-bg-app = 5.56
- role lint (page.css reads roles only): clean

**marquee** (ground #e3e1da, accent #f6ba10, #816411, #ffc60f)
- one-hue: accent_hues = 1 (max 1) -> yes
- scarce-colour: accent_share = 0.0577 (min 0.01 max 0.2) -> yes
- depth-is-now: by eye -> yes. Only the 004 "Came in last" block is lifted (lighter surface, shadow); 003 to 001 are outlines on the field.
- steep-scale: by eye -> yes. Hero 59 px against 16 px body after round 2 (builder figure, 3.7x); one size between (24 px block title and totals).
- one-irregular: by eye -> yes. The saffron bloom on the ink panel is the only free-form shape; rows, buttons and panel edge are straight with one repeated quarter-round corner.
- air: quiet = 0.477 (min 0.2) -> yes
- DROP absent: violet-lavender yes; wave-rail yes; framed-app yes; card-mosaic yes; line-art yes; soft-geometric-sans yes; pill-controls yes
- contrast: all pairs hold, tightest --ds-text-accent on --ds-bg-app = 5.8
- role lint (page.css reads roles only): clean

## Chosen: ledger

Ledger keeps all six principles most plainly (one vermilion at 2.8 % of the pixels, one lifted slip, an 84 px sentence over 16 px text, one pen ring on a ruled page) and is the furthest from the reference in structure (0.933). Observatory is the showpiece, its hero is the data itself (1,980 points), but it is the densest of the three (quiet 0.227 against a 0.20 line). Marquee needed a second round and its bloom says the least. All three pass and all three are kept; if the aim is to impress first, take observatory.

Ranking: ledger, observatory, marquee. Judge: design-remix worker session (Fable): wrote the contract, built none of the pages. A separate reviewer answers the same questions independently..

