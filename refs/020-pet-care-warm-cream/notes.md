# 020 · Pet care: warm cream, caramel actions, pastel icon tiles

Harvested 2026-12-14. Origin: shot supplied by the owner; author unknown. The image is kept locally (gitignored), not redistributed.

## Measured

| what | crop | value |
|---|---|---|
| character | whole frame | tone 0.928, contrast_span 0.273, accent_share 0.046, accent_hues 1 (hue 60), quiet 0.315 |
| "Book an Appointment" button | 1050,905,150,35 | #ae7e56 (80%), #be936d |
| ground | whole frame | #f8f4f1, #f0e8e1 |
| icon tiles | 120,540,340,60 | pastel tints #cdedec, #f8ead0 and others, one hue per tile |

What works: the calmest of the three: one accent at under 5% of the pixels; a handwritten note as the single human touch; countdown chips whose colour rises as the date nears ("In 1 day" warm, "In 24 days" calm); a row of pet avatars with a ring on the selected one.

### Token harvest (job 3, steps 2 and 3, 2026-12-14)

Method: the "My Pets" screen (middle phone) was rebuilt by the screenshot-to-code method as `rebuild/screen.html`
and `rebuild/screen.css`; every value in it is a custom property that names its crop; the facets below are those
properties set on the farm's roles. Scale: the phone traces to 405 px wide (409 for the left one), 390 pt at
x1.0385. It is 890 px tall, about 857 pt: taller than the 844 pt the rebuild is drawn at.

