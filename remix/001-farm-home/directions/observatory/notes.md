# observatory: a night instrument
Concept: the farm read like an observatory console: hairline bands, one phosphor green, and a field of 1,980 points (one per look) as the single organic shape.
KEEP
- one-hue: phosphor green (#3ddc97, hue 154) is the only saturated colour: the hero figure, the primary action, everything 004 brought. No status colour is used on the page.
- scarce-colour: green sits on the hero figure, one button, the outer ring of the field, five scale segments and the 004 station; the rest is green-black ground and grey-green ink.
- depth-is-now: every band is a hairline; the only glow (`--ds-shadow-accent`, `--ds-glow-text`) is the 004 station in the harvest log.
- steep-scale: hero 56px against 14px body (4x; 42px on a phone, 3x); one size between them (20px axis counts); labels 12px.
- one-irregular: the tilted spiral field (phyllotaxis, 1,980 points) crosses the hero rule; everything else is horizontal rules and rectangles.
- air: no cards, no fills; bands are open ground with text hung from rules.

DROP
- violet-lavender: dark green-black ground, green accent; no violet anywhere.
- wave-rail: no sidebar, no rail, no wave.
- framed-app: the page is the plane; bands run edge to edge, no window on a canvas.
- card-mosaic: no cards or grid mosaic; strata and one timeline strip; the hero is a sentence with no greeting.
- line-art: no illustration; the field is a data figure made only of points.
- soft-geometric-sans: monospace throughout (Cascadia Mono, then Consolas, then the system mono).
- pill-controls: radii 0 to 4px; rectangular buttons; no segmented control.

Recipe: palette=observatory-night (new) depth=observatory-glow (new) shape=observatory-square (new) type=observatory-mono (new) density=compact (farm facet).
Contrast (computed, WCAG): primary/canvas 16.09 · secondary/canvas 8.94 · muted/canvas 5.70 · accent text/canvas 11.56 · on-accent/accent 10.71 · in the lit station: primary 14.94, secondary 8.31, accent text 10.73.
Changed after the first render: the margin reset outweighed every block margin (now zero-specificity `:where`), so spacing was collapsed and the field did not cross the rule; field enlarged to 640px and hung 38px over the rule; "1,980 looks" kept on one line; recipes and components moved into the hero so all counts sit in the first viewport; ring tones stepped so the growth reads; phone segments made equal (three to a line) and log items aligned to the gutter.
Field encoding: rings are 360, 180, 720, 720 points = the palettes each reference brought (2, 1, 4, 4) x 180 looks per palette; derived from the brief's numbers, not printed on the page.
UNPROVEN: the measured checks (accent share, quiet share, structure and palette distance, distance to the other two directions) were not run by me; fallback fonts (Consolas and later) not rendered, Cascadia Mono was present; the new facets were not tried in the Mixer against other farm facets; hover and focus states not looked at; "no horizontal scroll" rests on measured boxes (widest right edge 374 of 390, 1328 of 1360), not on scrollWidth.
NOT DONE: no light counterpart of the palette; buttons have no targets (static page, no JavaScript); the time axis is four equal stations, not a true day scale.
