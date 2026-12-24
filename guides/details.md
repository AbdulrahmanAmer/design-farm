# Job 7: the measured detail pass (`details`)

Use it when a screen has to be right to the pixel, or looks right and you cannot say why it feels off. Nothing is
called "fine" without a number: the tool maps every visible element from a real browser, runs twelve checks that are
each a number against a rule, and cuts out and magnifies the raster of every finding so you look at the small stuff
itself.

```bash
node bin/farm.mjs details --target <url|file> [--widths 390,820,1440] [--select <css>] [--out details/<name>]
```

MCP tool `farm_details`, same fields. It is a write operation (it writes the out folder, which git ignores), so the
Studio lists it but does not run it. It exits 1 (`ok: false`) when anything is above tolerance: it gates.

## Steps

1. Run it at the widths the app ships at (default 390, 820, 1440; add 320 for the smallest phone). One headless
   browser at a time: the farm's lock wrapper is used.
2. Read `report.md` (worst first, grouped by check, numbers in every line). Do not skim: each line names the selector,
   the measured numbers, the rule and the fix.
3. Look at the `zoom/<nn>-<check>.png` of the worst findings. The cut-out is the raster of `shot-<width>@2x.png`
   around the element plus 16 CSS px, magnified 4x with nearest neighbour (a pixel stays a square), a faint line every
   4 CSS px (stronger every 16, labelled with the page coordinate), the boxes outlined, the numbers in a strip under it.
   Confirm with your eyes what the number says; a number you cannot see in the picture is a bug in the check, report it.
4. Fix at the cause (a token, a gap on the parent, one shared alignment), not on the symptom, then run it again. The
   count must reach 0. A finding you keep on purpose is written down in the page's notes with its number.
5. `--select` narrows to one component (`--select ".plant-card"`) for fast loops; run the whole page before you finish.

`data` in the answer: `{ widths, counts: {check: n}, findings: [first 50], report, out, verdict }` plus `unknown`
(text colours over an image, which the maths cannot measure) and `total`. `verdict`: `clean` (nothing),
`minor` (only the soft checks: grid4, line-length, type-scale, colour-drift) or `slop` (any hard check). `ok` is false
for `minor` and `slop` alike: both are above tolerance.

## Files written into `out`

| file | what |
|---|---|
| `map-<width>.json` | every visible element: `selector`, `tag`, `box {x,y,w,h}`, `padding`/`margin` per side, `gap`, `radius` per corner, `font_size`, `line_height`, `font_weight`, `color`, effective `background` (`background_unknown` says why not), `text_length`, `chars_per_line`, `baseline` |
| `shot-<width>@2x.png` | the full page, device scale factor 2 |
| `findings.json` | every finding: `{ check, severity, width, selector, <numbers>, expected, fix, boxes, zoom }` |
| `report.md` | the above, worst first |
| `zoom/<nn>-<check>.png` | up to 40 cut-outs per width, in the order of the report |

## The checks, every formula and tolerance

