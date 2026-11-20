# marquee · Farm home (remix 001-farm-home), built clean-room from contract.json on 2026-11-20 (round 2)
Concept: a two-tone poster. A pinned third of ink says what the farm holds in one sentence; a bone field lists what came in as square blocks with one quarter-round corner; saffron marks only "here" and "do this".

- KEEP one-hue: saffron (hue 44) on the bloom, the 004 quarter and the primary action; everything else is ink or bone. No status colour on the page.
- KEEP scarce-colour: three saffron areas; the gate measured 0.0515 in round 1, round 2 is about 6 % by my arithmetic (the 004 quarter is larger than the old disc). UNPROVEN by the gate.
- KEEP depth-is-now: every row is a hairline block; only 004 "Came in last" has a surface and a shadow (`--ds-shadow-3` of the new depth).
- KEEP steep-scale: hero 59 px on a 16 px body (3.7x); one size between them (26 px: row numbers, the 004 title, the three figures); labels 14 px.
- KEEP one-irregular: the bloom, one closed curve through five spokes whose lengths are the axis counts (11, 5, 4, 3, 3), one seed per facet. All else is a straight seam, square blocks with one circular quarter, and one rule.
- KEEP air: one seam, four rows, one rule; the middle of the ink panel and the lower part of the field are undisturbed.
- DROP violet-lavender: ink #171612, bone #e3e1da, saffron #f5b90f. No violet, no white canvas.
- DROP wave-rail: the panel is a third of the screen with a straight edge; nothing crosses the seam.
- DROP framed-app: full-bleed halves, no window, no outer radius, no canvas behind.
- DROP card-mosaic: one list in one column; no card grid; the sentence is set from the bottom of the panel, not as a greeting above cards.
- DROP line-art: no illustration; the only drawing is a solid data shape with dots.
- DROP soft-geometric-sans: Bahnschrift on its width axis (75 display, 87.5 text), weight 600 for display.
- DROP pill-controls: no pill, no stadium, no disc, no segmented control. Every scale radius is 0; a block rounds exactly one corner (top right) as a quarter-circle. `--ds-radius-pill` is not used.

Recipe: palette=marquee-saffron (new) · depth=marquee-one-lift (new: flat hairlines plus one lift) · shape=marquee-quarter (new, round 2) · type=marquee-din (new) · density=roomy (farm).
New roles: `--ds-text-inverse-secondary`, `--ds-border-inverse`, `--ds-bg-inverse-hover`, `--ds-border-focus-inverse`, `--ds-shadow-control-inverse`, `--ds-radius-quarter`, `--ds-corner-block`, `--ds-corner-badge`, `--ds-font-stretch-display`, `--ds-font-stretch-text`, `--ds-weight-display`, `--ds-text-hero`, `--ds-leading-hero`.
Contrast (WCAG, computed by hand): secondary #55524a on bone #e3e1da 5.95 (worst pair in use) · secondary on surface #f8f7f2 7.27 · primary on bone 13.8 · bone text #e9e7e0 on ink 14.6 · #a8a59b on ink 7.35 · ink on saffron 10.2. Saffron is never text on bone.
Round 1, after the first render: hero sized to the panel width (cqi) so the actions stay in the 900 px viewport; zero-specificity reset; rows 104 / 160 px; split from 64rem; the 004 detail line runs under the date.
Round 2 (judge): shape facet replaced (capsule to marquee-quarter): rows, buttons and the 004 badge are square blocks with one quarter-round corner, the badge flush with the block's end. Hero: three set lines (clause / clause / noun) at 15.5cqi with leading 1 instead of four at 0.92, so no line holds one word and no descender meets an ascender; sentence and actions are set from the bottom of the panel.

UNPROVEN: the gate's numbers for round 2 (accent share, quiet, structure, palette, sibling distances; the seam did not move); no horizontal scroll judged by eye, scrollWidth not measured; fallback faces (only Bahnschrift rendered); widths between 391 and 1359 px; focus and hover not looked at; no screen-reader pass.
NOT DONE: no dark variant of the palette; the three actions are anchors without targets (static page); recipe names and the facet names per axis are not listed on the screen.
