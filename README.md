# design-farm

A farm of design languages. You feed it reference images. It **measures** them, splits each one into
independent **facets** (palette, depth, shape, type, density), and keeps the components it finds as
**role-only React components** that work under any combination of facets. Each new reference adds options to
the axes, so the number of looks multiplies, including ones no reference ever had.

Version 0.3.1. Today it holds 20 references, 25 palettes, 8 depths, 7 shapes, 10 types and 3 densities
(42,000 looks), 24 recipes, 58 components and 5 languages. `node bin/farm.mjs status` gives the current figures.

## Install

```bash
git clone --recurse-submodules https://github.com/AbdulrahmanAmer/design-farm.git
cd design-farm
npm install                       # Node 22.18+; runs scripts/setup.mjs
pip install -r requirements.txt   # Pillow (Python 3.11 or newer), for the pixel measures (measure_image, compare, remix_check)
npm run doctor                    # checks Node, node_modules, Python + Pillow, Edge or Chrome, the submodule
node bin/farm.mjs sync            # builds the languages in kits/ (build output, not committed)
node bin/farm.mjs status          # what the farm holds; "registry and files agree" means ready
```

## New in 0.3.1

- **A house may be written in Tailwind.** `house.json` takes `classes`, the project's finished style sheet, and the report reads
  every class list through it: how many looks the keys, fields and sheets have, which are nearly the same, which values are no
  token ([docs/house.md](docs/house.md)).
- **No silent 0.** Class lists that no named sheet explains, lists put together at run time and colours that cannot be read are
  counted and named, with what to do.
- **Differences beyond rest.** Two looks that differ on hover, on focus, when pressed or off, in dark or on another screen width are named
  with that state. Two equal looks inside one part are a finding of the report.
- **Today's colours.** `oklch`, `oklab`, `color-mix` in oklab and every way to write transparency; tokens in `@theme`.
- **Rounds** draw a Tailwind 4 part as it looks, new classes of a candidate included, look at its class lists, and refuse to show a
  picture that would miss them. What the house refuses today already is not held against a candidate.
- **Results where they belong.** `farm details`, `farm render` and `farm compare_sheet` write into a full path outside the farm when the folder is
  new, empty or holds an earlier result of the same command. `farm render` also attaches to a browser that is already signed in (`browser`).
- **One count.** `farm geometry` and `farm details` count the same small targets, and Pillow is found when it is installed for the user only.

## New in 0.3.0

- **A house for every project.** One place for its look, its parts and its words; pages only take from it. `farm house_new`
  makes a new project with its house, and an app that already stands gets one by writing `house.json` ([docs/house.md](docs/house.md)).
- **Rounds that a human decides.** A candidate is laid beside the real part, measured in a real browser, and shown next to
  today's version. The person who owns the project takes one or keeps what is there. Every version stays in the history, with
  its picture and the reason, and any of them can come back.
- **Details.** `farm details` maps every element of a page in a real browser, runs twelve checks that are each a number,
  and cuts out and magnifies every finding.
- **Geometry.** `farm geometry` checks nested corners, touch targets of 44 px and text of at least 11 px.
- **The design guard.** A hook for Claude Code that stops a write when it brings in a design default (a decorative ring, a
  sticker edge, a two-stop wash, a border and a shadow on every card), and that keeps a look inside its project's house.
- Four new references with their facets (018, 019, 020 and 022), and measured component standards in
  [guides/standards.md](guides/standards.md).

`tokens_export` is gone: a project takes a look into its house instead of a flat copy of every token. In the library, `Button`
takes `width="full"` instead of `fullWidth`, `Card` takes `press="lift"` instead of `interactive`, and `StatusDot` takes
`ring="halo"` instead of `ring`.

## Three ways in, one table of operations

Every operation exists three times from one table (`farm/ops/`):

| Face | For | Start |
|---|---|---|
| **Studio** | looking: references, styles (every facet as a swatch, mixed live), components on a stage in any look, recipes, languages, remix runs, rounds, the tools | `node bin/farm.mjs serve` → http://127.0.0.1:5178 |
| **MCP server** | agents: tools named `farm_<operation>` | `claude mcp add design-farm -- node <path>/bin/farm.mjs mcp` |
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
| `style-sheet` | turn references (and the app as it is) into the look of an app's house | `farm guide --job style-sheet`: harvest each reference first, then blend or remix |
| `details` | check a screen to the pixel: every element measured in a real browser, twelve number checks, a magnified cut-out of every finding | `farm details --target <page> --widths 390,820,1440` |
| `house` | give a project one house for its look, see and measure its real parts, and make them better in rounds a human decides | `farm house_new --dir ../app --name "App" --recipe quiet-ink`, or `farm house --project ../app` |

Order matters: a reference must be **harvested** (image-to-code rebuild, then facets) before it can be blended or
remixed; `remix_start` refuses one that is not.

The server has no model of its own: the agent's model makes the design decisions, and the farm gives it facts,
scaffolds, measured gates and the write into the registry. [docs/architecture.md](docs/architecture.md) says why.

## A house, and rounds that make it better

```bash
farm house_new --dir ../app --name "App" --recipe quiet-ink                  # a new project: parts, maker, gate, stage, two pages
(cd ../app && npm install && git init && git add -A && git commit -m start)    # rounds bring old versions back from git
farm house_report --project ../app                                           # what is there, by number, and where a round pays first
farm round_try --project ../app --piece button --id a --by me --says "Keys a finger hits"   # a copy beside the part; change it
farm round_check --project ../app --piece button                             # measure it; a red candidate is never shown
farm serve                                                                   # Rounds: today beside the candidates
```

