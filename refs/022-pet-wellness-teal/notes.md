# 022 · Pet wellness: textured teal score card, glass stat tiles, needs-attention cards

Harvested 2026-12-14. Origin: shot supplied by the owner; author unknown. The image is kept locally (gitignored), not redistributed.

## Measured

`farm_measure_image` on the whole frame (736 x 981, two phones on a light grey backdrop):

| what | crop | value |
|---|---|---|
| character | whole frame | tone 0.858, contrast_span 0.57, accent_share 0.102, accent_hues 1 (hue 186.6), quiet 0.458 |
| accents | whole frame | #2a7871, #1c6a63, #388880, #48958e |
| grounds | whole frame | #f0f0ee (the backdrop), #fcfcfb |

What works: the score card is not a flat fill. It is a lit object: a diagonal ramp of
the teal, a soft light top right, a paw watermark, glass stat tiles and a gold ring. Everything round it is flat
(white page, an off-white tray, white cards with no shadow), so the one textured thing reads as the hero. Colour does
the separating; the only shadows are coloured, under the two teal pieces.

### Token harvest (job 3, steps 2 and 3, 2026-12-14)

Method: the left phone ("Health") was rebuilt by the screenshot-to-code method as `rebuild/screen.html` and
`rebuild/screen.css`; every value in it is a custom property that names its crop, profile or trace. Scale: the screen
runs x 90 to 375 and y 118 to 735 (286 x 618 px; profiles row 400 and col 120: bezel #000 to #747474, then #ffffff),
which is 390 x 843 pt, so 1 pt = 0.7333 px and pt = (px - origin) x 1.3636. At this scale one pixel is 1.4 pt: every
size below is good to about 1.5 pt, and small radii worse (see the radius table).

Calibration of `bench trace`: about 0.74 of a true radius (018's notes). Radii below are trace / 0.74 x 1.3636, and
were checked by a second read, `corner.py` (diagonal from the box corner to the half-way colour, r = steps / 0.2929),
where the edge has contrast. Low-contrast edges (#faf9f7 on #ffffff, 5 levels) were traced on contrast-stretched
crops (`stretch.py`, levels 247 to 253).

Colour (`farm measure_image --image refs/022-pet-wellness-teal/reference.jpg --crop … --colors 4`; text colours are the
darkest pixel of the text crop, `ink.py`, because thin text in a 736 px JPEG reads lighter than it is):

| what | crop | value | role |
|---|---|---|---|
| page | 110,140,200,20 | #ffffff 68% | `--ds-bg-app`, `--ds-bg-surface` |
| tray ("Needs attention"), Records card | 230,430,60,6; 150,700,80,10 | #faf9f7 98%, 92% | `--ds-bg-sunken` |
| white cards on the tray | profile row 520, 112 to 227 | #ffffff | `--ds-bg-surface` |
| action: "Book both" | 118,568,50,20 | #136b65 94% | `--ds-bg-accent`, `--ds-text-accent` |
| ink: "Health" | 98,163,70,32 | darkest #000000, ink role #101010 | `--ds-text-primary` #121212 |
| card title "Bordetella" | 118,506,80,18 | darkest #131313 | rebuild `--ink-title` |
| second ink: "Stable . healthy", "Weight" | 108,712,120,14; 144,666,40,16 | darkest #595856, #585755 | `--ds-text-secondary` #5f5e5c |
| third ink: date line | 118,528,100,14 | darkest #787878 | see Deviations |
| rose badge ("Overdue", "2 vaccines") | 174,481,44,16; 300,439,54,16 | #fef3f6 79%; text darkest #793c4c, #7d4858 | `--ds-bg-danger-soft` #fef1f4, `--ds-text-danger` #8f3d55 (6.4:1) |
| honey badge ("Due soon") | 298,481,50,16 | #fffcee 78%; text darkest #907c59 | `--ds-bg-warn-soft` #fffae6, `--ds-text-warn` #85693a (4.9:1) |
| icon tiles: rose, honey, mint | 124,476,24,24; 248,477,24,23; 112,662,26,26 | #fcf4f1, #fefbe9, #f1f9f8 | mint = `--ds-bg-accent-subtle` #ecf8f6; rose and honey are not roles |
| ring, gold end and light end | 116,290,8,20; 140,266,30,6 | #f0c454 (fill #f0c050), #f3e9bf | `--ds-bg-highlight`, `--ds-status-attention` #efc04c |
| share button ring | profile col 350, 166 to 194 | #f5f5f5, #f1f1f1 | `--ds-border-subtle` #ececec |
| backdrop | whole frame | #f0f0ee | `--ds-bg-canvas` |

### Texture of the score card, layer by layer

Grid of 3 x 3 means over the card's ground (`grid.py`), line profiles (`runs.py`) and samples round the ring every
15 degrees. In the rebuild as `--well-*`, `--glass-*`, `--ring-*`; in the staged depth as `--sheen-*`.

| layer | reading | CSS |
|---|---|---|
| base ramp | 130,256 #1d8a7e; 200,256 #1e8279; 106,380 #147169; 195,345 #156c64; 320,405 #0a4c45; 358,405 #0e4943. Falls 0.19 levels per px downward and 0.13 across: 34 deg off vertical | `linear-gradient(146deg, #1e8f83, #0e4842)` (fitted; checked at 195,345: predicted G 0x6c, read 0x6c) |
| light, top right | against the fitted ramp: 300,258 and 350,262 white at about 0.30; 260,270 0.22; 230,258 0.09; 290,345 and 330,340 0 | `radial-gradient(130px 95px at 76% 6%, white .24, white .08 55%, transparent)` |
| paw watermark | pad 290,327 #28756d against #14615b 18 px below: white at 0.08 to 0.11; edges soft at 3x | pad and four toes at white 0.075, blurred 1.5 px |
| glass stat tiles | row 375: 117 to 188 #38847d over 103 to 114 #18726a = white at 0.13 (0.139, 0.128, 0.128 per channel); right tile #326f69 over #0d4d47 = 0.136. Edge 116 #47928d = white at 0.20 to 0.23 | `background: rgba(255,255,255,.13); box-shadow: inset 0 0 0 1px rgba(255,255,255,.22)` |
| score ring | 0 deg #fae1a8, 45 #fcf6e5, 90 #fefefb, 135 #fcf5e9, 180 #f8dfa9, 225 #f6cc69, 270 #f0c14f, 300 #f1c75e; 330 and 345 #479e95, #4b9d98 (track). The paint is a LEFT-TO-RIGHT ramp (gold left, white right) cut by the arc, not a conic sweep; the arc ends near 310 deg = 86 % | track white 0.17; arc `linear-gradient(90deg, #efc04c, #f9e0a7 50%, #fffefa)` masked by `conic-gradient` to 86 % |
| card shadow | col 230, 412 to 430: #cae4e1 1 px under the edge (teal #1d8a7e at 0.23), 0.16 at 4 px, 0.10 at 8, 0.07 at 12, 0.02 at 16 px; beside it (row 330) 0.23, 0.06 at 2 px, 0.03 at 6 px | `0 6px 18px -5px rgba(29,138,126,.42), 0 1px 3px rgba(14,72,66,.10)`: the shadow is the card's own colour |
| button shadow | col 233, 593 to 601: teal at 0.16 near the edge, 0.08 at 6 px, 0.05 at 9 px | `0 4px 12px -2px rgba(19,107,101,.30)` |
| white pieces | inner cards: row 520, 228 to 236, and col 170, 553 to 559: 1 to 2 levels; the tray on the page: none | no shadow |

Contrast inside the texture (own arithmetic, WCAG formula): white on the light corner #1e8f83 is 3.95:1; the
reference's 82 % white body text there is 3.19:1, and at the glow (300,258 #4a9d95) 2.66:1; tile labels (72 % white
on the glass) 3.31:1. The texture costs the small text its contrast. `guides/standards.md` sets the rule.

Radius and size (`bench trace refs/022-pet-wellness-teal/reference.jpg --crop … --color … --json`):

| what | crop, colour, tol | box (px) | trace r | diagonal r (px) | true r (pt) |
|---|---|---|---|---|---|
| score card | 95,244,276,174 #18726a 60 | 264 x 161 (360 x 220 pt) | 12 | 16.2 to 17.0 | 22 |
| tray | 95,418,276,200 #faf9f7 3 | 264 x 176 (360 x 240 pt) | 12 (TL, TR) | low contrast | 22 |
| white cards on the tray | stretched 108,460,128,100 and 232,… | 117 x 87 (158 x 118 pt) | 7 | low contrast | 13 |
| "Book both" | 106,558,254,40 #136b65 50 | 240 x 28 (328 x 38 pt) | 7 | 9.8 to 10.3 | 13 (NOT a capsule: 0.34 of its height) |
| glass tiles | rows and diagonal on 116,353,74,45 etc. | 74 x 45 (101 x 61 pt) | 7 | 10.3 to 11.9 | 14 |
| pet chip "Mochi" | 97,205,76,34 #146b63 50 | 66 x 25 (90 x 34 pt) | 10 | 10.6 to 11 | capsule |
| icon tiles | 116,470,40,40 #fbf1ee 5 | 24 x 24 (33 pt) | 5 to 7 | did not read | about 10 (zoom x6) |
| badges | stretched 168,476,56,26 | 42 x 16 (57 x 22 pt) | 5 to 7 (noisy) | did not read | 2 to 4 (zoom x8): small rectangles |
| share button | profiles row 180, col 350 | 29 x 29 | n/a | n/a | circle, 39 pt, 1 px ring |
| quick-action tiles (right phone) | 443,605,52,60 #f3e8e7 8 etc. | 40 x 41 (55 x 56 pt) | 7 to 10 | n/a | 13 to 18, about 15 |
| list row cards (right phone) | profiles col 560 and 590 | 52 px high (71 pt), 8 px apart (11 pt) | n/a | n/a | not read |
| check circle (right phone) | 598,798,32,32 #40a866 50 | 18 x 17 (25 pt) | n/a | n/a | circle |

Traces that did not close: the share button (white on white), the bell, the pill "Healthy +4 this week" (glass on the
ramp), the Records card's lower corners (cut by the phone), the right phone's left side (under the left phone).

Geometry at 390 pt (left phone; pt from the screen's top left):

| piece | reading |
|---|---|
| gutter | 15 (card x 101 - 90 = 11 px; right 364 to 375 = 11 px) |
| title "Health" | baseline 94.8; cap 15 px |
| share button | 39 circle at 335,65; its right edge on the gutter |
| pet chips | 34 high at y 125; Mochi 90 wide, Luna 85; 8 apart; avatar 26, 4 from the chip edge; text 10 after the avatar, 14 before the end |
| score card | y 181 to 401 (220); ring 101 at 20,20, stroke 9.5; text column at 137.5 (16 after the ring); tiles y 139 to 200 inside, 101 x 61, 8 apart, 20 from the sides and the foot |
| tray | y 421 to 661 (240); padding 15 all round; head 54.5 to the cards; cards 158 x 118, 12 apart, padding 14 and 12; button 38, 14 under the cards, 15 above the foot |
| section gaps | chips to card 22; card to tray 20; tray to "Records" box 23; title to card 24 |
| right phone | icon buttons 37 to 38 (circles 27 to 28 px), 13.6 apart; pet avatars 61 to 62 with a teal ring 1.5 px standing 1.5 px off the picture (row 380: 416 #e4eff1, 417 #c6dcda, 418 #395c56); quick tiles 55 x 56 on a 92.7 pitch; list rows 71 high, 11 apart; stat tiles 93 x 59, 11 apart |

Type (Figtree specimen against the reference, `spec.py`; size from each line's ink width over Figtree's advance width, `fm.py`):

| what | reading |
|---|---|
| face | double-storey a, single-storey g, slanted t: Figtree (`family=Figtree:wght@400;500;600;700`, HTTP 200). DM Sans, Plus Jakarta Sans, Manrope and Inter were set beside it; Figtree is the nearest. Sure of the class, fairly sure of the face |
| sizes at 390 pt | page title 27 (700), score 28 (600), figure 21 (700), card state 18.5 (700), section 15 (600; 14.3 to 14.8 measured), card title 15 (500), value 13.5 (500), chip 13, meta 12, small 11.5, label 11 |
| line height | body 17.7 on 11.5 (1.54): two lines 13 px apart |

### Rebuild (image to code, 3 rounds)

`rebuild/screen.html` and `rebuild/screen.css`, rendered with `farm render --widths 390 --height 844` and set against the
screen cut from the reference (`rebuild/ref-phone.png`, 90,118,286,618) with `farm compare_sheet`
(`rebuild-compare-round-1.png` to `-3.png`, local) and `farm compare`.

| round | verdict | structure | edges_sim | ink_sim | accent | hue_gap | surface | pixel_diff |
|---|---|---|---|---|---|---|---|---|
| 1 | COPY | 0.01 | | | 0.008 | 0.8 | 0.007 | 0.029 |
| 2 | COPY | 0.01 | | | 0.009 | 0.8 | | 0.030 |
| 3 | COPY | 0.01 | 0.955 | 0.99 | 0.008 | 0.8 | 0.007 | 0.029 |

Round 1 found: the paw watermark too high, too sharp and too strong. Round 2 moved it down (the wrong way: the sheet
showed it then sat 29 pt too low). Round 3 drew it in card coordinates from the sheet (pad 276,79; toes 265,16,
299,30, 316,62) at white 0.075 with a 1.5 px blur. Left: the reference's pad is larger and softer than the rebuild's;
the glass values read a shade heavier in Figtree 500 than in the reference; icons drawn anew (the reference's are
larger and filled in places).

The numbers flatter the rebuild less than 018's: only the two pet avatars (26 pt) are cut from the reference. The
texture, the ring, the tiles, the type, the radii and the spacing are the rebuild's own.

### Tools and calls

- `farm measure_image`: 21 crops (whole frame and the colour table). `bench trace … --json`: 17 crops on the reference, 12 on contrast-stretched crops, 8 on the right phone (the radius table names each; the ones that did not close are listed).
- Pillow scripts in the session's scratch folder, not in the farm: `prof.py` (rows, columns, zooms, crops), `runs.py` (runs of colour along a line), `corner.py` (diagonal radius), `stretch.py`, `grid.py` (texture grid, ring samples), `ink.py` (text extents and darkest pixel), `spec.py` and `fm.py` (type specimen and advance widths), `assets.py` (the avatars and `ref-phone.png`).
- `farm list` (type facets), `farm get --kind facet` for the four new ids (each `No facet`), `farm contrast --file` on the palette, a role check of every staged file against `palette/violet`, `depth/lifted` and `shape/rounded` (none missing, none extra).
- `farm render` three times (it takes the browser lock itself), `farm compare_sheet` three times, `farm compare` once. `farm slop_audit --path refs/022-pet-wellness-teal/rebuild`: 19 findings (heavy): 15 off-grid spacing (the measured 13.5, 15, 9.5 …), one gradient hue (the ring's gold-to-white), one negative tracking, one heavy weight (Figtree 700 in the font files), one equal card row. Not fixed: the rebuild keeps the reference's own values; the audit reads on a blend, not on a copy.
- The rebuild loads Figtree from `rebuild/fonts` (OFL files fetched from Google Fonts for this purpose; the page makes no network call). `rebuild/` carries its own `.gitignore` (`*`).

## Reused

- density `comfortable` (x1): gaps 8, 12 and 16 to 20 sit on `--ds-space-2`, `-3`, `-4`, `-5`; the gutter (15) is a step below 018 to 020's 20 to 22.

## Added

Registered in `tokens/facets/`:

- `palette/wellness-teal` (`wellness-teal.css`, 43 roles, the same set as `palette/violet`). `farm contrast --file`: ok true, worst `--ds-text-on-accent` on `--ds-bg-accent` 6.33:1. Own arithmetic for pairs the tool does not check: white on `--ds-bg-danger` 6.08, danger text on its soft ground 6.44, warn text on its soft ground 4.92, muted on sunken 5.14.
- `depth/sheen` (`sheen.css`, the 20 roles of `lifted` and the texture recipe as `--sheen-*`, built from `--ds-bg-accent` and `--ds-light` only): white pieces flat, coloured pieces with a shadow of their own colour.
- `shape/trim` (`trim.css`): 4 / 10 / 13 / 14 / 22 / 28.
- `type/figtree` (`figtree.css`), `fonts`: `family=Figtree:wght@400;500;600;700`.

Ids checked free with `farm get --kind facet` (`No facet` for each).

## Deviations

- `--ds-text-muted` #6b6a68 is darker than the date line's #787878 (4.42:1 on white).
- `--ds-bg-accent` is the measured #136b65 (white on it is 6.33:1).
- `--ds-bg-danger` #b3304f, `--ds-bg-success` and its texts, hover, `--ds-border-default` and `-dashed`, `--ds-chart-track` and `--ds-shade` are designed to sit with the measured values: the screen shows none of them.
- The rose and honey icon tiles have no role (the farm has one accent-subtle ground); their badges ride on danger-soft and warn-soft.
- `depth/sheen` level 1 keeps a 3 % hairline the reference does not have (so a card survives on a palette whose surface equals its ground). Level 3, frame, rail and selected are designed.
- The `--sheen-*` recipe derives its two stops from the accent (`color-mix` with white 14 % and black 32 %); on #136b65 that lands near, not on, the measured #1e8f83 and #0e4842.
- The texture's small text fails 4.5:1 in the reference (3.19 at the light corner, 2.66 at the glow); the rebuild copies it, the standards forbid it.

## Not done

- Not rendered against other palettes and depths.
- Steps 5 to 7 of the harvest: no components (score card, glass tile and pet chip have no library component yet), no page from library components, no language.
- The right phone ("Home") was measured for the standards, not rebuilt.
- No dark partner.
