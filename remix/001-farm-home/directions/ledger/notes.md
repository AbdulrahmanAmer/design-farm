# ledger — Farm home as a printed page of accounts
Concept: the farm written as a ledger. One sentence states the balance ("Four references in, 1,980 looks out."), the five axes are a sum under it, and the last harvest is a receipt slip lying on the page.

- KEEP one-hue: vermilion (hue 10) only, on the ring, the primary action, the slip stub and the "latest" marks; ink does the rest. Highlight and selected roles fold into the same family.
- KEEP scarce-colour: my own pixel count on shot-1360.png gives 2.35 % saturated accent, 0 % in any other hue (10.07 % on the phone's first screen).
- KEEP depth-is-now: the page is the farm's `flat` depth; the only shadow (`--ds-shadow-now`) is on the slip for reference 004, the latest entry.
- KEEP steep-scale: hero 84 px against 16 px body (5.25x; 48 px against 16 px on the phone, 3x); one size between them (26 px figures); labels 14 px.
- KEEP one-irregular: the pen ring round "1,980 looks", a hand-shaped broad-nib loop that overshoots its start. Everything else is rules and right angles.
- KEEP air: 86.5 % of the 1360x900 render is untouched paper (same count); the top-right of the first screen is left empty on purpose.

- DROP violet-lavender: warm paper #f3ecdf, iron-gall ink #211b15, vermilion #c5391c. No violet, no cool tint.
- DROP wave-rail: no rail, no navigation column. The left margin holds three italic labels and is otherwise empty.
- DROP framed-app: the paper is the viewport; there is no window, frame or tinted canvas behind it.
- DROP card-mosaic: one column of rows and rules; a single slip, which lies across two rules of the sum instead of sitting in a grid.
- DROP line-art: no illustration. The only drawing is the ring, and it is a mark on the number, not a picture.
- DROP soft-geometric-sans: serif throughout (Sitka Banner for display, Sitka Text for text; Palatino, Georgia fallbacks), weights 400 and 600.
- DROP pill-controls: farm `crisp` shape (3 px on the button and slip), text links with a 1 px underline, no segmented control.

Recipe: palette=ledger-paper (new) · depth=flat (farm) · shape=crisp (farm) · type=ledger-serif (new) · density=comfortable (farm). New roles in facets.css: `--ds-shadow-now`, `--ds-rule-strong`, `--ds-text-hero`, `--ds-leading-hero`, `--ds-tracking-hero`.

Contrast (WCAG, computed): ink on paper 14.51 · secondary on paper 6.60 · ink on slip 16.08 · secondary on slip 7.31 · accent text on paper 5.48 · on-accent on vermilion 5.08 (worst pair used for text) · on-accent on hover 6.51. `--ds-text-muted` is 3.33 on paper and is not used for text on this page.

Changed after the first render: (1) the ring cut through the "s" and the digit tops, so it was redrawn as a superellipse, given more height, and the hero leading went from 1.04 to 1.1; (2) the slip's bottom edge touched the first rule of the sum, so it moved down to lie across two rules and went flush with the right edge; (3) a reset rule outranked every block's own margin and padding (the stub number sat 20 px too high), now zero-specificity; (4) the slip breakpoint went from 1180 to 1336 px, because between them it would have covered the palette names; (5) the recipes row got the full measure.
UNPROVEN: distance to the reference on structure and palette (clean room, not measurable from here); the judge's own accent and quiet metrics (the figures above are my counter: saturation 0.45 or more, ground within 12 levels); widths other than 390 and 1360 (the 1336 px switch is reasoned, not rendered); hover and focus states; the fallback serifs (Sitka resolved on this laptop); a screen reader pass.
NOT DONE: no dark partner palette; the three actions link to placeholder anchors; nothing registered in registry.json; the multiplication and equals signs are small beside the figures and would get their own drawn glyphs with more time.
