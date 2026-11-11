# 003 · Lens: optical liquid glass (router app, direction A)

Dark and light glass themes for a phone app that runs a home router: a coloured wall, a few lit panes on
it, one solid bead. The app itself bends its backdrop with an SVG lens; the farm keeps the look as paint.

- Origin: own work. Concept by Claude Fable 5.2 for the owner's router app, 2026-11-11; built into the app
  (D:\dg8045-cli, commit b7a1541) as themes Nocturne, Daybreak, Tide, Ember with the logo mark Bead.
- Harvested: 2026-11-11, from the theme blocks in `source/lens.css` and the frames in this folder.
- State: split into facets and components and rebuilt as the playground page `#router`. `tsc`, `npm run build`
  and the contrast figures below are done. NOT done: no browser has rendered any of it (see the end).
- Files here: `board.html`, `contrast-check.html`, `logo-sheet.html`, `logo-*.svg`, `source/` (the app's own
  `lens.css`, `theme.js`, `wide.css`); the PNG frames stay local (gitignored). The concept notes follow below.

## Measured (`tools/palette.py`, frames `frame-home-<theme>.png`, 828 x 1736)

The tool reports exact fills in steps of 4 to 8, so a match within that step counts as equal.

| what, crop | Nocturne | Daybreak | Tide | Ember |
|---|---|---|---|---|
| largest share of the whole frame | `#181248` 23.9% | `#fbf0f5` 12.9% | `#082c36` 20.7% | `#341019` 21.0% |
| frost pane, `250,670,400,60` | `#171145` | `#fefbfb` | `#062a36` | `#330f19` |
| the bead (active tab), `74,1590,30,60` | `#c8c0ff` | `#5448e0` | `#90f4e8` | `#ffd098` |
| glass over the wall, `640,400,100,60` | `#341868` | `#fcf2f4` | `#004048` | `#681008` |

| role | source token | shipped | why it differs |
|---|---|---|---|
| `--ds-glass` (pane body) | frost `rgba(22,17,66,.9)` / white `.84` / `rgba(5,40,52,.9)` / `rgba(48,14,24,.9)` | `#161142` / `#ffffff` / `#052834` / `#300e18` | the colour without its alpha; the depth facet sets the alpha (88%). Over the wall this lands on the measured pane within the tool's step |
| `--ds-bg-accent`, `-hover` | accent / accent-hi | the same values | the farm bead is flat accent; the source bead is a hi-to-accent gradient, which is why the frame reads lighter |
| canvas, surface, text primary / secondary / accent, success, danger, warn, soft fills, borders | as in `source/lens.css` | the same values | |
| `--ds-bg-app` | none | `#0e0a30` / `#fbf8ff` / `#021a24` / `#1e060c` | the source's glass tint colour made solid, for depths that draw an app frame |
| `--ds-text-muted` | equal to secondary | `#928eb4` / `#6f6d8c` / `#83a7ae` / `#b28f8c` | the farm needs a third text step; each holds 4.5:1 or more on the solid surface |
| `--ds-bg-success` | none | the source's `--ds-status-online` | |
| `--ds-bg-highlight` | `--logo-bead` | `#ffb37c` / `#ff7a5c` / `#ffb199` / `#ffd166` | the one warm bead becomes the highlight tone |
| `--ds-light` | `--ds-frost-hi` | white `.14` (dark), `.95` (Daybreak) | |
| `--ds-shade` | an `r, g, b` triplet | the same colour at `.95` (dark), `.60` (Daybreak) | light palettes keep the farm's shadow strength (violet is `.55`), so Daybreak's shadows are about a third lighter than the source |
| `--ds-wall` | about 5 KB of inline SVG per theme | the SVG's sky gradient and its two glows, as CSS gradients | see Deviations |

## Facets contributed

