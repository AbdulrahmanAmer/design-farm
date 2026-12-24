# 018 · Pet tracker: grey canvas, sky-blue hero, map and lost mode

Harvested 2026-12-14. Origin: shot supplied by the owner; author unknown. The image is kept locally (gitignored), not redistributed.

## Measured

`farm_measure_image` on the whole frame (three phones on a grey backdrop) and on crops of filled shapes:

| what | crop | value |
|---|---|---|
| character | whole frame | tone 0.843, contrast_span 0.365, accent_share 0.057, accent_hues 2, quiet 0.182 |
| primary button "Start tracking" | 650,945,150,35 | #0761e4 (83%), #2d84f1 |
| alarm button "Activate Lost Mode" | 1110,935,220,35 | #f5214c (81%), #ec4669 |
| backdrop | 20,20,40,1000 | #b7b7b7 |
| phone canvas, cards | whole frame | #e3e3e2, #f3f3f2, white cards |
| map | 90,560,340,120 | #e6e4de ground, #b5d49d parks, #527872 water |

What works: one saturated action blue per screen; red exists only for the emergency; the pet is the hero with live status chips (online, battery) on it; readouts as a large figure with a small unit (8h 42m, 3.2 km).

### Token harvest (job 3, steps 2 and 3, 2026-12-14)

Method: the home screen (left phone) was rebuilt by the screenshot-to-code method as `rebuild/screen.html` and
`rebuild/screen.css`; every value in it is a custom property that names its crop; the facets below are those
properties set on the farm's roles. Scale: the phone frame traces to 423 x 916 px, which is 390 x 844 pt at x1.0846.

Calibration of `bench trace`: on drawn shapes with known corners it reports about 0.74 of the true radius (29 reads
22, 38 reads 27, a 57 px circle reads 19, a 58 px capsule reads 22). Every radius below is trace / 0.74 / 1.0846.

Colour (`farm measure_image --image refs/018-pet-tracker-sky/reference.jpg --crop … --colors n`):

| what | crop | value | role |
|---|---|---|---|
| ground of the app | 62,715,20,12 | #e3e3e5 (90%) | `--ds-bg-app` |
| card | 150,800,60,20 | #ffffff (78%) | `--ds-bg-surface` |
| icon tile in a card | 104,480,8,8 and 100,800,8,6 | #f3f3f3, #f2f6f8 | `--ds-bg-sunken` |
| status chip on the photo | 148,278,22,6 | #f2f9fd | not a role (white at about 90% on the sky) |
| ink: card title, figure | 158,478,96,18 and 94,840,84,26 | ink role #000000; clusters #1b1b1b, #2c2c2c | `--ds-text-primary`, `--ds-ink` #0b0b0c |
| second ink: card sub line | 158,502,108,14 | #a2a2a2 | see Deviations |
| third ink: "Updated", "View all", "82% of goal" | 384,474,56,14; 405,735,56,16; 94,871,74,14 | #9b9b9b, #969698, #a1a1a0 | see Deviations |
| active tab | 200,950,28,10 | #046afb, #0466f9 | `--ds-status-new` (the button's #0761e4 is the accent) |
| online dot | 115,283,6,6 | #3169b0 | `--ds-status-online` |
| bell badge | 442,170,10,8 | #2471cf | not a role |
| hero sky | 190,260,120,60 | #84c1de (44%), #a2d6ed, #ebfafd | `--ds-bg-highlight` #a2d6ed |
| goal bar | 96,896,146,10 | #c6e286 to #a7458c (green, yellow, magenta) | not a role (a three-hue meter) |
| activity bars | 370,880,72,26 | #b5d3f5 over #a386ec | not a role |

Radius and size (`bench trace refs/018-pet-tracker-sky/reference.jpg --crop … --color … --json`):

