---
name: unslop
license: CC-BY-4.0
description: Turns vibecoded, AI-looking UI into a designed interface with its own character. Finds a direction from the product itself, then fixes spacing, color, icons, copy, type, layout, details, visuals and motion in that order, and can generate a real hero visual with an image tool when one is available. Use when the user asks to unslop, polish, clean up or redesign a screen so it stops looking AI-generated, or when a UI shows the usual tells like purple gradients, glows, gradient text, emoji labels, "New ✨" badges, glossy blobs, uppercase tracked labels, pulsing elements or uneven spacing. Works on React, Tailwind, HTML and CSS, for dashboards, apps and landing pages.
---

# unslop

The method lives in the farm, in one copy, so it cannot drift from the tools:

- With the design-farm MCP: call `farm_guide` with job `unslop` and follow its steps; each step names its tool.
- Without it: `node bin/farm.mjs guide --job unslop` from the farm folder (the same text is `guides/unslop.md`),
  and every tool is a command: `node bin/farm.mjs help`.

Adapted from **unslop by Damir Sokolovsky** (@heydamir, heydamir.design/unslop), CC BY 4.0; keep this credit in
any copy. The full upstream method, its value tables, reference images and story-video scripts are in
`guides/unslop/` (`upstream.md`, `signs.md`, `tokens.md`, `effects.md`, `visuals.md`, `refs.md`, `scripts/`).