- palette `nocturne`, `daybreak`, `tide`, `ember`, each with every role of `violet.css`.
- depth `glass`: surfaces are the palette's `--ds-glass` at 88%. An ordinary card gets a lit top line and a
  hairline; a raised one the full edge (specular top line, hairline, shade pooled low, glow high) and a
  two-layer drop shadow; wells are etched; the selected thing is a lit bead. The app frame is clear and casts
  no shadow, so cards sit straight on the canvas. No `backdrop-filter` anywhere.
- shape `capsule`: xs 8, sm 14, md 26, lg 16, xl 24, 2xl 32. Controls are capsules (measured 26 px on 52 px
  buttons, 28 px on 56 px bars); cards stay rounded rectangles.
- type: reused `system` (the app uses the platform face). density: reused `roomy` (48 px controls; the app's
  are 52 px and its rows 52 to 54 px).
- New roles, with a value in every palette: `--ds-glass` (pane body colour), `--ds-bg-danger`,
  `--ds-text-on-danger`, `--ds-text-warn`, `--ds-bg-warn-soft`. Optional, default `none` in `tokens/base.css`:
  `--ds-wall`, background layers that the body paints over the canvas colour and holds still.

Recipes: `lens-nocturne`, `lens-daybreak`, `lens-tide`, `lens-ember` (palette + `glass` + `capsule` + `system` + `roomy`).

## Components