| what | crop, colour | box (px) | trace r (px) | true r (pt) | role |
|---|---|---|---|---|---|
| phone frame | 30,80,480,980 light | 423 x 916 | 48 | 60 | not the app |
| location card | 66,440,404,280 #ffffff tol 14 | 380 x 257 | 29 | 36 | `--ds-radius-xl` 36 |
| summary cards | 68,762,204,174 and 266,762,204,174 #ffffff tol 14 | 183 x 151 | 24 | 30 | `--ds-radius-lg` 30 |
| active tab | 126,938,112,64 #0761e4 tol 60 | 104 x 54 | 19 | 24 of 25 (capsule) | `--ds-radius-md` 26 |
| primary button | 590,925,325,82 #0761e4 tol 60 | 296 x 58 | 19 | 24 of 27 (capsule) | `--ds-radius-md` 26 |
| alarm button | 1036,915,400,82 #f5214c tol 60 | 372 x 58 | 19 to 24 | capsule | `--ds-radius-md` 26 |
| status chip | 92,260,90,52 #ffffff tol 20 | 73 x 38 | 12 to 14 | capsule | `--ds-radius-md` |
| round buttons | 326,162,70,70 and 394,162,70,70 #ffffff tol 14 | 57 x 57 | 19 to 22 | circle, 53 pt | control height |
| icon tiles | 92,468,64,60 and 88,782,52,52 #f3f3f2 tol 10 | 52 x 50; 38 x 38 | 19; 14 | circles, 48 and 35 pt | pill |

The same corners by a second method (`corner.py`: the diagonal from the box corner to the fill, r = steps / 0.2929;
on drawn shapes it reads 1 px low): location card 39 to 40 px, summary cards 31 to 32 px, primary button 26.5 px,
active tab 26 px, alarm button 26 px, phone frame 67 px. They agree with the corrected trace within 1 px. At a first
look the rebuilt cards seemed rounder than the reference's; both methods say they are not.

Traces that did not close (no number taken from them): the hero card (a photograph, `#8cc8ea` tol 90), the map
in the card, the battery chip, the checklist card and the stat tile of the other phones. The hero card's corner is
set equal to the location card's by eye; the map's 20 pt is by eye.

Shadow (Pillow line profiles, `prof.py line`; no farm tool reads a shadow):

| where | line | reading |
|---|---|---|
| under the location card | 268,700 to 268,726 | #ffffff, one blended pixel, then #e3e3e5: no shadow, no hairline |
| beside a summary card | 254,850 to 274,850 | #ffffff, then #e3e3e3 at once: none |
| under the floating tab bar | 300,994 to 300,1012 | #e5e5e5, #e0e0e0, #e1e1e1 for 6 px against #e3e3e5: a shade of about 1% |
| round the two action buttons | trace palette of 590,925,325,82: #f5f8fc 7% | a ring of light about 3 px wide, no shadow |

The brief's "soft wide shadows" (by eye) does not hold: the cards have none.

Type (zoomed crops against a specimen of Outfit and Urbanist drawn with Pillow):

| what | reading |
|---|---|
| face | wide geometric sans, one-storey a and g, medium weight for titles. Nearest Google font: Outfit (`family=Outfit:wght@400;500;600;700`, HTTP 200). Sure of the class, not of the face: the original is probably a commercial one |
| sizes at 390 pt | hero name 31, figure 25 with a 14 unit, section title 20, greeting 19, card title 16.5, body 14, label 12.5, chip 10.5 |
| weights | 500 for names, titles and figures; 400 for sub lines |

Spacing at 390 pt: gutter 20 (22 px), card to card 17 and 12, card padding 18 and 15, controls 53 (round buttons,
action buttons) and 50 (tab), status chips 35 high.

### Rebuild (image to code, 2 rounds)

`rebuild/screen.html` and `rebuild/screen.css`, rendered with `farm render --widths 390 --height 844` and set
against the phone cut from the reference (`rebuild/ref-phone.png`, 56,106,423,916) with `farm compare` and
`farm compare_sheet` (`rebuild-compare-round-2.png`, local).

| round | verdict | structure | edges_sim | ink_sim | accent | hue_gap | surface | pixel_diff |
|---|---|---|---|---|---|---|---|---|
| 1 | COPY | 0.019 | 0.981 | 0.975 | 0.008 | 0.2 | 0.003 | 0.023 |
| 2 | COPY | 0.020 | 0.980 | 0.975 | 0.007 | 0.2 | 0.003 | 0.023 |

Round 1 found: tab icons too small; nothing else that a token would change. Round 2 enlarged them. Left: the light
edge round the hero card, the label weights a shade heavier in Outfit than in the reference's face, icons drawn anew.

