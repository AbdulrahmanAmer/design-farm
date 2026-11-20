# design-farm

A farm of design languages. You feed it reference images. It **measures** them, splits each one into
independent **facets** (palette, depth, shape, type, density), and keeps the components it finds as
**role-only React components** that work under any combination of facets. Each new reference adds options to
the axes, so the number of looks multiplies, including ones no reference ever had.

```bash
git clone --recurse-submodules https://github.com/AbdulrahmanAmer/design-farm.git
cd design-farm
npm install                       # then: pip install -r requirements.txt   (Pillow, for the pixel measures)
npm run doctor                    # Node 22.18+, node_modules; optional: Python + Pillow, Edge or Chrome, the submodule
node bin/farm.mjs serve           # the Studio on http://127.0.0.1:5178
node bin/farm.mjs help            # every operation
npm test                          # farm tests (Node) and measure tests (Python)
```

## Three ways in, one table of operations

| Face | For | Start |
|---|---|---|
| **Studio** | looking: references, styles (every facet as a swatch, mixed live), components on a stage in any look, recipes, languages, remix runs, the tools | `node bin/farm.mjs serve` |
| **MCP server** | agents: 20-odd tools, one purpose each, named `farm_<operation>` | `claude mcp add design-farm -- node <path>/bin/farm.mjs mcp` |
| **Command line** | scripts, and agents without MCP | `node bin/farm.mjs <operation> --key value` |

What it gets done, each as a path through the tools (`node bin/farm.mjs guide --job <name>`):

1. `unslop`: fix AI slop in an existing screen.
2. `component`: make a new component on the farm's tokens.
3. `harvest`: turn a reference image into a full design language.
4. `remix`: produce a new design language from farmed designs (new, measured against the reference, never a copy).
5. `knowledge`: use what the farm knows to create a new component.

The server has no model of its own: the agent's model makes the design decisions, and the farm gives it facts,
scaffolds, measured gates and the write into the registry. [docs/architecture.md](docs/architecture.md) says why.

## Using the library

```tsx
import { applyRecipe, recipes, Card, Button } from "./ui"; // ui/index.ts also pulls in tokens/index.css
applyRecipe(recipes["soft-cobalt"]);                         // or any { palette, depth, shape, type, density }
```

A project that cannot import the farm takes a language from `kits/` (plain HTML, CSS and SVG; run
`node bin/farm.mjs sync` once in a fresh copy, which builds them), or one flat token
file: `node bin/farm.mjs tokens_export --out ../site/theme.tokens.css --fonts --dark violet-night`.

What exists is not listed here, because lists in prose go stale: `node bin/farm.mjs list --kind facet` (or
`recipe`, `component`, `reference`, `language`, `remix`), or the Studio.

## Where things are

| Path | What |
|---|---|
| `farm/` | the core: the operation table and its three faces |
| `guides/` | the method for each job |
| `studio/` | the Studio app, the stage and the pages rebuilt from references |
| `tokens/` | `base.css` scales, `facets/{palette,depth,shape,type,density}`, `index.css`, `index.ts` (`applyRecipe`) |
| `ui/` | the component library: primitives, navigation, widgets, illustrations, each with examples |
| `refs/NNN-name/` | `notes.md` (measured against shipped, deviations). The image stays local: it is someone else's work |
| `remix/NNN-slug/` | one remix run: contract, directions, judgement, proof |
| `kits/<id>/` | a whole design language as plain files, with a specimen. Built ones commit only `RULES.md`; the rest is build output |
| `registry.json` | references, facets, recipes, components, languages, provenance |
| `measure/`, `scripts/` | the Python that reads pixels; maintenance scripts |
| `docs/` | [architecture](docs/architecture.md), [method](docs/method.md), [remix](docs/remix.md) |
| `AGENTS.md` | the entry for agents (Claude Code reads it through `CLAUDE.md`) |
| `vendor/screenshot-to-code` | upstream app, git submodule (MIT) |

## Licence

MIT, see [LICENSE](LICENSE) and [NOTICE](NOTICE). Third-party parts keep their own: `vendor/screenshot-to-code` is MIT (Abi Raja) and
`guides/unslop` is adapted from unslop, CC BY 4.0 (Damir Sokolovsky; keep the credit). Reference images are not included.
