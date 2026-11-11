# 003-lens-glass: Lens: optical liquid glass (router app, direction A)

- Origin: original concept made for the owner's router phone app by Claude Fable 5.2 on 2026-11-11. Own work, not a third-party reference.
- State: Built into the router phone app (D:\dg8045-cli, commit b7a1541): themes Nocturne, Daybreak, Tide, Ember; logo mark Bead.
- Banked: 2026-11-11, mechanically (files and notes only). NOT harvested into facets or components yet: no palette, depth or component here has been split out or checked in the Mixer.
- Files here: board.html, board.png, contrast-check.html, contrast-check.png, frame-devices-nocturne.png, frame-home-daybreak.png, frame-home-ember.png, frame-home-nocturne.png, frame-home-tide.png, frame-sheet-nocturne.png, logo-1-mono.svg, logo-1.svg, logo-2-mono.svg, logo-2.svg, logo-3-mono.svg, logo-3.svg, logo-sheet.html, logo-sheet.png; source/ holds the app's own lens.css, theme.js, wide.css (role tokens are --ds-*).
- To harvest later: follow .claude/skills/harvest/SKILL.md; start from the theme token blocks in source/lens.css.

---

# A-optical: liquid glass for Home router
1. Glass that behaves like glass: an SVG lens in `backdrop-filter` bends the wallpaper in a narrow rim and keeps that rim sharp and bright.
2. The body of each pane is tone-mapped (smoke or milk), so text holds over any wallpaper without a grey slab under it.
3. One solid bead (the active tab, the logo dot) is the only bright opaque thing. Four generated wallpapers make a day cycle.
## Theme family "Lens" (Auto = Daybreak in light, Nocturne in dark)
| Theme | --ds-bg-canvas | --ds-bg-surface | --ds-text-primary / -secondary | --ds-bg-accent / --ds-text-on-accent | glass tone |
|---|---|---|---|---|---|
| Nocturne (default) | #05061c | #1a1546 | #f7f5ff / #d3cff0 | #b6a9ff / #17113f | smoke |
| Daybreak | #f6f0ff | #ffffff | #17143f / #3f3c66 | #4b3fd8 / #ffffff | milk |
| Tide | #02121a | #0b3340 | #f1fdff / #c4e6ea | #74f0df / #04282b | smoke |
| Ember | #0e0408 | #3a121c | #fff6f0 / #f2d3c9 | #ffb86e / #3b1600 | smoke |
- Every other role is in `board.html`, one `.t-<theme>` block each: `--ds-bg-frost`, `-sunken`, `-accent-hi`, `-accent-soft`, `--ds-text-accent`,
  `-success`, `-danger`, `-warn`, `--ds-bg-danger`, the soft fills, `--ds-shade`, `--ds-scrim`.
- New depth facet `glass` for the farm: `--ds-glass-bar` / `-card` / `-sheet` (the lens url), `--ds-glass-fallback`, `--ds-glass-tint`,
  `--ds-glass-sheen`, `--ds-rim-a..d`, `--ds-glass-hi` / `-line` / `-lo` / `-glow`, `--ds-etch-lo` / `-hi`, `--ds-frost-hi` / `-line`, `--ds-shadow-1..3`.
- Wallpaper system: sky gradient, one hard-edged sun, signal rings, three silk folds, lens ghosts. About 5 KB of inline SVG each, no filter.
## Glass recipe (one recipe; only the tone and the palette change)
- Lens filter, objectBoundingBox units: feFlood, two 1-D blurs (edge height map), four quadrant feColorMatrix (displacement map),
  feDisplacementMap, saturate 1.6, then rim (1.5 px blur, masked to the edge) over body (blur, tone table, saturate 1.7).
