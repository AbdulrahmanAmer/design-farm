# design-farm

A farm of design languages. You feed it reference images. It **measures** them, splits each one into
independent **facets** (palette, depth, shape, type, density), and keeps the components it finds as
**role-only React components** that work under any combination of facets. Each new reference adds options to
the axes, so the number of looks multiplies, including ones no reference ever had.

Version 0.2.1. Today it holds 16 references, 21 palettes, 5 depths, 5 shapes, 7 types and 3 densities
(11,025 looks), 21 recipes, 57 components and 5 languages. `node bin/farm.mjs status` gives the current figures.

## Install

```bash
git clone --recurse-submodules https://github.com/AbdulrahmanAmer/design-farm.git
cd design-farm
npm install                       # Node 22.18+; runs scripts/setup.mjs
pip install -r requirements.txt   # Pillow, for the pixel measures (measure_image, compare, remix_check)
npm run doctor                    # checks Node, node_modules, Python + Pillow, Edge or Chrome, the submodule
node bin/farm.mjs sync            # builds the languages in kits/ (build output, not committed)
node bin/farm.mjs status          # what the farm holds; "registry and files agree" means ready
```

## Three ways in, one table of operations

Every operation exists three times from one table (`farm/ops/`):

| Face | For | Start |
|---|---|---|
| **Studio** | looking: references, styles (every facet as a swatch, mixed live), components on a stage in any look, recipes, languages, remix runs, the tools | `node bin/farm.mjs serve` → http://127.0.0.1:5178 |
| **MCP server** | agents: 28 tools named `farm_<operation>` | `claude mcp add design-farm -- node <path>/bin/farm.mjs mcp` |
| **Command line** | scripts, and agents without MCP | `node bin/farm.mjs <operation> --key value` |

Every operation answers `{ ok, summary, data, changed, next }`: `changed` lists every file it wrote, `next`
what usually follows. A refusal says what to do instead.

**Command-line form.** `node bin/farm.mjs <operation> --help` shows an operation's inputs. Inputs are
`--key value`; an input with an underscore also takes hyphens (`--out-dir`, `--variant-of`); an array is a
comma list or a repeated flag (`--widths 1360,390`), an object is JSON (`--mix '{"palette":"ink"}'`); or pass everything at once with `--input '{...}'`.
Below, `farm` stands for `node bin/farm.mjs` (or `npm run farm --`).

## The jobs

Each job is a path through the operations. `farm guide --job <name>` prints its numbered steps. Agents start with
[`.claude/skills/design-farm/SKILL.md`](.claude/skills/design-farm/SKILL.md): every capability and the order that makes it work.

| Job | Use it to | Starts with |
|---|---|---|
| `unslop` | fix an AI-looking screen | `farm guide --job unslop`, then `farm slop_audit --path <file or folder>` |
| `component` | make a new component on the farm's tokens | `farm search --query "<words>"`, then `farm component_new` |
| `harvest` | turn a reference image into a design language | `farm ref_add`, then `farm measure_image` |
| `remix` | make a new language from farmed designs: new, measured, never a copy | `farm remix_start` |
| `knowledge` | create a component from what the farm already knows | `farm search`, `farm get` |
| `style-sheet` | turn references (and the app as it is) into a design system and style sheet for an app | `farm guide --job style-sheet`: harvest each reference first, then blend or remix |

Order matters: a reference must be **harvested** (image-to-code rebuild, then facets) before it can be blended or
remixed; `remix_start` refuses one that is not.

The server has no model of its own: the agent's model makes the design decisions, and the farm gives it facts,
scaffolds, measured gates and the write into the registry. [docs/architecture.md](docs/architecture.md) says why.

## Blended languages

A language does not have to come from one reference. A facet can **blend** several: the registry lists them
under `blend`, and a language records every reference it drew on. Two are in the farm now:

