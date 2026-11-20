# Signs of slop, values, checklist

Condensed from unslop by Damir Sokolovsky (@heydamir), CC BY 4.0. Keep this credit in copies and adaptations.

## Signs to audit (one line each, with file and element)

- Colour: violet-to-blue or any hue gradient on surfaces, gradient text, coloured glows and shadows, radial
  washes and blobs behind content, neon borders, ten slightly different lavenders for text, accent on everything.
- Icons: emoji as icons or in labels, mixed icon sets, coloured icons, icons that add nothing.
- Copy: "Welcome back, Name! 👋", exclamation marks, hype (supercharge, seamless, unlock, magic, revolutionize,
  game-changing, AI-powered), "Loved by 10,000+ teams", "10x faster", `[X]` or `123,456` mock data,
  "Search anything...", periods on labels, "New ✨", "PRO", "Beta 🚀" badges.
- Type: 700-900 headings, UPPERCASE TRACKED LABELS, italic emphasis, negative tracking on small text, mixed number formats.
- Spacing: one-off values (`mt-[13px]`), unequal rows and paddings, labels off one line, a sidebar with random gaps.
- Layout: everything centred and stacked, a narrow centred column for an app, a row of equal cards, a hero with
  three buttons, a dead empty band on the first screen.
- Details: everything a pill, glowing count pills, rainbow bars in one series, sparklines in every stat card,
  gradient-with-glow active states, gradient wordmark or sparkle-tile logo.
- Visuals: glossy blobs, orbs, nebulas, floating cubes, glowing grids, holographic brains and robots.
- Motion: `animate-pulse`/`animate-ping` on things that are not live, shimmer, breathing glows, parallax,
  `hover:scale` on cards, bouncy springs, animated width/height/top/left.

## Values

- Spacing: multiples of 4 (2 for nudges inside small controls). Compact panels 16, cards 20-24, page edges 24-32.
  Nav rows 32-36 tall with 2-4 between; a section label 24 above and 8 below.
- Colour: one neutral ramp (graphite, warm or ink), three text roles, one accent; semantic colours toned down;
  hairlines = text colour at 6-10 % opacity; dark themes get depth from surface steps, not shadows.
- Icons: 16 or 18 px, 1.5 stroke, fixed box width, 8 or 10 gap to the label.
- Type: a few sizes from one scale; weights 400 and 500; `tabular-nums`; sentence case.
- Radius: controls 8-10, cards 12-16, panels 14-20; inner = outer minus padding, never under 4.
- Motion: transition colour, background, border, opacity and transform by name; one easing; short for feedback,
  a little longer for entrances; one fade-and-rise on load with a small stagger.

## Checklist

- [ ] Direction written and every pass follows it
- [ ] Spacing on the 4 px scale, equal things equal, icons, labels and numbers in aligned columns
- [ ] One tinted neutral ramp, three text roles, one accent with enough contrast
- [ ] No hue gradients, gradient text, glows, coloured shadows or blobs (owner's approved looks excepted)
- [ ] No emoji left; one icon set at one size and stroke
- [ ] Type chosen for the character, weights 400-600, no tracked uppercase, no italic, no negative tracking on small text
- [ ] No exclamation marks, trailing periods on short strings, greeting headline or unverified claims
- [ ] Numbers in one format with tabular figures; nested radii add up
- [ ] A hero has a real visual or a product preview with a moment; first screen composed with no dead band
- [ ] Desktop and phone layouts both checked in a render
- [ ] No looping or bouncy motion, one easing curve, no animated layout properties
- [ ] Template check: with another product's name, would it still fit? If yes, push the direction harder
