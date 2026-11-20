# Remix proof: 001-farm-home

Reference: 001-planify-dashboard. Subject: Farm home: one screen that says what the design farm holds (references, facets per axis, recipes, components), what came in last, and what to do next. Real numbers from registry.json.

Thresholds: structure >= 0.6, accent >= 0.12 and hue gap >= 30.0 degrees.
Reference metrics: {"tone": 0.921, "contrast_span": 0.385, "accent_share": 0.0699, "accent_hues": 1, "accent_hue": 281.0, "quiet": 0.201}, accent #726ef1, #6c67ee, #7a76ec.

## Each direction against the reference

| direction | structure | accent | hue gap | verdict | status |
|---|---|---|---|---|---|
| ledger | 0.933 | 0.294 | 113.3 | NEW | MEASURED OK, UNJUDGED |
| observatory | 0.768 | 0.309 | 120.7 | NEW | MEASURED OK, UNJUDGED |
| marquee | 0.872 | 0.395 | 164.3 | NEW | MEASURED OK, UNJUDGED |

## The directions against each other

| pair | structure | accent | hue gap | distinct |
|---|---|---|---|---|
| ledger / observatory | 0.77 | 0.283 | 126.0 | yes |
| ledger / marquee | 0.798 | 0.26 | 51.0 | yes |
| observatory / marquee | 0.813 | 0.39 | 75.0 | yes |

## KEEP: the principles

**ledger** (ground #f2ebde, accent #c33113, #c84327, #c5391c)
- one-hue: accent_hues = 1 (max 1) -> yes
- scarce-colour: accent_share = 0.028 (min 0.01 max 0.2) -> yes
- depth-is-now: by eye -> unjudged
- steep-scale: by eye -> unjudged
- one-irregular: by eye -> unjudged
- air: quiet = 0.43 (min 0.2) -> yes
- DROP absent: violet-lavender unjudged; wave-rail unjudged; framed-app unjudged; card-mosaic unjudged; line-art unjudged; soft-geometric-sans unjudged; pill-controls unjudged
- contrast: all pairs hold, tightest --ds-text-muted on --ds-bg-app = 3.33
- role lint (page.css reads roles only): clean

**observatory** (ground #090f0d, accent #194e37, #1c5a3f, #15412d)
- one-hue: accent_hues = 1 (max 1) -> yes
- scarce-colour: accent_share = 0.0225 (min 0.01 max 0.2) -> yes
- depth-is-now: by eye -> unjudged
- steep-scale: by eye -> unjudged
- one-irregular: by eye -> unjudged
- air: quiet = 0.227 (min 0.2) -> yes
- DROP absent: violet-lavender unjudged; wave-rail unjudged; framed-app unjudged; card-mosaic unjudged; line-art unjudged; soft-geometric-sans unjudged; pill-controls unjudged
- contrast: all pairs hold, tightest --ds-text-muted on --ds-bg-app = 5.56
- role lint (page.css reads roles only): clean

**marquee** (ground #e3e1da, accent #f7bb0f, #e2ab0f, #ffc613)
- one-hue: accent_hues = 1 (max 1) -> yes
- scarce-colour: accent_share = 0.0515 (min 0.01 max 0.2) -> yes
- depth-is-now: by eye -> unjudged
- steep-scale: by eye -> unjudged
- one-irregular: by eye -> unjudged
- air: quiet = 0.505 (min 0.2) -> yes
- DROP absent: violet-lavender unjudged; wave-rail unjudged; framed-app unjudged; card-mosaic unjudged; line-art unjudged; soft-geometric-sans unjudged; pill-controls unjudged
- contrast: all pairs hold, tightest --ds-text-accent on --ds-bg-app = 5.8
- role lint (page.css reads roles only): clean

## Chosen

Not judged yet: write judgement.json and run check again.

