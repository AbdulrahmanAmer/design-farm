# 019 · Pet care: deep teal and orange on cream, blob hero

Harvested 2026-12-14. Origin: shot supplied by the owner; author unknown. The image is kept locally (gitignored), not redistributed.

## Measured

| what | crop | value |
|---|---|---|
| character | whole frame | tone 0.854, contrast_span 0.423, accent_share 0.227, accent_hues 2 (hue 63 and 175), quiet 0.349 |
| tab bar | 520,755,150,40 | #1b7f71 (91%) |
| "Join now" button | 470,340,70,25 | #e98e0e, #f0a62b |
| ground | 440,200,320,60 | #f6ecd9, #f9f4e8 |
| detail chips | 900,550,90,40 | #218476, #42a295 |

What works: pets cut out of their photos; a two-tone brand (one deep, one warm); bold rounded type. The accent share (0.23) is far louder than 018 and 020.

### Token harvest (job 3, steps 2 and 3, 2026-12-14)

Method: the home screen (middle phone, the only upright one) was rebuilt by the screenshot-to-code method as
`rebuild/screen.html` and `rebuild/screen.css`; every value in it is a custom property that names its crop; the
facets below are those properties set on the farm's roles. Scale: the tab bar spans the phone and traces to 334 px,
which is 390 pt at x0.8564.

