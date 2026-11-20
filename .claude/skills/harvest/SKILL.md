---
name: harvest
description: Grow design-farm from a reference image. Extracts the image's design language into facet tokens (palette, depth, shape, type, density), maps it onto existing roles, adds only the genuinely new components or variants, rebuilds the reference as a page of library components, verifies it in a browser, and records provenance. Use when the owner hands over a screenshot, Dribbble shot or mockup to "add to the farm", "harvest", "extract components from", or "reskin with this style". Also use before writing any front-end from scratch, to reuse what the farm already holds.
---

# harvest

The method lives in the farm, in one copy, so it cannot drift from the tools:

- With the design-farm MCP: call `farm_guide` with job `harvest` and follow its steps; each step names its tool.
- Without it: `node bin/farm.mjs guide --job harvest` from the farm folder (the same text is `guides/harvest.md`),
  and every tool is a command: `node bin/farm.mjs help`.

Before writing any front-end from scratch, ask the farm first: `farm_search` and `farm_get` (or
`node bin/farm.mjs search --query "…"`). New UI that does not reuse the farm is a smell. For a pixel-faithful
rebuild of one screen, the `screenshot-to-code` skill sits next to this one.