- `map-lens` (kit `kits/map-lens`): palette blended from 013 workflow node cards, 016 Nightshift app, 015 Whimsical
  templates and 003 Lens glass; glass depth from 003, type from Nightshift, diagram marks from 013, 014 and 015.
  Night partner `map-lens-night`. `kits/map-lens/blend-b/` keeps the alternative that was rendered and not picked.
- `schematic` (kit `kits/schematic-reference`): palette blended from 006 system map, 008 Carbon and 013 node cards.

```bash
farm get --kind facet --id palette/map-lens      # its roles and the references it blends
farm get --kind language --id map-lens           # the language, its recipe and every reference behind it
farm render --show page:dashboard --recipe map-lens --widths 1360,390
farm language_build --id my-blend --recipe <recipe> --dark <night-recipe>   # a blend of your own, as a kit
```

## Every operation

### Read

| Operation | Use it to | Example |
|---|---|---|
| `status` | see what the farm holds and whether registry.json and the files agree | `farm status` |
| `guide` | read the method for a job | `farm guide --job harvest` |
| `list` | list one kind: reference, facet, recipe, component, language, remix | `farm list --kind facet --axis palette` |
| `get` | read one item in full (also `principle`: a remix KEEP line) | `farm get --kind recipe --id quiet-ink` |
| `search` | find items by words before making anything new | `farm search --query "dense table" --kinds component,recipe` |
| `component_code` | read a component's TSX, CSS and example to reuse or port | `farm component_code --name Button` |
| `tokens` | get the `--ds-*` roles of one look, as JSON or a `:root` block | `farm tokens --recipe quiet-ink --mix '{"palette":"ember"}' --format css` |

### Check

| Operation | Use it to | Example |
|---|---|---|
| `slop_audit` | find the signs of AI slop in a screen (33 rules, nine signs) | `farm slop_audit --path src/pages --allow glass` |
| `lint` | check CSS and TSX against the farm's rules (roles only, `ds-` BEM, labels) | `farm lint --files ui/components/widgets` |
| `contrast` | WCAG contrast of a palette, recipe or CSS file | `farm contrast --facet palette/ink` |
| `measure_image` | turn an image into numbers: palette, accent, tone (optionally a crop) | `farm measure_image --image refs/001-x/reference.png --crop 0,0,400,300` |
| `compare` | measure how far a render is from a reference: NEW, RESKIN, PALETTE-LIFT, COPY | `farm compare --a ref.png --b mine.png` |
| `curve` | solve SVG cubic-curve geometry instead of guessing offsets | `farm curve --command rail --width 104 --item 44` |

### Write

| Operation | Use it to | Example |
|---|---|---|
| `render` | render a PNG of a local page, an HTML file, or the stage in any look | `farm render --show component:Button --recipe quiet-ink --widths 1360,390` |
| `compare_sheet` | put a reference and your render side by side with their distance | `farm compare_sheet --a a.png --b b.png --out shots/compare/a-b.png` |
| `tokens_export` | write every token as one CSS file for a project that cannot import the farm | `farm tokens_export --out ../site/theme.tokens.css --fonts --dark violet-night` |
| `component_new` | scaffold a role-only component (refuses a near match: variant first) | `farm component_new --name LedgerSlip --layer widget --purpose "..."` |
| `component_variant` | record a variant you added to an existing component | `farm component_variant --name Button --variant link` |
| `component_done` | take a component off draft once its example and lint pass | `farm component_done --name LedgerSlip` |
| `ref_add` | take a reference image in (the image stays local, notes are committed) | `farm ref_add --image ~/shot.png --slug acme-board --title "Acme board" --origin "<url>"` |
| `facet_add` | add a facet you wrote to an axis (checks roles and contrast); `--blend` names every reference a mixed facet draws on | `farm facet_add --axis palette --id dusk --file dusk.css --ref 018-acme-board` |
| `recipe_add` | name a mix of five facets | `farm recipe_add --name dusk-soft --palette dusk --depth flat --shape soft --type manrope --density comfortable` |
| `remix_start` | open a remix run from a reference | `farm remix_start --ref 001-planify-dashboard --slug farm-home` |
| `remix_check` | measure every direction of a run against its reference | `farm remix_check --run 001-farm-home --reference refs/001-planify-dashboard/reference.png` |
| `remix_bank` | bank the direction that was picked as facets and a recipe | `farm remix_bank --run 001-farm-home --direction ledger --status picked` |
| `language_build` | build a whole language (kit) from a recipe: tokens, components, specimen | `farm language_build --id ledger --recipe ledger --dark ledger-night` |
| `sync` | regenerate what derives from registry.json (`--check` only reports) | `farm sync` |
| `registry_merge` | merge another worktree's registry.json | `farm registry_merge --other ../farm-b/registry.json --prefer ours` |

