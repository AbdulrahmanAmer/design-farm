# Job 1: fix AI slop in an existing screen

Adapted from **unslop by Damir Sokolovsky** (@heydamir, heydamir.design/unslop), CC BY 4.0; keep this credit in any
copy. The signs, values and checklist in short: `guides/unslop/short.md`. The full upstream method and its notes:
`guides/unslop/upstream.md`, `signs.md`, `tokens.md`, `effects.md`, `visuals.md`.

Slop spreads colour and effects over the chrome. Craft keeps the chrome quiet and puts the richness into one or
two moments of content. Keep the product: features, content and section order stay; every size, colour, word and
image becomes deliberate.

## Steps

1. **Look.** `farm_render` the screen at 1280 and 390 and judge what people see, not only the code. Only a
   screenshot? Rebuild it as one static HTML file first and treat that as the original.
2. **Audit.** `farm_slop_audit` on the file or folder: one finding per sign, with file, line and the fix. It
   reports signs; it does not judge taste. `allow` skips a rule the owner's approved looks use on purpose (`glass`).
3. **Size the job** from the verdict. `heavy`: all nine passes. `light`: fix only what the audit found; keep
   brand, palette, type and layout. `none`: say so, suggest at most three refinements with exact values.
4. **Direction, in five lines**, before any fix: Product (one plain sentence), Character (two or three concrete
   words; never clean, modern, sleek, minimal, premium), World (the place or material it belongs to), Moments
   (one or two places that get rich colour and detail), Signature (one small detail only this product has).
5. **Nine passes, in this order, each across the whole screen**: spacing (4 px grid, equal things equal), colour
   (one tinted neutral ramp, three text roles, one accent used rarely at 4.5:1), icons (one line set, one size),
   copy (says what it does for whom; no hype, no exclamation marks), type (one family, weights 400 to 600,
   sentence case, tabular numbers), layout (real app proportions; one primary action), details (nested radii add
   up; one main chart), visuals (a hero shows something true), motion (no loops; one easing).
   When the screen can use the farm, take the values from it: `farm_search` a recipe, `farm_tokens` for its roles.
6. **Check.** `farm_slop_audit` again (the count must fall to zero or to what was allowed on purpose), then
   `farm_render` again and compare with step 1. Last test: swap in another product's name. If the screen still
   fits, push the direction harder.
7. **Report** the direction, a few lines per pass, the before and after renders, and what is UNPROVEN.

## The owner's rules win over the generic ones

- His approved looks are a brand, not slop: the Nightshift cards and wave rail stay; liquid glass is wanted on
  the router phone app. Nightshift's WebView2 host: never `backdrop-filter`.
- Never rename the product, invent features, claims or data, or swap one trend for another.
- The direction, any logo and any SVG scene are visual design: they go to the strongest design model available.