- Tone table per channel: smoke `0.05 0.30` (the backdrop never gets brighter than 30 %), milk `0.74 0.98` (never darker than 74 %).
- Bars (top bar 56 px, navigation 64 px, pill): bevel sigma 5 px, bend up to 13 px, body blur 7 px.
- Hero card (radius 32): bevel 9 px, bend up to 22 px, blur 10 px. Sheet (radius 36, inset 8 px): bevel 9 px, bend 22 px, blur 20 px.
- Fill: a sheen only, `linear-gradient(180deg, rgba(255,255,255,.08), transparent 34%)`; Daybreak .50 to 40 %.
- Rim: 1.25 px ring, `linear-gradient(140deg, white .95, cool .40 at 14%, clear 40-62%, warm .30 at 88%, white .70)`, mask-composite exclude.
- Edge: `inset 0 1px 0` white .40, `inset 0 0 0 1px` white .08, `inset 0 -14px 18px -14px` shade .50, `inset 0 14px 18px -16px` white .20.
- Shadow: `0 2px 3px` shade .26 + `0 16px 32px -12px` shade .62. Sheet: `0 4px 8px` .30 + `0 30px 60px -16px` .75.
- Fallback (not Chromium, or lens off): blur 10 / 14 / 24 px + `saturate(1.6) brightness(.44)` + tint rgba(theme dark, .38); Daybreak white .72.
- Solid (prefers-reduced-transparency, or no backdrop-filter): `--ds-bg-surface`. Frost, which is not glass: surface at .90 (Daybreak .84).
## Where glass is, and is not
- Glass: top bar, navigation capsule, the Home hero card, sheets. Never nested. Never animated: a sheet slides in solid and turns to glass at rest.
- Not glass: device rows, cards, buttons, tiles (frost or paint). On screen at once: Home 3, other screens 2, sheet open 2 (the navigation hides).
- No text sits on the bare wallpaper: the page title moved into the glass top bar.
## Contrast, measured from captures (`contrast-check.html`, worst pixel inside each text area)
| Lens path | Nocturne | Daybreak | Tide | Ember |
|---|---|---|---|---|
| Hero glass, primary / secondary text | 9.11 / 6.54 | 13.03 / 7.68 | 7.96 / 6.24 | 8.39 / 6.37 |
| Tab labels on the navigation glass | 7.29 | 7.39 | 6.80 | 6.53 |
| Lowest text anywhere, over the brightest and darkest 48 px patch of its wallpaper | 6.04 | 6.00 | 5.70 | 6.02 |
| Lowest text over flat white and flat black (any future wallpaper) | 5.03 | 4.88 | 5.40 | 5.39 |
- Fallback path: lowest 5.70 on the wallpapers, 4.76 over white or black. Bead label 7.00 to 11.37. Restart 5.10 / 5.71. Status tick (a graphic) 3.87.
## Verified in the capture browser (headless Edge 157.0.4341.42 on this laptop)
- `backdrop-filter: url(#id)` renders; also through `var()`, from an external stylesheet under the app's exact CSP (as a meta tag), and chained with `blur()`.
- feDisplacementMap, feComponentTransfer table, feComposite, feMerge, bbox units and primitive sub-regions all render in a backdrop filter.
- SourceAlpha is opaque in a backdrop filter, so the edge map cannot come from alpha. `scale` in bbox units follows the element width.
- `prefers-reduced-transparency` is `reduce` on this laptop (Windows transparency off). `board.html` forces glass with class `force-glass`; the app must not.
- Not verified: Chrome on the phone, frame rate while scrolling, Safari and Firefox (they should get the fallback).
## What the builder changes
- CSP: nothing. Filters and wallpapers are inline SVG with presentation attributes only: no style attribute, no data: image, no feImage.
- `index.html`: six `<filter>` in the sprite; four wallpapers replace `.canvas`; hero = status + line speed; h1 = screen title; no wave rail.
- `app.css`: the four palettes, the glass facet, `.glass` `.g-bar` `.g-card` `.g-sheet`, frost for `.card`. The "no backdrop-filter" test goes.
- `theme.js`: themes auto, nocturne, daybreak, tide, ember replace theme x accent (map the old keys). Set `data-lens="on"` only when
  `userAgentData` lists Chromium and `CSS.supports("backdrop-filter","url(#a)")`. theme-color = canvas. Settings gets a "Simple glass" switch.
- Icons: `icon.svg` = `logo-1.svg`, `icon-mono.svg` = `logo-1-mono.svg`, PNGs rendered from them in a browser. The icon cannot follow the theme.
- First on the phone: scroll Home and Devices with the FPS meter on. If the hero costs frames it takes the fallback and the bars keep the lens.
## Weakest points
- Unproven on the phone. An SVG backdrop filter on a card that scrolls is the real risk.
- Smoke glass is darker than what is behind it: the show is in the rim, the middle is a dimmed view. Legibility won that argument.
- Filters are sized per surface (bbox units), so a new surface size needs a new filter; the bevel follows the box, not the round ends.
- Glass over a flat, dark backdrop shows nothing (Ember's navigation). Frost rows look plain. Nocturne is still violet on violet.