Positions are CSS px on the page at scroll 0. `selector` is a path of up to three `tag#id.class` steps (geometry's).
A finding repeated by many elements with one selector is one finding with `count`.

**1 grid4** (soft). For every padding side, margin side and flex or grid gap given as a plain px length (a percentage,
`auto` and `normal` are skipped, read from `computedStyleMap`, so a computed 12.4 px from `3.1%` is not judged):
`d = |v| mod 4`, `off = min(d, 4 - d)`; a finding when `off > 0.5`. Ignored: 0 and |v| of 1 px or less (hairlines).
The sides of one element with the same value are one finding (`property: padding-top+padding-bottom`): `padding: 10px 16px`
is one slip, not two.
Why 4: every farm scale (`--ds-space-*`) is a multiple of 4; 0.5 absorbs sub-pixel layout rounding.

**2 rhythm** (hard). Siblings in a vertical stack: gap `g_i = top_(i+1) - bottom_i`. Population stdev of the gaps over
1 px with 3 or more siblings is a finding, listing the gaps. Which siblings: in a flex column or a grid, all in-flow
children (the gap there is one number); in a block, runs of peers with the same tag and class (a heading, a
paragraph and a button have different gaps by design). Not a stack (any child starts above the previous one's bottom,
as in a grid with columns): skipped, row-lock handles rows. Absolute, fixed and inline children are out.

**3 near-miss** (hard). Two siblings, one above the other (no vertical overlap): left edges, right edges, centres x.
Side by side (no horizontal overlap): tops, bottoms, centres y. If any of the three is within 1 px the pair is aligned
on purpose (a centred or top-aligned row passes). Otherwise the smallest difference of 1 to 3 px (inclusive) is
"almost aligned": a finding. Over 3 px is a different position, 0 to under 1 px is aligned.

**4 row-lock** (hard). In a flex row (not column) or a grid, children whose tops are within half their height of each
other form a row. (a) The row's children themselves: their tops differ over 1 px (their centres when the row has
`align-items: center`, their bottoms with `end`; skipped for `baseline` and for a child with its own `align-self`).
(b) Children of one kind (same tag and class): their descendants are matched by path (`div.plant__arch`,
`h3.plant__name`, up to four levels); for each path in 2 or more children, the tops (the text baseline where the element
has text, from the font's own ascent and descent) differ over 1 px: a finding listing each card's value and the spread.
This is the case of one card's arch starting 30 px lower than its neighbour's. Left out of (a) and (b): the current or
selected item of the set (`aria-current`, `aria-selected=true`, `aria-pressed=true`, `.is-active`, `.active`), which is drawn
apart on purpose (a raised active tab); the other items are still compared.

**5 nested-radius, small-target, small-text** (hard): `farm_geometry`'s own judge, unchanged: a child corner radius
not `max(parent radius - inset, 0.6 x parent radius)` (tolerance 2 px, small-piece size rule), a control under 44 x 44,
text under 11 px (guides/standards.md).

**6 contrast** (hard). WCAG 2.x. `L = 0.2126 R + 0.7152 G + 0.0722 B` on linearised sRGB
(`c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`), ratio `(L_hi + 0.05) / (L_lo + 0.05)`. Text colour, with its alpha
and the opacity of every ancestor, composited over the effective background: the layers up the ancestors to the first
opaque colour (white, the page canvas, when none), translucent layers composited from the bottom. Need 4.5, or 3 for
large text (24 px, or 18.66 px and weight 700 or more). Skipped: fully transparent text, disabled controls. **Unknown,
not a pass**: when a background image or gradient lies in the way, or an `img`, `video` or `canvas` lies under the
text's centre before the first opaque fill: reported as `unknown` (zoom it and judge by eye); it does not gate.

**7 type-scale** (soft). Distinct font sizes (to 0.1 px) of elements with their own text: more than 7 is a finding.
Neighbouring sizes with `next / this < 1.05` are a finding (too close to read as a step: 16 and 16.5 is 1.03).

**8 line-length** (soft). A block element with its own text and only inline children, 20 characters or more:
`cpl = characters / lines`, lines counted from the text's line boxes. Over 75 is a finding; under 30 is a finding for a
paragraph of more than 2 lines. The fix gives the width in px for 66 (or 45) characters from this font's measured
width per character.

**9 optical-centre** (hard). An icon (an `svg`, an `img`, or a class named icon, 64 px or less, no text) inside its holder
(a button, a link, or a box with a fill or border, within two levels, 160 px or less, no text, one icon): the icon's
centre against the centre of the holder's content box (border-box minus border and padding). More than 1 px off on
either axis is a finding with `dx` and `dy`. The box is measured, not the ink: a drawing with uneven ink inside its
own box is judged on the zoom.

**10 overflow** (hard). (a) `documentElement.scrollWidth > clientWidth + 1`: sideways scroll, with the widest boxes
that are not inside a clipping ancestor. (b) An element with its own text, `overflow-x: hidden|clip`, no ellipsis, and
`scrollWidth > clientWidth + 1`: clipped text. (c) `text-overflow: ellipsis` that is active (`scrollWidth >
clientWidth + 1`) on an element whose class or role reads as a name, title or heading (or an `h1` to `h6`): a name cut.

**11 colour-drift** (soft). Colours used solid (alpha 0.99 or more): text, backgrounds, borders. Every pair that is not
equal gets CIEDE2000 (Sharma, Wu, Dalal 2005, on CIE L\*a\*b\*, D65); a delta E under 3 is a finding: the eye cannot
tell the two, so the page holds one colour twice. The fix names the one used more.

**12 slop-stack** (hard). One element with a visible border, an outer box-shadow, a fill (colour or image) and a corner
radius, that holds text and is larger than 120 x 60: a card drawn four ways at once (guides/unslop, standards.md).

## Limits to know

- Not mapped: what is not drawn. Hidden, zero-size, anything under an ancestor of opacity 0 (a cross-faded face), and the far side of a flip card (under `backface-visibility: hidden`,
  a face whose composed transforms turn it away, `m33 < 0`).
- `report.md` lists at most 12 lines per soft check (worst first) and says how many more are in `findings.json`; the
  count table and `findings.json` hold them all. Hard checks are never cut.

- The probe reads the page as it settles (fonts loaded, network quiet). Content that appears after a click, a login or a
  scroll is not in it: log in or open the state first (give `target` the URL of that state), or write the state into a
  local file and point `target` at it.
- A cut-out larger than 2400 px a side is magnified less (down to 1x): its strip says the factor used.
- `contrast` measures the CSS, not the pixels: an effect the CSS cannot say (a filter, a blend mode) is judged on the zoom.
- The shot is the full page up to 16000 CSS px; a taller page stops there (the map does not).