Calibration of `bench trace`: it reports about 0.74 of a true radius (see 018's notes). Every radius below is
trace / 0.74 / 1.0385.

Colour (`farm measure_image --image refs/020-pet-care-warm-cream/reference.jpg --crop … --colors n`):

| what | crop | value | role |
|---|---|---|---|
| ground | 530,205,10,100 | #f7f4f0 (89%) | `--ds-bg-app` #f8f4f1 |
| card, list, tab bar | 700,540,150,40; 700,705,100,8; 600,918,100,8 | #f9f8f6 to #faf9f7 | `--ds-bg-surface` #faf9f7 |
| meta chip | 566,600,5,5 | #f3f2f0 | `--ds-bg-sunken` |
| ink: name, title | 563,539,70,24; 546,172,92,26 | #1d1d1d, #232221 | `--ds-text-primary`, `--ds-ink` #1c1b1a |
| second ink: breed, row sub line | 563,570,118,14; 620,686,200,12 | #9b9b9b, #a3a3a1 | see Deviations |
| third ink: inactive tab label | 625,954,44,12 | #b4b3b1 | see Deviations |
| caramel: button, active tab icon | 1050,905,150,35; 560,926,20,20 | #ae7e56, #a37146 | `--ds-border-focus`, `--ds-bg-highlight` #ae7e56; see Deviations |
| tile and icon, green | 559,663,6,6; 572,672,18,22 | #eef0eb, #5f8a77 | `--ds-status-online` #5f8a77 |
| tile and icon, orange | 559,726,6,6; 572,734,18,22 | #f9efe5, #d3975f | `--ds-bg-accent-subtle` #f9efe5, `--ds-status-attention` #d3975f |
| tile and icon, blue | 559,788,6,6; 572,797,18,22 | #f1f3f7, #6b7db7 | `--ds-status-new` #6b7db7 |
| tile and icon, violet | 559,851,6,6; 572,860,18,22 | #eeebf8, #6964b5 | not a role |
| countdown chip, calm and warm | 1224,682,70,20; 1236,834,60,20 | #ebf5ed, #faecd6 | `--ds-bg-success-soft`, `--ds-bg-warn-soft` |
| the male sign | 570,605,16,16 | #6a96c1 | not a role |

Radius and size (`bench trace refs/020-pet-care-warm-cream/reference.jpg --crop … --color … --json`):

| what | crop, colour | box (px) | trace r (px) | true r (pt) | role |
|---|---|---|---|---|---|
| pet card | 538,510,374,138 #faf9f7 tol 3 | 359 wide | 17 to 19 | 22 to 25 | `--ds-radius-xl` 24 |
| "Book an Appointment" | 975,880,390,82 #ae7e56 tol 50 | 356 x 60 | 22 to 24 | capsule (58 pt high) | `--ds-radius-md` 26 |
| "Explore Now" | 104,452,172,52 #ae7e56 tol 50 | 154 x 39 | 12 to 14 | capsule (37.5 pt high) | `--ds-radius-md` |
| "Edit" chip | 808,366,94,52 #faf8f6 tol 6 | 74 x 37 | 12 to 17 | capsule | `--ds-radius-md` |
| icon tile | 552,656,58,54 #eef0eb tol 5 | 48 x 45 | 10 | 13 | `--ds-radius-lg` 16 |
| status tile (right phone) | 980,486,92,112 #e6f1ea tol 10 | 81 x 100 | 12 | 15.6 | `--ds-radius-lg` 16 |
| category tile (left phone) | 94,804,92,94 #e9f1e8 tol 10 | 80 x 87 | 10 to 12 | 13 to 15.6 | `--ds-radius-lg` 16 |
| meta chip | 556,592,84,44 #f3f2f0 tol 3 | 68 x 32 | 5 to 7 | 7 to 9 | `--ds-radius-xs` 8 |
| avatars, service circles, heart | 816,218,90,90 #fbfaf8; 94,526,70,70; 1288,232,64,58 | 74 to 76; 59; 50 | n/a | circles, 75, 57 and 48 pt | pill |

Traces that did not close: the phone frame's height (the pale backdrop joins the ground; the width did close),
the list card, the blue icon tile, the selected avatar's ring, the hero cards (photographs) and the "Upcoming" card.
The first run of the cards with `#ffffff` found nothing: the cards are #faf9f7, three levels from the ground.

Shadow (Pillow line profiles):

| where | line | reading |
|---|---|---|
| under the pet card | 720,630 to 720,662 | #f5f1ee for 4 px, #f7f3f0 for 4 px, then #f8f4f1: 3 levels for about 6 px |
| beside it | 534,580 to 556,580 | #f6f2ef: 2 levels |
| above the tab bar | 720,890 to 720,922 | #fcf8f5: a line of light, no shade |
| under the button (right phone) | 1168,940 to 1168,972 | #ffeddc for 1 px, then the ground: a line of light, no shadow |

The brief's "soft shadows" (by eye) holds only just: they are there and almost too weak to see.

Type (zoomed crops against a specimen of Outfit and Urbanist drawn with Pillow):

| what | reading |
|---|---|
| face | a geometric sans with a one-storey a, a y with a straight tail and a t cut at a slant, lighter and narrower than 018's. Nearest Google font: Urbanist (`family=Urbanist:wght@400;500;600;700`, HTTP 200). Sure of the class, not of the face; the frame looks machine-drawn in places ("Robbit"), so no face may match it exactly |
| sizes at 390 pt | page title 25, pet name 24, body 15, row title 14.5, label 13, small 12.5, tab 11.5 |
| weights | 600 for titles and names, 500 for labels, 400 for sub lines |
| the handwritten note | a script face, once per screen; not in the type facet (Caveat is close) |

Spacing at 390 pt: gutter 22, card padding 17, list rows 60 apart with 45 pt tiles, avatars 75 with 14 between,
meta chips 30 high and 13 apart, tab bar 72, buttons 58.

Corners by a second method (`corner.py`: the diagonal from the box corner to the fill, r = steps / 0.2929; on drawn
shapes it reads 1 px low): "Book an Appointment" 27 px on 60 (nearly a full capsule), "Explore Now" 16.5 px on 39,
status tile 13 to 13.5 px, category tile 13 px, icon tile 12.5 px. They agree with the corrected trace within 2 px.
The meta chip did not read (its fill is 7 levels from the card).

### Rebuild (image to code, 2 rounds)

`rebuild/screen.html` and `rebuild/screen.css`, rendered with `farm render --widths 390 --height 844` and set
against the phone cut from the reference (`rebuild/ref-phone.png`, 522,97,405,877) with `farm compare` and
`farm compare_sheet` (`rebuild-compare-round-2.png`, local).

| round | verdict | structure | edges_sim | ink_sim | accent | hue_gap | surface | pixel_diff |
|---|---|---|---|---|---|---|---|---|
| 1 | COPY | 0.006 | 0.989 | 0.994 | 0.002 | 0.1 | 0.003 | 0.019 |
| 2 | COPY | 0.006 | 0.990 | 0.994 | 0.003 | 0.2 | 0.004 | 0.019 |

Round 1 found: the "Edit" chip drawn as a blue link, the selected ring tight on the picture where the reference's
stands off it, tab icons too small. Round 2 fixed those. Left: the reference phone is about 857 pt tall, so from the
list down the rebuild sits 8 to 13 pt higher; icons drawn anew (the reference's are a little larger and heavier).

The numbers flatter the rebuild: the three pets and the hero photograph (with the handwritten note) are cut from the
reference itself. The type, the fills, the radii and the spacing are the rebuild's own.

### Tools and calls

- `farm measure_image`: 32 crops (the colour table above lists each crop that gave a value); `bench trace … --json`: 31 crops (the radius table; the ones that did not close are named). Both were run in batches from spec files (s020.json, s020b.json, c020.json) kept in the session's scratch folder, not in the farm.
- `bench trace` on 13 drawn shapes for the calibration; Pillow (`measure/`'s library) for line profiles, the diagonal corner check, the zoomed type crops and the crops in `rebuild/assets`.
- `farm list` and `farm get` for every axis (reuse or new), `farm search` and `farm get` for the new ids, `farm contrast --file` on the palette, a role check of every staged file against `palette/violet`, `depth/lifted` and `shape/rounded` (all complete; the check was seen to fail on a file with one role taken out).
- `farm render` twice, `farm compare` on both rounds, `farm compare_sheet` once. `farm slop_audit` on `rebuild/`: 11 findings (heavy): values off the 4 px grid, one weight above 600 in the font files. Not fixed: the rebuild keeps the reference's own values and words; the audit reads on the blend, not on a copy.
- The rebuild loads Urbanist from `rebuild/fonts` (OFL files fetched from Google Fonts for this purpose; the page itself makes no network call). `rebuild/` carries its own `.gitignore` (`*`): the farm's rule `refs/*/*.png` does not reach into it, and it holds crops of the reference.

## Reused

- shape `capsule` (8 / 14 / 26 / 16 / 24 / 32): meta chips 7 to 9, buttons and "Edit" capsules, tiles 13 to 15.6, cards 22 to 25.
- type `urbanist` (`family=Urbanist:wght@400;500;600;700`): the farm's default face is the nearest free one.
- density `roomy` (x1.2): gutter 22 to 24 = `--ds-space-5` x1.2, card padding 17 to 19 = `--ds-space-4` x1.2, rows 60.

## Added

Registered in `tokens/facets/`:

- `palette/cream-caramel` (`cream-caramel.css`, 43 roles). `farm contrast --file`: ok true, worst `--ds-text-on-accent` on `--ds-bg-accent` 4.6:1.
- `depth/whisper` (`whisper.css`, the 20 roles of `lifted`): a card shade of 6% of the shade over 6 px, a line of light under the action, the chosen item ringed at a distance, a rail on the surface with the accent as text.

Ids checked free with `farm get`.

## Deviations

- `--ds-bg-accent` is #9a6b45, not the measured #ae7e56: white on the measured caramel is 3.5:1, on #9a6b45 it is
  4.6:1. The measured caramel is kept as `--ds-border-focus` and `--ds-bg-highlight` (with the ink on it).
- `--ds-text-secondary` #6b6763 and `--ds-text-muted` #726d68 are darker than the reference's #9b9b9b and #b4b3b1
  (2.6:1 and 1.9:1 on the card).
- The four pastel tiles need four tinted grounds; the farm has three soft grounds. Green rides on success-soft,
  orange on warn-soft and accent-subtle, blue and violet have no ground (their icon colours are kept in
  `--ds-status-new`; the violet #6964b5 is in the rebuild only).
- `--ds-bg-canvas`, hover, the borders, danger (from the heart's #e65667, darkened) and `--ds-text-warn` are designed.
- `depth/whisper` levels 2, 3 and frame are designed: the frame shows nothing lifted higher than a card.

## Not done

- Not rendered against other palettes and depths.
- Steps 5 to 7 of the harvest: no components, no page from library components, no language. The rebuild is a static
  screen written to read the tokens off; the pets and the hero photograph (with its handwritten note) are cut from
  the reference.
- No dark partner.
