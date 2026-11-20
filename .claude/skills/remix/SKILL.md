---
name: remix
description: Take real inspiration from a reference and produce something new, not a copy. Writes an inspiration contract (principles to keep with checks, signature to drop), has 3 or 4 deliberately different directions built in a clean room from farm tokens, measures each render against the reference with measure/remix.py (structure and palette, RESKIN / PALETTE-LIFT / COPY are rejected), then judges and banks the pick as new facets. Use when the owner says "remix", "be inspired by", "something new from this", "don't copy it", or wants several new directions from a reference. Not for a faithful rebuild (harvest, screenshot-to-code).
---

# remix

The method lives in the farm, in one copy, so it cannot drift from the tools:

- With the design-farm MCP: call `farm_guide` with job `remix` and follow its steps; each step names its tool.
- Without it: `node bin/farm.mjs guide --job remix` from the farm folder (the same text is `guides/remix.md`),
  and every tool is a command: `node bin/farm.mjs help`.

The reasoning behind the method (why a clean room, why these measures, what was rejected) is in `docs/remix.md`.
