# 004 · Quiet: still-water glass (router app, direction B)

The quiet sibling of 003, for the same home-router app: near-neutral ink or porcelain, one slow turn of
colour on the wall, hairline panes, one accent per theme. Precision instead of effects.

- Origin: own work. Concept by Claude Fable 5.2 for the owner's router app, 2026-11-11. Concept only: it was
  not built into the app (skipped on the owner's word). Themes Ink, Porcelain, Ember, Celadon.
- Harvested: 2026-11-11, from the four theme blocks in `board.html` and the frames in this folder.
- State: split into facets and two component variants; it shares the playground page `#router` with 003.
  `tsc`, `npm run build` and the contrast figures below are done. NOT done: no browser has rendered any of it.
- Files here: `board.html`, `logo-sheet.html`, `logo-*.svg`, `contrast-*.json` (the concept's own contrast
  data); the PNG frames stay local (gitignored). The concept notes follow below.

## Measured (`tools/palette.py`, frames `frame-<n>-<theme>-home.png`, 780 x 1688)

The tool reports exact fills in steps of 4 to 8, so a match within that step counts as equal.

| what, crop | Ink | Porcelain | Ember | Celadon |
|---|---|---|---|---|
| largest share of the whole frame | `#0b1620` 15.9% | `#eaeaea` 21.9% | `#1f100b` 14.4% | `#d8e4dd` 23.8% |
| pane, `230,655,400,55` | `#0d1620` | `#f4f5f7` | `#26130d` | `#eaf2ef` to `#f5f8f6` |
| bare wall, low, `40,1300,300,150` | `#0a1622` | `#e8e9ea` | `#1e0e09` | `#d8e3dc` |
| accent label, `300,1005,180,60` | `#ecd09c` | `#1e3f9e` | `#f8cbb2` | `#125a45` |

| role | source token | shipped | why it differs |
|---|---|---|---|
| canvas, app, surface, sunken, text primary / secondary, accent, on-accent, success, danger, warn, soft fills, `border-subtle`, `status-online` | as in `board.html` | the same values | the measured accent labels match the tokens |
| `--ds-glass` (pane body) | `--ds-pane-fill`: `rgba(13,19,28,.78)` / white `.70` / `rgba(24,14,11,.78)` / white `.68` | `#0d131c` / `#ffffff` / `#180e0b` / `#ffffff` | the colour without its alpha; the depth facet sets one alpha, 76% |
| `--ds-text-muted` | `#8b95a3` / `#7a838f` / `#a08e84` / `#70807a` | `#8b95a3` / `#636c78` / `#a08e84` / `#5b6b65` | the two light ones gave 3.7 and 3.9 on the surface; the farm sets small captions in muted, so they were darkened to 4.6 or more on a pane |
| `--ds-bg-accent-subtle` | the active tab's fill, accent at `.08` (dark) / `.06` (light) | the same values | |
| `--ds-bg-accent-hover`, `-hover`, `-inverse`, `border-default`, `-dashed`, `-focus`, `bg-success` | none | derived from the accent, the text colours and `status-online` | roles the farm needs and the concept did not use |
| `--ds-status-attention`, `--ds-bg-highlight` | none | dark: `--ds-text-warn` `#f3c878`; light: the warn tint's own colour, `#be8014` / `#b47c14`. Highlight: the wall's colour on Ink `#62cad4` and Ember `#f48a48`, the attention amber on the light two | Quiet has one accent per theme, so the second tone is taken from what is already on screen |
| `--ds-light` | the hairline: white `.10` (Ink), `rgba(255,240,228,.10)` (Ember), white `.95` (light) | the same | |
| `--ds-shade` | black; `rgb(52,68,100)` (Porcelain), `rgb(36,78,62)` (Celadon) | the same colours at `.95` (dark), `.60` (light) | with the depth's 72% the far shadow is `.68` and `.43`; the source has `.70` and `.42` |
| `--ds-wall` | two gradients plus inline SVG rings | the two gradients, the turn of colour scaled | see Deviations |

## Facets contributed

- palette `ink`, `porcelain`, `ember-quiet`, `celadon`, each with every role of `violet.css`. The concept's
  theme "Ember" is `ember-quiet` here because 003 already holds an `ember`.
- depth `glass-still`: surfaces are the palette's `--ds-glass` at 76% inside a hairline rim, 1 px, or half a
  pixel at 2 dppx and up. An ordinary card casts nothing; a raised one gets the rim twice, a top light, shade
  pooled low and one long soft shadow (`0 22px 44px -22px`). Wells and controls are hairlines. The selected
  thing is an accent tint inside an accent hairline: no bead, no glow. The app frame is clear, as in `glass`.
- shape: reused `capsule` from 003. The geometry is the same: 26 px on 52 px buttons, 28 px on the 56 px bar,
  34 px on the 68 px tab bar, panes 24, hero 32, lines 16.
- type: reused `system`. density: reused `roomy` (48 px controls; the concept's buttons are 52 px, rows 54 px).
- New base token `--ds-weight-light: 300`, for the large figures.

Recipes: `quiet-ink`, `quiet-porcelain`, `quiet-ember` (palette `ember-quiet`), `quiet-celadon`
(palette + `glass-still` + `capsule` + `system` + `roomy`).

## Components

Nothing new. The page and every component come from 003; two variants were added:

| component | variant | reference block |
|---|---|---|
| `Button` | `surface`: the surface colour, the card edge, an accent label | Refresh (the "quiet" button) |
| `ReadoutGroup` | `figures="light"`: weight 300, 44 px, with medium labels and units | 5.8 MB/s, 0.6 MB/s |

Reused as they are: the capsule `NavTabs` and `SideRail` (the depth's rail roles give the tinted, hairlined
active tab), the capsule `TopBar`, `StatusBanner`, `KeyValueList`, `NotificationItem` with `leading`,
`Badge` warn, `Button` danger and danger-soft, `Card`.

Page: `playground/pages/Router.tsx` takes `look="quiet"` when a `quiet-*` recipe is active
(`/?recipe=quiet-ink#router`): light figures, and Refresh as a `surface` button.

## Contrast, computed from the token files

WCAG ratios; each is the lowest over every sample of the wall on a 390 x 844 and a 1440 x 900 grid.

| lowest ratio | Ink | Porcelain | Ember | Celadon |
|---|---|---|---|---|
| primary / secondary text on the bare wall | 7.13 / 4.98 | 9.50 / 4.62 | 6.62 / 4.73 | 8.93 / 4.55 |
| muted text on a pane (the lowest text on any surface) | 5.29 | 4.64 | 5.16 | 4.84 |
| any other text on a pane or on a soft fill | 6.73 | 5.48 | 6.52 | 4.86 |
| text on its filled control (accent, danger, selected, highlight) | 6.00 | 5.28 | 6.00 | 4.90 |

## Deviations (deliberate)

- No lens, no blur: the owner's direction for the farm is no `backdrop-filter`. The concept's glass (hero,
  bars, sheet: fills of `.40` to `.56` over a lens that bends and tone-maps the backdrop) cannot be read
  without one, so in the farm every surface is a pane, the concept's own "step down 2". The lens recipe and
  its two step-downs stay in `board.html`. The 0.5 px gradient rim is a plain hairline here.
- The wall is calmer than the concept's: the turn of colour is scaled until primary and secondary text hold
  4.5:1 anywhere on the bare wall (Ink x0.5, Porcelain x0.5, Ember x0.6, Celadon x0.65; at full strength
  secondary text falls to 1.9 to 3.4 on the brightest part). The engraved rings are SVG art and are left out.
- Elevation 3 casts down like elevation 2, only longer; the concept's sheet casts upward because it rises
  from the bottom edge.
- Devices are the device cards of 003 with a filled danger-soft Block button; the concept lists them in one
  pane with hairlines between and an outlined Block at the side.
- Sizes follow the farm's scale: the status line is 20 px (concept 24), rows 14 px (concept 15).
- Not carried over: `--ds-border-accent`, `-success`, `-danger`, `-warn`, `--ds-scrim`, `--ds-dot-ring`, the
  three `--ds-glass-fill` strengths. The logos (Arch, Gate, Pilot h) were not made into components.

## Browser check, 2026-11-11

Same run and method as `refs/003-lens-glass/notes.md` (headless Edge over the DevTools protocol, real viewport override,
built playground). Frames here (ignored by git): `verify-2026-11-11.png` (`quiet-ink`, 390 px) and
`verify-2026-11-11-mix-sheet.png`; the sheet of all eight recipes is `refs/003-lens-glass/verify-2026-11-11-router-sheet.png`.

- `#router`, the four quiet recipes at 360, 390 and 480 px, 2 dppx: the page cannot scroll sideways, no text ends past
  the screen edge, no script error. On the sheet: the figures are light in all four, Refresh is the `surface` button,
  the active tab is tinted, the panes hold over each wall.
- Mixed with the older facets, seven combinations on `/`, `#board` and `#components` at 1280 px and again at 390 px
  (`glass-still` + `capsule` on violet, violet-night and cobalt-signal; ink, porcelain, ember-quiet and celadon under
  `lifted`, `neumorphic` and `flat`): all render, no script error, none scrolls sideways at 390 px.
- Found: the dashboard `/` scrolls sideways at 1280 px in every combination tried on it. By the diff it is not from
  this harvest; the unmeasured baseline and the next step are in the 003 notes.
- Not judged: the half-pixel hairlines at 2 dppx (a reduced sheet cannot show them).

## Not verified

The check above measured overflow and errors and looked at reduced sheets; nobody has yet compared the pages at full
size with the frames in this folder. The list below is the harvest's own, kept as written. On the day of the harvest
no browser or dev server could be started
on this laptop. Left to do, in a browser: `npm run dev`, open `/?recipe=quiet-ink#router` and the three other
quiet recipes beside the frames in this folder; then try `glass-still` in the Mixer against the older palettes
and the four new palettes under `lifted`, `neumorphic` and `flat`, on `/`, `#board` and `#components`. Look
first at: the half-pixel hairlines at 2 dppx, light figures in a face with no 300 cut (Urbanist, Manrope), the
tinted active tab, panes at 76% over each wall.

---

# Quiet: liquid glass for Home router (concept B)
Still water: one slow turn of colour and a few engraved rings behind; ink or porcelain glass in front.
The glass shows by its edge: a hairline rim, a clear band that bends what is behind it, a frosted tinted centre for text.
One accent per theme: the active tab, action labels, the light in the logo. Precision, not effects.
## Theme family (four palette facets + a new depth facet "glass"; shape rounded, type system)
| --ds role | Ink | Porcelain | Ember | Celadon |
|---|---|---|---|---|
| bg-canvas | #06080c | #f3f1ec | #0b0706 | #e9eeea |
| bg-surface (solid fallback) | #121923 | #fbfaf7 | #1d1310 | #f6f8f5 |
| text-primary, -secondary | #f2f1ed #c5ccd6 | #131922 #434d5a | #f6f0ea #d9cbc2 | #101b17 #3c4d45 |
| bg-accent, text-accent | #e6c48a #ecd09d | #1e3f9e, same | #f2b190 #f8cbb2 | #125a45, same |
| text-danger, -success, -warn | #ffa39c #8bdbb2 #f3c878 | #a52437 #12613f #6e4100 | #ffa197 #93d8ad #f3c878 | #a52838 #156a47 #754a00 |
| glass-fill, -bar, -strong | rgba(11,16,24, .40 .54 .56) | white .44 .62 .72 | rgba(22,12,10, .40 .54 .56) | white .44 .62 .72 |
| pane-fill | rgba(13,19,28,.78) | white .70 | rgba(24,14,11,.78) | white .68 |
Each theme also sets --ds-wall (two gradients + inline SVG rings), rim, edge, shadow and scrim roles: see board.html.
Auto pairs Porcelain (day) with Ink (night). Recipes: quiet-ink, quiet-porcelain, quiet-ember, quiet-celadon.
## Glass recipe
- Fill by surface: hero = glass-fill; top bar and tab bar = glass-fill-bar; sheet = glass-fill-strong.
- Lens: `backdrop-filter: url(#lens-...)`, one SVG filter per surface (text in board.html, maker in gen/ui.py): the
  element's rounded rectangle as alpha (floods; corner discs are blurred seeds cut at a threshold), blurred to a bevel
  (4.5 px bars, 6 px others), two feDiffuseLighting passes as an x/y map, feDisplacementMap scale 22 (bars) or 30.
- Centre only: blur 12 (bars), 13 (hero), 18 (sheet); saturate 1.5; tone: dark hero x.72, dark bars x.50,
  light hero .80x+.20, light bars .40x+.60. The outer 3 to 10 px stays clear, gain 1.14 (dark) or .96 (light).
- Step down 1 (no SVG filter): `blur(14px) saturate(1.5) brightness(.72)`; bars `brightness(.5)`;
  light: `contrast(.667) brightness(1.2)`; bars `contrast(.25) brightness(1.6)`. Step down 2: bg-surface, no filter.
- Rim: 0.5 px ring (1 px below 2dppx), gradient 145deg, white .62 / .16 / .05 / .26, cut out with mask-composite.
- Inner: `inset 0 1px 0 rgba(255,255,255,.10), inset 0 -10px 16px -14px rgba(0,0,0,.42)`.
- Shadow: `0 22px 44px -22px rgba(0,0,0,.70), 0 2px 6px rgba(0,0,0,.28)`; sheet `0 -18px 60px -10px rgba(0,0,0,.60)`.
- Pane (not glass): pane-fill + `inset 0 0 0 .5px rgba(255,255,255,.10)`. Text stays 14 px or more inside a glass edge.
## Where glass is used: top bar, tab bar, one hero (Home: state + line speed in one surface), the sheet. Most at once: 3
Not glass: lists, cards, buttons, fields, anything inside glass (no nesting). No blurred surface moves: the sheet
rises solid and turns to glass when it stops; only the tab pill and press states animate.
## Contrast, measured on captures (worst pixel of the text zone; each surface at 39 places on each wallpaper)
| surface: text | Ink | Porcelain | Ember | Celadon |
|---|---|---|---|---|
| hero glass: primary, secondary | 7.2, 5.0 | 11.0, 5.3 | 7.8, 5.6 | 12.1, 6.1 |
| bars: secondary, active tab | 7.6, 7.0 | 7.0, 6.9 | 8.4, 7.5 | 7.7, 6.4 |
| bars, accent button beneath | 6.0, 5.5 | 5.9, 5.9 | 6.6, 6.0 | 6.4, 5.3 |
| bars, pure white (dark) or black (light) beneath | 5.0, 4.6 | 5.2, 5.2 | 5.2, 4.8 | 5.5, 4.6 |
| sheet: secondary, warning tag | 8.8, 7.6 | 6.1, 5.6 | 9.4, 7.8 | 6.6, 5.0 |
| pane: secondary, accent, danger | 7.6, 8.2, 6.4 | 6.0, 6.5, 5.0 | 8.9, 9.5, 7.2 | 6.3, 5.7, 5.0 |
Lowest in normal use: 4.67 (Celadon, success text on a pane). Lowest of all: 4.64 (Celadon, active tab, black beneath).
Step down 1: equal or higher everywhere. Solid fallback: 6.6 or more. Filled buttons: 6.0 to 11.0. Data: contrast-*.json.
## Verified in the capture browser (Edge 157.0.4341.42 headless, Windows, 2x)
- `backdrop-filter: url(#id)` renders, also from an external stylesheet; `blur()`, `saturate()`, `brightness()` render.
- feFlood, feGaussianBlur, feDiffuseLighting, feDisplacementMap, feComponentTransfer, feComposite work inside it.
- feImage with an in-document reference does not render there, so the shape is built from floods.
- A primitive with no x/y/width/height covers only its inputs; a transparent map shifts by half the scale. Fixed.
- This laptop reports prefers-reduced-transparency: the solid fallback showed first. The board forces glass by a class.
- Not verified: the phone itself (Chrome on Android), frame rate while content scrolls under a bar, Firefox, Safari.
## For the builder
- The CSP can stay: filters and wallpapers are inline SVG in index.html, rules in app.css. No inline style (the hidden
  svg gets a class), no data: image, no feImage.
- app.js sizes each filter's floods from getBoundingClientRect on load and resize (setAttribute passes the CSP).
- theme.js: themes ink, porcelain, ember, celadon, auto; class "lens" only on Chromium; theme-color = bg-canvas.
- Replace the swirl, the wave rail and the three accents; change the "no backdrop-filter" test; redraw the icon PNGs.
- Farm: four palettes, depth/glass.css, four recipes. Profile on the phone: if a bar drops frames, bars use step down 1.
## Weakest
The lens is 22 to 25 filter steps (4 blurs) per surface and unproven on the phone. Ink is so quiet that its glass
can pass for dark panels. The sheet shows little glass over a dark screen. Only Home is drawn in three of four themes.