### Servers

```bash
farm serve [--port 5178] [--look <recipe>]   # the Studio; the stage is /stage.html?show=component:Button
farm mcp                                     # the MCP server on stdio
farm help                                    # every operation, by kind, with the jobs it serves
```

## npm scripts

| Script | Does |
|---|---|
| `npm run doctor` | checks the machine (Node, Python + Pillow, a browser, the submodule) |
| `npm run dev` | the Studio (same as `farm serve`) |
| `npm run typecheck` | TypeScript over the library and the farm |
| `npm test` | farm tests (Node) and measure tests (Python) |
| `npm run build` | typecheck, then the Studio build into `dist/` |
| `npm run palette -- <image>` / `npm run remix -- ...` | the Python measures directly |
| `npm run farm -- <operation> ...` | the command line |

## Using the library

```tsx
import { applyRecipe, recipes, Card, Button } from "./ui"; // ui/index.ts also pulls in tokens/index.css
applyRecipe(recipes["soft-cobalt"]);                         // or any { palette, depth, shape, type, density }
```

A project that cannot import the farm takes a language from `kits/` (plain HTML, CSS and SVG; run
`farm sync` once in a fresh copy, which builds them), or one flat token file with `farm tokens_export`.

What exists is not listed in prose, because lists go stale: `farm list --kind <kind>`, or the Studio.

## Where things are

| Path | What |
|---|---|
| `farm/` | the core: the operation table (`ops.ts`, `ops/`) and its three faces (`cli.ts`, `mcp.ts`, `studio.ts`) |
| `guides/` | the method for each job |
| `studio/` | the Studio app, the stage and the pages rebuilt from references |
| `tokens/` | `base.css` scales, `facets/{palette,depth,shape,type,density}`, `index.css`, `index.ts` (`applyRecipe`) |
| `ui/` | the component library: primitives, navigation, widgets, illustrations, each with examples |
| `refs/NNN-name/` | `notes.md` (measured against shipped, deviations). The image stays local: it is someone else's work |
| `remix/NNN-slug/` | one remix run: contract, directions, judgement, proof |
| `kits/<id>/` | a whole design language as plain files. Built ones commit only `RULES.md`; the rest is build output |
| `registry.json` | references, facets, recipes, components, languages, provenance; written only by operations |
| `measure/`, `scripts/` | the Python that reads pixels; maintenance scripts |
| `docs/` | [architecture](docs/architecture.md), [method](docs/method.md), [remix](docs/remix.md) |
| `AGENTS.md` | the entry for agents (Claude Code reads it through `CLAUDE.md`) |
| `vendor/screenshot-to-code` | upstream app, git submodule (MIT) |

## Licence

MIT, see [LICENSE](LICENSE) and [NOTICE](NOTICE). Third-party parts keep their own: `vendor/screenshot-to-code` is MIT (Abi Raja) and
`guides/unslop` is adapted from unslop, CC BY 4.0 (Damir Sokolovsky; keep the credit). Reference images are not included.