The numbers flatter the rebuild: the hero (with its chips and the name), the map and the avatar are cut from the
reference itself, and they are about a third of the screen. The cards, the type below the hero, the tab bar, the
radii and the spacing are the rebuild's own.

### Tools and calls

- `farm measure_image`: 25 crops (the colour table above lists each crop that gave a value); `bench trace … --json`: 21 crops (the radius table; the ones that did not close are named). Both were run in batches from spec files (s018.json, c018.json) kept in the session's scratch folder, not in the farm.
- `bench trace` on 13 drawn shapes for the calibration; Pillow (`measure/`'s library) for line profiles, the diagonal corner check, the zoomed type crops and the crops in `rebuild/assets`.
- `farm list` and `farm get` for every axis (reuse or new), `farm search` and `farm get` for the new ids, `farm contrast --file` on the palette, a role check of every staged file against `palette/violet`, `depth/lifted` and `shape/rounded` (all complete; the check was seen to fail on a file with one role taken out).
- `farm render` twice, `farm compare` on both rounds, `farm compare_sheet` once. `farm slop_audit` on `rebuild/`: 11 findings (heavy): one weight above 600 in the font files, the three-hue meter, values off the 4 px grid. Not fixed: the rebuild keeps the reference's own values and words; the audit reads on the blend, not on a copy.
- The rebuild loads Outfit from `rebuild/fonts` (OFL files fetched from Google Fonts for this purpose; the page itself makes no network call). `rebuild/` carries its own `.gitignore` (`*`): the farm's rule `refs/*/*.png` does not reach into it, and it holds crops of the reference.

## Reused

- density `comfortable` (x1): gutter 20 = `--ds-space-5`, gaps 12 and 16 = `--ds-space-3` and `-4`. The controls are
  taller than the scale gives (53 pt against 40); that is a matter for the components, not for the grid.

## Added

Registered in `tokens/facets/`:

- `palette/tracker-sky` (`tracker-sky.css`, 43 roles). `farm contrast --file`: ok true, worst `--ds-text-accent` on `--ds-bg-app` 5.36:1.
- `depth/tonal` (`tonal.css`, the 20 roles of `lifted`): no card shadow, a 3 px ring of light on the action, the rail as a white capsule with an accent pill.
- `shape/cushion` (`cushion.css`): 8 / 14 / 26 / 30 / 36 / 44. `soft` has 14 on controls and 22 / 32 / 40; `capsule` has 26 on controls and 16 / 24 / 32.
- `type/outfit` (`outfit.css`), `fonts`: `family=Outfit:wght@400;500;600;700`.

Ids checked free with `farm get` (`ok: false` for each); `farm search --query "tonal whisper cushion outfit exo"`: no hit.

## Deviations

- `--ds-text-secondary` #56565b and `--ds-text-muted` #6a6a70 are darker than the reference's #a2a2a2 and #969698,
  which hold 2.5:1 on white. The reference's greys are in the rebuild's `--ink-2` and `--ink-3`.
- `--ds-bg-danger` is #e3173f, not the measured #f5214c: white on the measured red is 4.0:1 (own arithmetic; `farm
  contrast` has no pair for the danger fill), on #e3173f it is 4.7:1.
- `--ds-text-accent` is #0553c6 so that a link holds 4.5:1 on the grey ground; the fill keeps the measured #0761e4.
- `--ds-bg-canvas` #d5d5d9 is designed: the reference's backdrop (#b7b7b7) is the presentation, not the app.
- Success, warn, the soft grounds, hover, the borders and `--ds-status-attention` are designed to sit with the
  measured values, not measured: the screen shows none of them.
- `depth/tonal` level 1 keeps a hairline at 4% of the shade that the reference does not have, so that a card
  survives on a palette whose surface equals its ground. Levels 3 and frame are designed.
- The goal bar's three hues and the lilac activity bars have no role; they are in the rebuild only.

## Not done

- Not rendered against other palettes and depths.
- Steps 5 to 7 of the harvest: no components, no page from library components, no language. The rebuild here is a
  static screen written to read the tokens off, with the photograph, the map and the avatar cut from the reference.
- The hero card is a crop of the reference, so its chips and the name "Tilda" are pixels, not rebuilt type.
- No dark partner.