The farm refuses an agent's approval of its own work. A decision counts in one of two ways: the person who owns the project presses a key
in the Studio and types a PIN only they know, or they answer in a Claude Code chat ("take 2", "keep today's") and the agent
passes on those exact words. The farm then looks for the words in the chat records Claude Code keeps on the same
machine; it counts only what a person typed after the round was shown, and nothing leaves the machine. It is a lock
against a shortcut, not against a thief: [docs/architecture.md](docs/architecture.md) says what it does not stop.

## The design guard

`.claude/settings.json` runs `scripts/design-guard.mjs` after every write Claude Code makes in this folder. In the farm it stops a
stylesheet or page under `remix/`, `ui/`, `studio/` or `kits/` that brings in a design default. In a project with a house it says
when a look is written outside the house; `"guard": "block"` in `house.json` makes it refuse. It judges only what the write brought
in, and when it cannot read something it stays silent.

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
farm language_build --id my-blend --recipe <recipe> --dark <night-recipe>   # a blend of your own, with its rules, to look at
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
| `component_code` | read a component's TSX, CSS and example | `farm component_code --name Button` |
| `house` | read a project's house: parts, states, pages, versions, look-alikes, what its gate refuses | `farm house --project ../app` |
| `round_pick` | see which part deserves a round, and why by number | `farm round_pick --project ../app` |
| `round_history` | see every version of a part, who made it and what the owner said | `farm round_history --project ../app --piece button` |
| `tokens` | get the `--ds-*` roles of one look, as JSON or a `:root` block | `farm tokens --recipe quiet-ink --mix '{"palette":"ember"}' --format css` |

### Check

| Operation | Use it to | Example |
|---|---|---|
| `slop_audit` | find the signs of AI slop in a screen (38 rules, ten signs) | `farm slop_audit --path src/pages --allow glass` |
| `lint` | check CSS and TSX against the farm's rules (roles only, `ds-` BEM, labels) | `farm lint --files ui/components/widgets` |
| `contrast` | WCAG contrast of a palette, recipe or CSS file | `farm contrast --facet palette/ink` |
| `measure_image` | turn an image into numbers: palette, accent, tone (optionally a crop) | `farm measure_image --image refs/001-x/reference.png --crop 0,0,400,300` |
| `compare` | measure how far a render is from a reference: NEW, RESKIN, PALETTE-LIFT, COPY | `farm compare --a ref.png --b mine.png` |
| `geometry` | check nested corners, touch targets and text size on a page or a part of a house | `farm geometry --target page.html --widths 390` |
| `curve` | solve SVG cubic-curve geometry instead of guessing offsets | `farm curve --command rail --width 104 --item 44` |

### Write

| Operation | Use it to | Example |
|---|---|---|
| `render` | render a PNG of a local page, an HTML file, or the stage in any look | `farm render --show component:Button --recipe quiet-ink --widths 1360,390` |
| `compare_sheet` | put a reference and your render side by side with their distance | `farm compare_sheet --a a.png --b b.png --out shots/compare/a-b.png` |
| `house_new` | make a new project with its house: parts, maker, gate, stage, two pages | `farm house_new --dir ../app --name "App" --recipe quiet-porcelain --dark quiet-ink` |
| `house_part` | bring one more component into a project's house | `farm house_part --project ../app --component TextField` |
| `house_sync` | see where farm and house drifted, renew what the house left alone | `farm house_sync --project ../app --check` |
| `house_report` | the house in one minute, as one page of text | `farm house_report --project ../app` |
| `round_try` | lay a candidate beside a part or a style | `farm round_try --project ../app --piece button --id a --by me --says "Keys a finger hits"` |
| `round_check` | measure every candidate, sort out the red ones, make the sheet to show | `farm round_check --project ../app --piece button` |
| `round_decide` | write down what the owner decided, by the words they typed | `farm round_decide --project ../app --piece button --does take --what 2 --words "take 2" --session <id>` |
| `round_same` | prove that a repair changed no picture | `farm round_same --project ../app --piece button` |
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
| `details` | map a page's elements from a real browser, run twelve checks (4 px grid, rhythm, near-miss, row lock, radius, contrast, type scale, line length, optical centre, overflow, colour drift, slop stack) and write the findings with zoomed raster cut-outs; exits 1 above tolerance | `farm details --target http://127.0.0.1:5173/ --widths 390,820,1440 --select ".card"` |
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

That is for the farm's own pages. A project takes a look and its first parts into its house (`farm house_new`,
`farm house_part`); [docs/house.md](docs/house.md) says what a house is.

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
| `houses/react-vite/` | what `farm house_new` makes a project from |
| `registry.json` | references, facets, recipes, components, languages, provenance; written only by operations |
| `measure/`, `scripts/` | the Python that reads pixels; maintenance scripts |
| `docs/` | [house](docs/house.md), [architecture](docs/architecture.md), [method](docs/method.md), [remix](docs/remix.md) |
| `AGENTS.md` | the entry for agents (Claude Code reads it through `CLAUDE.md`) |
| `vendor/screenshot-to-code` | upstream app, git submodule (MIT) |

## Licence

MIT, see [LICENSE](LICENSE) and [NOTICE](NOTICE). Third-party parts keep their own: `vendor/screenshot-to-code` is MIT (Abi Raja) and
`guides/unslop` is adapted from unslop, CC BY 4.0 (Damir Sokolovsky; keep the credit). Reference images are not included.