Calibration of `bench trace`: it reports about 0.74 of a true radius (see 018's notes). Every radius below is
trace / 0.74 / 0.8564.

Colour (`farm measure_image --image refs/019-pet-care-teal-orange/reference.jpg --crop … --colors n`):

| what | crop | value | role |
|---|---|---|---|
| ground, top to bottom | 520,120,100,10; 620,408,60,12; 520,726,200,8 | #f7eddb, #f7f1e4, #f7f3e9 | `--ds-wall` (the gradient), `--ds-bg-app` #f7efe0 |
| card, chip | 462,708,120,8; 572,444,30,5 | #ffffff, #fefffe | `--ds-bg-surface` |
| teal: tab bar, avatar ring | 520,755,150,40; 455,150,5,20 | #1b7f71, #187e6e | `--ds-bg-accent` |
| teal banner, left to right | 455,290,10,40; 722,280,22,20 | #197a6b to #3a8c6c | not a role (a two-stop banner) |
| orange: active chip, button, active tab | 498,444,24,5; 270,770,60,30; 470,765,6,18 | #fa9006, #fb9a05 to #f99303, #f19414 | `--ds-bg-highlight`, `--ds-promo-cta-bg`, `--ds-status-attention` #fa9006 |
| ink: heading, section title | 452,208,140,26; 452,408,80,18 | ink role #101008, #141008 | `--ds-text-primary`, `--ds-ink` #14120c |
| second ink: subtitle | 452,240,196,16 | ink role #40382c, cluster #a29d92 | `--ds-text-secondary` #5a554a |
| third ink: pet location | 478,699,44,10 | #999999 | see Deviations |
| inactive tab icons | 552,765,18,18 | #88d0c7 on #247267 | not a role |
| photo tiles | 465,548,20,20; 642,548,20,20 | #fdc8a8, #fdd99b | not a role (one tint per pet) |
| heart | 578,560,14,12 | #ec672e | not a role |

The first table's "Join now" value (#e98e0e) is the orange blended with its white label; the unlabelled fills read
#fa9006.

Radius and size (`bench trace refs/019-pet-care-teal-orange/reference.jpg --crop … --color … --json`):

| what | crop, colour | box (px) | trace r (px) | true r (pt) | role |
|---|---|---|---|---|---|
| tab bar | 420,732,360,90 #1b7f71 tol 60 | 334 x 70 | 14 top, 19 bottom | 22 top, 30 bottom (the frame) | `--ds-radius-xl` 24, `-2xl` 32 |
| banner | 443,264,316,132 #1b7f71 tol 80 | 298 x 115 | 14 | 22 | `--ds-radius-xl` 24 |
| pet card | 443,524,180,204 #ffffff tol 12 | 163 x 188 | 14 to 17 | 22 to 27 | `--ds-radius-xl` 24 |
| photo tile | 453,535,160,140 #fbc7a6 tol 40 | 146 x 125 | 10 | 16 | `--ds-radius-lg` 16 |
| category chip | 445,434,90,54 #e98e0e tol 70; 531,434,84,54 #ffffff tol 14 | 76 x 40; 72 x 40 | 14 | capsule (47 pt high) | `--ds-radius-md` 26 |
| "Join now" | 460,332,94,46 #e98e0e tol 70 | 74 x 30 | 10 to 14 | capsule (35 pt high) | `--ds-radius-md` |
| round buttons, active tab | 640,132,60,56 #ffffff; 698,132,60,56 and 452,746,60,58 #e98e0e tol 70 | 45 to 46; 44 | 14 to 19 | circles, 53 and 51 pt | pill |
| heart | 560,546,44,42 #ffffff tol 14 | 30 x 30 | 10 to 12 | circle, 35 pt | pill |

Traces that did not close: the avatar (a photograph) and the little picture inside the "Dog" chip.

Shadow (Pillow line profiles):

| where | line | reading |
|---|---|---|
| under a pet card | 530,714 to 530,738 | #f4f0e5, #f5f1e6 against #f6f2e7: 2 to 3 levels for 4 px |
| under a white chip | 573,474 to 573,494 | #f2e8dc against #f8eddb: 6 levels for 2 px |
| above the tab bar | 690,726 to 690,746 | the ground, then the teal at once: none |

A tight, faint shade under white pieces; colour does the separating. By eye on the comparison sheet (not measured):
the orange pieces ("Join now", the active chip, the active tab) carry a soft glow of their own colour beneath them.

Corners by a second method (`corner.py`: the diagonal from the box corner to the fill, r = steps / 0.2929; on drawn
shapes it reads 1 px low): pet card 18 to 19 px, banner 19 px, tab bar 20 px, photo tile 11.5 px. They agree with the
corrected trace within 2 px; the photo tile comes out at 14 to 16 pt.

### Rebuild (image to code, 2 rounds)

`rebuild/screen.html` and `rebuild/screen.css`, rendered with `farm render --widths 390 --height 844` and set
against the phone cut from the reference (`rebuild/ref-phone.png`, 433,89,334,723) with `farm compare` and
`farm compare_sheet` (`rebuild-compare-round-2.png`, local).

| round | verdict | structure | edges_sim | ink_sim | accent | hue_gap | surface | pixel_diff |
|---|---|---|---|---|---|---|---|---|
| 1 | COPY | 0.008 | 0.939 | 0.992 | 0.042 | 2.1 | 0.018 | 0.039 |
| 2 | COPY | 0.007 | 0.958 | 0.993 | 0.042 | 2.2 | 0.019 | 0.039 |

Round 1 found: every line of type 2 to 4 pt too small (sizes guessed from an em width that Exo 2 does not have), the
dog's picture showing its cut edge, tab icons too small. Round 2 fixed those. Left: the orange glow under the orange
pieces, the lighter teal at the right of the tab bar, the price in a paler gold (#d0a460 in the crop) than the
orange it is set in, the warm glow at the top of the ground, icons drawn anew.

The numbers flatter the rebuild: the pets, the avatar and the chip pictures are cut from the reference itself. The
type, the fills, the radii and the spacing are the rebuild's own.

Type (zoomed crops against a specimen of Exo 2 drawn with Pillow):

| what | reading |
|---|---|
| face | a squared technical sans with soft corners, an l with a foot, a one-storey g. Google font: Exo 2 (`family=Exo+2:wght@400;500;600;700`, HTTP 200). Fairly sure: the l, t, g and the figures agree; Exo (the first cut) is not ruled out |
| sizes at 390 pt | greeting 30, banner title 23, price 21.5, section title 18.5, body 16.5, banner sub line 14.5, pet name 14.5, chip 14, meta 9.5 (each from the width of its line in the reference; round 1 of the rebuild had them 2 to 4 pt too small) |
| weights | 600 for headings, 700 for the price, 500 for labels, 400 for running text |

Spacing at 390 pt: gutter 21 (18 px), cards 15 apart, chips 10 apart, card padding 9, banner padding 21, round
controls 53, chips 47 high, tab bar 82.

### Tools and calls

- `farm measure_image`: 25 crops (the colour table above lists each crop that gave a value); `bench trace … --json`: 13 crops (the radius table; the ones that did not close are named). Both were run in batches from spec files (s019.json, c019.json) kept in the session's scratch folder, not in the farm.
- `bench trace` on 13 drawn shapes for the calibration; Pillow (`measure/`'s library) for line profiles, the diagonal corner check, the zoomed type crops and the crops in `rebuild/assets`.
- `farm list` and `farm get` for every axis (reuse or new), `farm search` and `farm get` for the new ids, `farm contrast --file` on the palette, a role check of every staged file against `palette/violet`, `depth/lifted` and `shape/rounded` (all complete; the check was seen to fail on a file with one role taken out).
- `farm render` twice, `farm compare` on both rounds, `farm compare_sheet` once. `farm slop_audit` on `rebuild/`: 16 findings (heavy): a greeting headline, three exclamation marks, values off the 4 px grid. Not fixed: the rebuild keeps the reference's own values and words; the audit reads on the blend, not on a copy.
- The rebuild loads Exo 2 from `rebuild/fonts` (OFL files fetched from Google Fonts for this purpose; the page itself makes no network call). `rebuild/` carries its own `.gitignore` (`*`): the farm's rule `refs/*/*.png` does not reach into it, and it holds crops of the reference.

## Reused

- depth `lifted`: its level 1 (1 px at 6% and 14 px at 10% of the shade) is the faint, tight shade measured under the
  cards and chips, its `--ds-shadow-accent` is a glow in the action's own colour (seen under the orange pieces), and
  its rail is the accent with white marks, which is this tab bar. Levels 2 and 3 are stronger than anything in the
  frame.
- shape `capsule` (8 / 14 / 26 / 16 / 24 / 32): controls are capsules, photo tiles 16, cards 22 to 27, the frame 30.
- density `comfortable` (x1): gutter 21, gaps 10 and 15.

## Added

Registered in `tokens/facets/`:

- `palette/pawcare-teal` (`pawcare-teal.css`, 43 roles and `--ds-wall`). `farm contrast --file`: ok true, worst `--ds-text-on-accent` on `--ds-bg-accent` 4.86:1.
- `type/exo` (`exo.css`), `fonts`: `family=Exo+2:wght@400;500;600;700`.

Ids checked free with `farm get`.

## Deviations

- The teal is the accent and the orange the highlight, though the orange is the reference's button colour: white on
  #fa9006 is 2.2:1, so an orange fill takes the ink (`--ds-text-on-highlight`, `--ds-promo-cta-fg` #14120c), and the
  roles that must carry white (`--ds-bg-accent`, the rail) are teal. The reference sets white on orange.
- `--ds-text-muted` #6f695d is darker than the measured #999999 (2.8:1 on white). `--ds-text-accent` #17705f and
  `--ds-text-warn` #8a5300 are the teal and the orange taken dark enough to be read as text on cream.
- `--ds-bg-canvas`, sunken, hover, the borders, success, danger and the soft grounds are designed.
- The banner's two-stop teal, the photo tints (peach, honey) and the heart's red-orange have no role.

## Not done

- Not rendered against other palettes and depths.
- Steps 5 to 7 of the harvest: no components, no page from library components, no language. The rebuild is a static
  screen written to read the tokens off; the pets and the avatar are cut from the reference.
- The two rotated phones were only sampled for colour (`get started` button, detail chips), not traced.
- No dark partner.
