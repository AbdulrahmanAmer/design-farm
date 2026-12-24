# Component standards, measured (pet-care references 018 to 022, 390 pt)

Every number here was read off a reference with a tool, not taken from memory: `farm measure_image` for colour,
`bench trace` (corrected x1/0.74) and the diagonal corner read for radii, Pillow line profiles for shadows and
spacing, ink widths against the face's advance widths for type. The source of each number is the reference and the
crop, profile or trace in its `notes.md` (`refs/018-pet-tracker-sky`, `refs/019-pet-care-teal-orange`,
`refs/020-pet-care-warm-cream`, `refs/022-pet-wellness-teal`). All sizes are pt at a 390 pt wide screen. 022 is a 736 px shot (1 px = 1.4 pt): its numbers
are good to about 1.5 pt.

Where the references disagree, the range is given, then the rule chosen and why. "UNMEASURED" means no reference
shows the piece; the rule there is derived from measured neighbours and says so.

## 0. The defaults check (run it before drawing anything)

When you catch yourself going back to a default of your own, stop and redirect. Each line is a default that has been
seen, then what the references do instead. If a draft has the left column, stop.

| default seen | what the references measure |
|---|---|
| pet picture in an arch with an offset thin outline and a 4 px white ring | a circle. Selected: a 1.5 pt accent ring standing 1.5 pt off the picture (022 right phone, row 380: 416 #e4eff1, 417 #c6dcda, 418 #395c56); 020 the same "ring at a distance". In a chip: a 26 pt circle 4 pt inside a 34 pt capsule (022). As a hero: the photo is the card, cut by the card's own radius (018) |
| one radius for everything | radius steps with the size of the piece (section 2); 022 runs 4 / 10 / 13 / 14 / 22 |
| grey drop shadow under every card | none under white pieces (018, 022: 1 to 2 levels at most); 2 to 3 levels over 4 to 6 pt where there is one (019, 020); only the coloured hero and the coloured button cast a shadow, in their own colour (022) |
| flat accent fill on the hero card | a lit object: ramp, light, watermark, glass tiles (section 3, "hero card") |
| inner corner = outer corner, or inner = outer - inset at any inset | the nested rule in section 2 |
| every button a full-width capsule | page buttons are capsules (018, 019, 020); a button inside a card takes the card's inner radius (022: 13 on 38, the same as the cards beside it) |
| text colour by eye on a texture | check contrast on the lightest point of the texture (section 3, "hero card") |

## 1. The screen

| item | 018 | 019 | 020 | 022 | rule chosen |
|---|---|---|---|---|---|
| gutter | 20 (22 px at x1.0846) | 21 (18 px at x0.8564) | 22 | 15 (11 px at x0.7333) | **20**. Three of four sit at 20 to 22; 022's 15 leaves 360 pt cards that touch the eye's edge on a 390 screen. 16 only for a dense list screen |
| section gap (block to block) | 17 and 12 | 15 | 14 (avatars), rows 60 pitch | 20 to 23 (chips to card 22, card to tray 20, tray to title 23) | **20** between blocks, **12** between siblings of one block |
| section title to its content | | | | 24 (box bottom to card top) | **12** to the first card when the title is a label of the block (rule: half the block gap plus the title's own leading; 022's 24 is a title over a whole region) |
| page title | no page title (hero name 31) | 30 greeting | 25 | 27 (700), baseline at 95 | **27 to 28**, weight 700 (022) or 600 (020) |

## 2. Shape: radius ladder and the nested rule

Measured radii (pt):

| piece | 018 | 019 | 020 | 022 |
|---|---|---|---|---|
| wide card | 36 (380 x 257 px) | 22 to 27 | 22 to 25 | 22 (score card 360 x 220; tray 360 x 240) |
| small or inner card | 30 (summary, 169 wide) | | | 13 (white cards in the tray, 158 x 118) |
| tile in a card (photo, stat) | 20 (map, by eye) | 16 (photo tile, inset 9) | 15.6 (status tile 78 x 96) | 14 (glass tile 101 x 61, inset 20) |
| icon tile | circles 48 and 35 | | 13 on 45 (0.29) | 10 on 33 (0.30); quick tiles about 15 on 55 (0.27) |
| button | capsule, 53 | capsule, 35 | capsule, 58 and 37.5 | 13 on 38 (0.34) inside the tray |
| chip | capsule, 35 | capsule, 47 | meta chip 7 to 9 on 30 (0.27) | capsule, 34 |
| badge | | | | 2 to 4 on 22 |

**Radius ladder (chosen): 4 · 10 · 13 · 14 · 22 · 28, plus pill.** xs 4 badges; sm 10 icon tiles to 36 pt; md 13
buttons and cards inside a card; lg 14 to 16 tiles inside a hero; xl 22 cards on the page; 2xl 28 sheets (designed).
Why 22 for cards: 019, 020 and 022 all read 22 to 27; 018's 30 to 36 is the outlier and goes with its very round,
very large controls (53 to 58).

**Nested rule (measured).** Pairs of outer radius R, inset i, inner radius r:

| ref | R | i | r measured | R - i | r / R |
|---|---|---|---|---|---|
| 019 pet card, photo tile | 22 to 27 | 9 | 16 | 13 to 18 | 0.59 to 0.73 |
| 018 location card, map | 36 | 18 | 20 (by eye) | 18 | 0.56 |
| 022 score card, glass tile | 22 | 20 | 14 | 2 | 0.64 |
| 022 tray, white card and button | 22 | 15 | 13 | 7 | 0.59 |
| 020 list card, icon tile (the list card did not trace: R taken as the pet card's; i taken as the card padding) | 22 to 25 | 17 | 13 | 5 to 8 | 0.52 to 0.59 |

So: **r = max(R - i, 0.6 R)**. While the inset is small (i < 0.4 R) the corners stay concentric (019, 018); once it
grows, the inner radius stops falling at about 0.6 of the outer (022, 020). Inner = outer - inset at every inset
gives 022's tiles 2 pt corners, which no reference draws.

**Size rule for small pieces: r = 0.27 to 0.30 x the side** (icon tiles 10/33, 13/45, 15/55), or a full circle
(018). Controls 40 pt or less that are not inside a card: capsule (chips, round buttons, small buttons in 018 to 020).

## 3. Components

Columns: height, padding, radius, icon, type (size / weight), touch target, depth. "Source" names the reference and
the reading in its notes.

### Cards

| card | height | padding | radius | type | depth | source |
|---|---|---|---|---|---|---|
| card on the page | content | 15 to 18 (018 18 and 15; 020 17; 022 tray 15) | 22 | title 15 to 16.5 / 500 | none, or 2 to 3 levels over 4 to 6 pt | 018 location card, 020 pet card, 022 tray |
| inner card (on a tray) | 118 (022) | 14 x 12 | 13 (nested rule) | title 15 / 500, meta 12 / 400 | none (1 to 2 levels) | 022 white cards, row 520 and col 170 profiles |
| tray (a sunken group) | content | 15 all round | 22 | section 15 / 600 | none; ground #faf9f7 on #ffffff (5 levels) | 022 "Needs attention" |

Choose: padding **16** for cards on the page, **14** inside a tray; gap between sibling cards **12** (022 12, 020
list 60 pitch with 45 tiles, 019 15).

### Hero card (the score / wellness card)

Measured on 022 (notes "Texture of the score card"):

| layer | value |
|---|---|
| size | 360 x 220 at a 15 gutter; at a 20 gutter 350 x 220 |
| padding | 20 on every side (ring and tiles to the edge) |
| radius | 22 |
| base | linear ramp of the accent at 146 deg: light end about +14 % white (#1e8f83 on #136b65), dark end about -32 % (#0e4842) |
| light | radial, top right (76 % 6 %), white 0.24 at the centre, 0.08 at 55 %, 0 at the edge |
| watermark | the product's own mark (a paw), white 0.075 to 0.11, edges soft, behind the text column, bleeding off the top |
| tiles | glass: white 0.13 fill, 1 px white 0.22 inner line, radius 14, 3 across with 8 between |
| shadow | the card's own colour: 0 6 18 -5 at 0.42, plus 0 1 3 shade 0.10 (0.23 one pixel out, gone 22 below, 8 at the side) |
| text | kicker 11.5 / 500, state 18.5 / 700, body 11.5 / 400 on 17.7 lines; white |

Rule chosen beyond the reference: **small text on the texture must hold 4.5:1 at the texture's lightest point.**
022 fails it: 82 % white on the light corner is 3.19:1, at the glow 2.66:1, tile labels 3.31:1 (own arithmetic).
So: body and labels in full white, the light kept off the text column (glow at the far top right only), and the
light end of the ramp no lighter than white 4.5:1 allows (#1e8f83 gives 3.95, so `depth/sheen` lifts the
accent by 8 % white, not 14 %).

### Stat tiles

| tile | size | padding | radius | type | source |
|---|---|---|---|---|---|
| glass tile in a hero | 101 x 61 (3 across, 8 apart) | 12 x 12 | 14 | value 13.5 / 500 with a 13 pt icon 8 before it; label 11 / 400 at 72 % | 022 left phone |
| glass tile, right phone | 93 x 59, 11 apart | | | | 022 right phone, row 565 and col 600 |
| summary card | 169 x 139 (2 across, 12 apart) | 15 | 30 | figure 25 / 500 with a 14 unit; note 12.5 | 018 |
| status tile | 78 x 96 | | 15.6 | | 020 |

Rule: value and its unit on one baseline, unit at about 0.55 to 0.65 of the figure (018 14/25, 022 records 13/21);
label under it, one step smaller and lighter.

### Progress ring

022: diameter 101, stroke 9.5 (0.094 of the diameter), 20 from the card's edges, text column 16 after it. Track:
white 0.17 on the hero. Arc: a left-to-right ramp gold #efc04c to white #fffefa cut by the arc (not a conic sweep),
from 12 o'clock clockwise to the score (86 % ends near 310 deg). Score 28 / 600, caption "of 100" 11 / 400 at 82 %.
Rule: stroke 9 to 10 % of the diameter; the ring is the hero's left column and is as tall as the text it sits beside
(101 against kicker + state + two body lines = 99).

### Buttons

| button | height | width | radius | type | depth | source |
|---|---|---|---|---|---|---|
| primary on the page | 53 to 58 | 273 to 343 (full width less gutters) | capsule | not measured in the notes | 018 a 3 pt ring of light; 020 a line of light; 019 a glow of its own colour (by eye) | 018, 020 |
| primary in a card | 38 | the card's inner width (330 in a 360 tray) | 13 (nested) | 13.5 / 500 | own colour 0 4 12 -2 at 0.30 | 022 "Book both" |
| secondary / small | 35 to 37.5 | 86 to 148 | capsule | 13 to 14 / 500 | none | 019 "Join now", 020 "Explore Now" |

Chosen: page buttons **52**, capsule; in-card buttons **40**, radius by the nested rule; small **36**, capsule.
40 rather than 022's 38: the touch target section.

### Icon buttons

| ref | size | look |
|---|---|---|
| 018 | 53 circle | white on grey ground, no edge |
| 019 | 53 circle (heart 35) | white |
| 020 | heart 48 | |
| 022 | 39 (share, left), 37 to 38 (search and bell, right, 13.6 apart) | white with a 1 px #ececec ring, glyph 16 |

Chosen: **40** circle with a 1 px subtle ring on a white page (022), **52** on a grey ground (018, 019); glyph 16 to
18 at 1.6 to 1.7 stroke; 12 between two.

### Tab bar and its items (no tab bar in 022)

| ref | bar | item |
|---|---|---|
| 018 | floating white capsule 258 x 58, 4 padding, 4 between items, shade about 1 % | active: accent capsule 96 x 50 with icon 23 and label 13.5 / 500; others 50 circles with a 1 px ring, icon only |
| 019 | full-width teal bar 82 high, radius 22 top and 30 bottom (the frame) | active orange circle 51, icons white on teal |
| 020 | surface bar 72 high, a line of light on top, no shade | icon and label 11.5, accent on the active one |

Chosen: a bar that does not cover content. Item 50, icon 23, label
11.5 to 13.5. Floating capsule (018) only with a content inset of its height plus 16 at the foot of the scroll.

### Pet switcher (segmented chips with an avatar)

022: 34 high capsule; avatar 26 circle 4 from the edge; label 13 / 500, 10 after the avatar, 14 before the end; 8
between chips (label size about 13: ink of "Luna" 7 px high); active = accent fill with white label and a white 1.5 ring round the avatar; inactive = white with a
1 px #ebebeb ring. 020's alternative: 75 avatars 14 apart, the selected ringed at a distance; 022 right phone: 61 to
62 avatars, ring 1.5 standing 1.5 off. Chosen: chips (34 to 36) when the switcher sits over content; avatar row (62)
when it is the page's first block. Role: tablist with aria-selected.

### Filter and status chips

| ref | height | radius | type | gap |
|---|---|---|---|---|
| 019 category chips | 47 | capsule | 14 / 500 | 10 |
| 018 status chips on a photo | 35 | capsule | 10.5 | |
| 020 meta chips (not tappable) | 30 to 31 | 7 to 9 | the small step, 12.5 | 13 |

Chosen: tappable chips **36**, capsule, label 13 / 500, 8 to 10 apart; non-tappable meta chips are badges.

### Badges and pills

022: 22 high, radius 2 to 4 (small rectangles, not capsules), padding 9 to 10 across, 11.5 / 500; a tinted ground and
a darker text of the same hue (rose #fef1f4 / #8f3d55 6.4:1; honey #fffae6 / #85693a 4.9:1). 020: countdown chips
whose colour rises as the date nears. 022 right phone: "Healthy +4 this week" is a 28.6 pt glass capsule on the hero.
Chosen: status badge 22, radius 4, tint pairs at 4.5:1 or more; a pill on a hero is glass and a capsule.

### Avatars

| ref | size | frame |
|---|---|---|
| 018 | 51 (header) | circle, no ring |
| 020 | 75 in a row, 14 apart | circle; selected ringed at a distance |
| 022 | 26 in a chip; 61 to 62 in a row | circle; selected: 1.5 accent ring, 1.5 gap |

Ladder: **26 · 40 · 52 · 62 · 75**. Never an arch or an offset outline (section 0).

### List rows

| ref | row | tile | type |
|---|---|---|---|
| 020 | 60 pitch inside one card | 45 tile, radius 13 to 14 | title 14.5, sub 12.5 |
| 022 right phone | separate cards 71 high, 11 apart (82 pitch) | tile about 40 (cut by the left phone), check circle 25 | title about 15, sub 12 (by eye) |

Chosen: rows in one card at **60** (44 tile, r 13) for long lists; separate row cards at **72** with **12** between
for a short checklist (022).

### Quick-action tiles

022 right phone: 55 x 56 tinted tiles, radius about 15 (0.27 of the side), 92.7 pitch (4 across), label under it (about 12, by eye).
020: 45 tiles in four tints. Rule: 4 across at a 20 gutter: (350 - 3 x 12) / 4 = 78.5 cells, tile 56 centred, label
under it; one tint per tile from the palette's soft grounds.

### Inputs and search

UNMEASURED: no reference from 018 to 022 shows a text field; search appears only as a 37 to 38 icon button (022).
Derived rule: a field takes the in-card button's height (40) and radius (13 in a card; capsule on the page, as page
buttons are), padding 14, text 15 / 400, a 1 px subtle ring and no shadow. Measure it on the next reference that has
one.

### Touch targets

Measured interactive heights: 53 to 58 (page buttons, round buttons), 47 to 50 (019 chips, 018 tab), 34 to 40 (022
chips, button, icon buttons), 35 to 37.5 (small buttons). Nothing interactive under 34. Rule: visible 34 or more,
hit area 44 or more (the extra by padding or a pseudo-element). The 44 is Apple's published minimum, not a
measurement.

## 4. Type ladder

| step | 018 | 019 | 020 | 022 | chosen |
|---|---|---|---|---|---|
| page title | 31 | 30 | 25 | 27 / 700 | 28 / 700 |
| figure | 25 | 21.5 | | 21 / 700, score 28 / 600 | 22 / 700 |
| hero state | | 23 | 24 | 18.5 / 700 | 19 / 700 |
| section | 20 | 18.5 | | 15 / 600 | 16 / 600 |
| card title | 16.5 | 14.5 | 14.5 | 15 / 500 | 15 / 500 |
| body | 14 | 16.5 | 15 | 11.5 (on the hero) | 14 / 400 |
| value, button | | 14 | 13 | 13.5 / 500 | 13.5 / 500 |
| meta | 12.5 | | 12.5 | 12 | 12 / 400 |
| label, badge | 10.5 | 9.5 | 11.5 | 11 to 11.5 | 11.5 / 500 |

Ratio between steps 1.07 to 1.22 (022: 11 · 11.5 · 12 · 13.5 · 15 · 18.5 · 21 · 27). Line height: 1.54 for small
body (022 17.7 on 11.5), 1.33 for titles (20 on 15).

## 5. The math

Screen: 390 = 2 x 20 (gutter) + 350 (content).

- Columns: w = (350 - (n - 1) x g) / n. Two cards, g 12: 169 (018's summary cards are 169). Four quick tiles, g 12:
  78.5 cells. Three glass tiles in a hero padded 20, g 8: (350 - 40 - 16) / 3 = 98 (022: 101 at a 15 gutter).
- Nested radius: r = max(R - i, 0.6 R). Card 22 with inset 14: max(8, 13.2) = 13. Hero 22 with inset 20: 13.2, so
  14 (022). Card 22 with inset 6: 16 (concentric).
- Small pieces: r = 0.28 x side (33 -> 10, 45 -> 13, 56 -> 15). Controls of 40 or less on the page: r = h / 2.
- Ring: stroke = 0.094 x diameter (101 -> 9.5).
- Radius ladder: 4 · 10 · 13 · 14 · 22 · 28 · pill (each step at least about 1.1 times the one before, from 13 up
  1.6 to 1.7: corners of pieces that sit in one another must differ by eye).
- Spacing ladder: 4 · 8 · 12 · 16 · 20 · 24. Measured clusters: 4 (avatar inset), 8 (chips, glass tiles), 11 to 12
  (inner cards, list rows), 14 to 18 (card padding), 20 to 22 (gutter, hero padding, block gaps), 23 to 24 (title
  to region).
- Height ladder for controls: 22 (badge) · 34 to 36 (chip, small button) · 40 (icon button, in-card button, field)
  · 50 (tab item) · 52 to 58 (page button).
- Type ladder: 11.5 · 12 · 13.5 · 15 · 16 · 19 · 22 · 28.
- Shadow: white on white or near white: none, or 2 to 3 levels over 4 to 6 pt. A coloured piece: its own colour at
  0.30 to 0.42, offset y about a third of the blur, spread negative (0 6 18 -5; 0 4 12 -2).