Reused as they are: `Card` (hero = elevation 2, radius 2xl; sheet = elevation 3; the plain line = tone
sunken), `CardHeader`, `Button` soft and ghost, `StatusDot`, `SideRail` (the navigation on a wide screen,
restyled by the depth's rail roles), `Icon`.

Variants added to existing components:

| component | variant | reference block |
|---|---|---|
| `NavTabs` | `variant="capsule"`: stacked icon + label tabs in one bar, in the rail's colours | the navigation capsule and its bead |
| `TopBar` | `variant="capsule"`: the header as its own raised bar | the top bar |
| `NotificationItem` | `leading` (entity row: a visual beside the text, the body full width) and `more={false}` | a device card |
| `Button` | `danger`, `danger-soft` | Restart; Block and "Restart the router" |
| `Badge` | tone `warn` | "Wi-Fi will drop" |
| `Avatar` | size `lg` (40 px) | the device initial |
| `Icon` | `home`, `devices`, `wifi`, `router`, `refresh`, `logout`, `power`, `check`, `alert`, `arrowDown`, `arrowUp` | |

New, because nothing in the farm did the job (`ui/components/widgets/Status.tsx`):

- `StatusBanner`: the state in words beside a tinted icon disc ("Internet is working"). `role="status"`.
- `ReadoutGroup` + `Readout`: measured figures side by side, as a definition list (Down 5.8 MB/s, Up 0.6 MB/s).
  `StatCard` is a progress summary with a ring and an action: a different job.
- `KeyValueList`: facts as label and value rows (Devices, Router on for, Firmware).

Page: `playground/pages/Router.tsx`, route `#router`, opens in `lens-nocturne`. Home, Devices and the restart
confirmation sit side by side on a wide screen and stack on a phone; `SideRail` when wide, capsule `NavTabs`
when narrow.

## Contrast, computed from the token files

WCAG ratios; each is the lowest over every sample of the wall on a 390 x 844 and a 1440 x 900 grid.

| lowest ratio | Nocturne | Daybreak | Tide | Ember |
|---|---|---|---|---|
| primary / secondary text on the bare wall | 6.82 / 4.89 | 11.16 / 6.58 | 5.77 / 4.52 | 6.28 / 4.76 |
| muted text on a pane (the lowest text on any surface) | 5.26 | 4.71 | 5.39 | 5.49 |
| any other text on a pane or on a soft fill | 6.85 | 6.53 | 6.59 | 7.02 |
| text on its filled control (accent, danger, selected, highlight) | 5.10 | 5.36 | 5.10 | 5.10 |

## Deviations (deliberate)

- No lens, no blur. The owner's direction for the farm is no `backdrop-filter`; the SVG displacement filter,
  the tone map and the 1.25 px gradient rim stay in `source/lens.css` for the phone app. A farm pane is the
  app's own "solid" and "frost" paths with the glass edge kept as box-shadows.
- The wall is calmer: sky and two glows only. The hard-edged sun, the signal rings, the silk folds and the
  lens ghosts are app art and stay in `board.html`. Glows are scaled until primary and secondary text hold
  4.5:1 anywhere on the bare wall: Tide x0.7; Ember x0.4 with its sky pulled 20% toward the canvas (the
  source sky ends in an orange that only tone-mapped glass could sit on); Nocturne and Daybreak unchanged.
- No coloured glow under the primary button or the bead: a neutral shadow and a lit top edge instead.
- The bead is flat accent, not a gradient. Device avatars are the farm's `Avatar` (round, tinted by name),
  not the app's sunken tiles. Rail items show icons only.
- The sheet is drawn at rest as a card in the page, not as a modal: no scrim, no slide.
- The logos (Bead and the two others) are the app's brand and were not made into components.

## Browser check, 2026-11-11

Headless Edge driven over the DevTools protocol with a real viewport override, on the built playground (`npm run build`
of this branch). Frames are in this folder (ignored by git): `verify-2026-11-11.png` (`lens-nocturne`, 390 px),
`verify-2026-11-11-router-sheet.png` (all eight recipes of 003 and 004), `verify-2026-11-11-mix-sheet.png`.

- `#router`, the four lens recipes at 360, 390 and 480 px, 2 dppx: the page cannot scroll sideways (scroll width equals
  client width), no text ends past the screen edge, no script error. On the sheet the panes hold over each wall and
  figures and labels read in all four palettes.
- Mixed with the older facets, ten combinations on `/`, `#board` and `#components` at 1280 px and again at 390 px
  (`glass` + `capsule` on violet, violet-night and cobalt-signal; `capsule` under `lifted`, `neumorphic` and `flat`; the
  four new palettes under those three depths): all render, no script error, none scrolls sideways at 390 px.
- Found: `/` (the dashboard) scrolls sideways at 1280 px in every combination tried on it (31 px with `comfortable`,
  118 px with `roomy`; "Add new board" ends past the edge). `#board` and `#components` do not. By the diff this is not
  from this harvest: on the dashboard it changes only a background, `capsule` changes only radii, and no density file
  changed. Measured later the same day (22:15): the default recipe and `violet` + `lifted` + `rounded` + `comfortable`
  overflow by the same 31 px at 1280 px (`roomy` by 113 px; `compact` and every density at 1440 px do not), so it
  predates this harvest. What passes the edge is `.ds-topbar__end` (701 to 1296 px) with the "Add new board" button.
  Left to do, as its own change: let the dashboard's top bar wrap or shed labels under about 1320 px.
- Found: at 390 px the playground's Mixer pill covers the third tab of the capsule `NavTabs`. Playground chrome only.
- A frame taken earlier the same day with a 414 px window showed the page cut off on the right. That was the capture
  (headless Edge does not lay out that narrow by window size alone); the frame was replaced.

## Not verified

The check above measured overflow and errors and looked at reduced sheets; nobody has yet compared the pages at full
size with the frames in this folder. The list below is the harvest's own, kept as written. On the day of the harvest
no browser or dev server could be started
on this laptop. Left to do, in a browser: `npm run dev`, open `/?recipe=lens-nocturne#router` and the three
other lens recipes beside the frames in this folder; then try `glass` and `capsule` in the Mixer against the
older palettes and depths, and the four new palettes under `lifted`, `neumorphic` and `flat`, on `/`, `#board`
and `#components`. Look first at: the translucent panes over each wall, the Mixer's palette row now that it
wraps, the capsule `NavTabs` at 390 px, the `SideRail` in solid glass.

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
