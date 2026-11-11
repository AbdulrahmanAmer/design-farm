# 004-quiet-glass: Quiet: still-water glass (router app, direction B)

- Origin: original concept made for the owner's router phone app by Claude Fable 5.2 on 2026-11-11. Own work, not a third-party reference.
- State: Concept only. Not built into the app (skipped on the owner's word, 2026-11-11): themes Ink, Porcelain, Ember, Celadon; logo marks Arch, Gate, Pilot h.
- Banked: 2026-11-11, mechanically (files and notes only). NOT harvested into facets or components yet: no palette, depth or component here has been split out or checked in the Mixer.
- Files here: board.html, board.png, contrast-lens.json, contrast-step-down.json, fallback-1-ink-home-blur-only.png, fallback-2-ink-home-reduced-transparency.png, frame-1-ink-home.png, frame-2-ink-devices.png, frame-3-ink-sheet.png, frame-4-porcelain-home.png, frame-5-ember-home.png, frame-6-celadon-home.png, logo-1-mono.svg, logo-1.svg, logo-2-mono.svg, logo-2.svg, logo-3-mono.svg, logo-3.svg, logo-sheet.html, logo-sheet.png.
- To harvest later: follow .claude/skills/harvest/SKILL.md; start from the theme token blocks in board.html.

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
