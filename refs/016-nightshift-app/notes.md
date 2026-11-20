# 016 · Nightshift app screens (the owner's approved app look)

Harvested 2026-11-20 for the kit `kits/map-lens` (recipes `map-lens`, `map-lens-night`), when the owner asked for "the stuff from Nightshift designs" in the blend. Ref 007 held only Nightshift's system diagram; this is the app itself.

Own work. Sources: `D:\NightShift\main\ns_dashboard\ui\src\styles.css` (the `--ds-*` block), `shell/SideTab.tsx` (rail geometry), `components/ref12/PageBackdrop.tsx`, and the page screenshots in `D:\NightShift\refs` (`pages-queue-v3-1366x768-{dark,light}.png`, `pages-results-1366x768-dark.png`; copies here stay local, gitignored).

## Measured (`tools/palette.py` on the queue screenshots)

| what | dark | light |
|---|---|---|
| largest shares | `#1b1b36` 34.6% (cards), `#13142c` 15.8%, `#1f213c` 14.8% | `#e3e1e9` 28.5% (canvas under the wash), `#ffffff` 26.5% (cards) |
| rail | `#3f3c7a` 8.4% | `#645baa` 4.5% at the top, `#272b58` 4.9% at the foot |
| tokens (styles.css) | canvas `#0b0b1c`, app `#12122a`, surface `#1b1b36`, sunken `#23234a`, media `#0b0b1c` | canvas `#e7e7f1`, ink `#15153b`, accent `#7466ee` |

Geometry read from source: the rail cap is `M0 0 C0 36 22 48 50 58 C80 68 100 84 100 120 L0 120 Z` in a 100 by 120 box (1.2 x the rail width, never stretched; the Planify wave of ref 001 with its control points pulled in about 35%); the body between the caps is straight. Cards radius 24, shadow-1 `0 1px 2px` + `0 4px 14px -4px`, shadow-3 `0 24px 48px -14px`. Canvas: a swirl image under a wash, strongest top left.

## Taken (all in `kits/map-lens`)

- The wave rail: the same cap path, drawn as a CSS mask so its colour is a token; the current page is a white tile. Text links instead of icons, so the rail is 150px and the list overlaps each cap by 36%, not 58%.
- Cards straight on the canvas, no app frame, no `backdrop-filter`; a hairline swirl on the canvas (redrawn as six rings and five waves, a mask over a token colour).
- The night: canvas `#0b0b1c` and surface `#1b1b36` are the dark theme of `map-lens-night`; ink `#15153b` is the light theme's text.
- The lifted shadow pair, the status capsule ("Idle"), the segmented control with one filled segment (the tabs), step discs with an outline ring (numbered lists), the media plate that stays dark in the light theme (code blocks).
- Type: Urbanist for display with Geist behind it (facet `urbanist-geist`).

## Left

- The violet accent `#7466ee` and the violet rail gradient: on the map colour means engine identity, and violet sits between E2 blue and E4 magenta. The rail is deep indigo `#2b2e63` to `#181c40`, the selected thing is an ink bead.
- Rings, countdown chips, illustrations, the watermarked `background-swirl.jpg` (never shipped).
