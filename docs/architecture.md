# Architecture (farm v2)

Decided 2026-11-20 on branch `farm-v2`. The owner's order: refactor the farm into one codebase with no duplicated
lines, a local interface, and "a real full mcp" with "proper tool organization and purpose to get a job really
done". Five jobs must each be a clear path:

1. fix AI slop in an existing screen;
2. make a new component from scratch on the farm's tokens;
3. turn a reference image into a full design language;
4. produce a new design language from farmed designs (remix);
5. use what the farm knows to create new components.

## The design in one picture

```
                    farm/ops.ts  — ONE table of operations
                    (name, purpose, input schema, jobs it serves, run)
                         │
        ┌────────────────┼──────────────────┐
   farm/cli.ts      farm/mcp.ts        farm/studio.ts
   `farm <op>`      MCP over stdio     http://127.0.0.1:<port>  (Studio + /api)
        └────────────────┼──────────────────┘
                    farm/lib/*   registry · tokens · lint · search · py · browser
                         │
   registry.json · tokens/ · ui/ · refs/ · kits/ · remix/ · guides/      measure/*.py (pixels, Pillow)
```

- **One operation table.** An operation is written once: a name, a description an agent can choose from, an
  input schema, the jobs it serves and a `run` function. The schema is written with the farm's own small checker
  (`farm/lib/schema.ts`, zod's names for the dozen shapes the inputs use): loading zod cost 100 ms on every
  command-line call. A test holds the checker against zod on every operation; the MCP face, which has zod through
  its SDK, reads the JSON Schema back into it. The CLI, the MCP server and the Studio's `/api` are
  generated from that table, so no face has logic of its own and none can drift from another. The Studio's
  `/api` offers the read operations only: the Studio is a window, the hands are the MCP and the command line.
- **Every operation answers the same way**: `{ ok, summary, data, changed, next }`. `changed` lists every file it
  wrote, `next` names the operations that usually follow. A failure says what to do, not only what went wrong.
- **Nothing derived is kept.** A built language (`kits/<id>/`) is build output: the registry entry says what it
  is built from, `RULES.md` holds the part written by hand, and its CSS, specimen and `LANGUAGE.md` are written
  by `farm_language_build` and again by `farm sync` or `farm serve` wherever they are missing or stale. They are
  not committed, so they cannot drift from `tokens/` and `ui/` (one did, within an hour, while they were).
- **registry.json stays the only list.** What used to be written by hand in three more places (the `@import`
  list in `tokens/index.css`, the font links of the Studio pages, the README tables) is generated from it by
  `farm sync`, and `farm status` reports any drift between the registry and the files.
- **The method is written once**, in `guides/<job>.md`. `farm guide <job>`, the MCP prompts and the Studio read
  the same file; the skills in `.claude/skills/` and in `hl-design` become a few lines that route there.
- **TypeScript that Node runs directly** (Node 22.18 or newer strips types; no build step, no `dist/`).
  Measured here on Node 24.22: the MCP server lists its tools 298 ms after start and answers its first call at
  348 ms; it held 73 MB when first measured (a bare Node process holds 31 MB). The command line loads only the
  file of the operation it runs (`farm/ops/where.ts`).

## Layout

| Folder | Holds |
|---|---|
| `farm/` | the core: `ops.ts` (the table), `ops/` (operations by area), `lib/`, and the three faces `cli.ts`, `mcp.ts`, `studio.ts` |
| `bin/farm.mjs` | the one command: `farm <op>`, `farm serve`, `farm mcp` |
| `guides/` | the method for each job, one copy |
| `studio/` | the Studio app (Vite + React on `ui/` and `tokens/`); replaces `playground/`, whose rebuilt pages move in as each reference's page |
| `measure/` | Python that reads pixels: `palette.py`, `remix.py`, their tests and calibration (was `tools/`) |
| `scripts/` | maintenance only: `dupes.mjs`, `timings.mjs`, `supply-check.mjs`, `setup.mjs` (was `tools/`) |
| `tokens/`, `ui/`, `refs/`, `kits/`, `remix/`, `registry.json` | the holdings; same places as before |

## Tool map, by job

The server has no model of its own, so it cannot "harvest" or "remix" by itself. A job is a **path**: the caller's
model makes the design decisions, and the farm gives it facts, scaffolds, measured gates and the write into the
registry. `farm_guide` returns the path for a job; the same text is an MCP prompt.

| Job | Path (✎ = the agent designs or writes here) |
|---|---|
| 1 Fix slop | `farm_render` (look) → `farm_slop_audit` (signs, with file and line) → ✎ direction and fixes → `farm_slop_audit` again → `farm_render` (before and after) |
| 2 New component | `farm_search` (variant before new) → `farm_component_new` (scaffold, registers a draft) → ✎ → `farm_lint` → `farm_render` under several mixes → `farm_component_done` (checks again, takes it off draft) |
| 3 Reference → language | `farm_ref_add` → `farm_measure_image` → ✎ facet CSS → `farm_facet_add` (checks roles, contrast, lint) → `farm_recipe_add` → job 2 for what is new (`farm_component_variant` for a variant) → ✎ the reference rebuilt as a page → `farm_render` → `farm_compare` and `farm_compare_sheet` against the reference → job 8 |
| 4 New language from farmed designs | `farm_remix_start` → ✎ contract, then ✎ one clean-room builder per seat → `farm_render` → `farm_remix_check` (NEW / RESKIN / PALETTE-LIFT / COPY) → ✎ judge → `farm_remix_bank` → job 8 |
| 5 Component from knowledge | `farm_search` (principles, references, components) → `farm_get` / `farm_component_code` → `farm_component_new` with `from` (provenance, ids checked) → ✎ → `farm_lint` → `farm_render` → `farm_component_done` |
| 7 Screen to the pixel | `farm_details` → ✎ fix at the cause → `farm_details` again until it finds nothing |
| 8 One house per project | `farm_house_new`, or ✎ `house.json` → `farm_house_report` → `farm_round_pick` → `farm_round_try` → ✎ the candidate → `farm_round_check` → the owner decides → `farm_round_decide` or his key |

| Tool | Kind | One purpose |
|---|---|---|
| `farm_status` | read | what the farm holds, what came in last, drift, what to do next |
| `farm_guide` | read | the method for one job, step by step with the tool for each step |
| `farm_list` | read | every item of one kind, as short rows with ids |
| `farm_search` | read | find references, facets, recipes, components, languages, principles, remix runs by words |
| `farm_get` | read | one item in full, with its file paths |
| `farm_component_code` | read | a component's TSX, CSS, props and example, to read |
| `farm_tokens` | read | the tokens of a recipe or a facet mix, as CSS or JSON |
| `farm_slop_audit` | check | the signs of AI slop in a file or folder, each with file, line and the fix |
| `farm_lint` | check | farm rules on CSS and TSX: roles only, `ds-` BEM, labels and roles for controls |
| `farm_contrast` | check | WCAG contrast of the text and ground pairs of a palette or recipe |
| `farm_measure_image` | check | a reference image in numbers: palette, accent fills, accent share, tone |
| `farm_compare` | check | how far two renders are apart in structure and palette, with the verdict |
| `farm_render` | write | a PNG of a local URL, an HTML file, a component or a page under any mix, at the widths asked; names what the picture hides |
| `farm_house` | read | a project's house: parts, states, pages, versions, look-alikes, what the gate refuses |
| `farm_house_new` | write | a new project with its house |
| `farm_house_part` | write | one more component into a house |
| `farm_house_sync` | write | where farm and house drifted; renews what the house left alone |
| `farm_house_report` | write | the house in one minute, measured |
| `farm_round_pick` | read | which part deserves a round, and why by number |
| `farm_round_try` | write | a candidate beside a part or a style |
| `farm_round_check` | write | measures the candidates, sorts out the red ones, makes the sheet |
| `farm_round_decide` | write | what the owner decided, by the words he typed |
| `farm_round_same` | write | a repair proven by equal pictures |
| `farm_round_history` | read | every version, and what was not taken and why |
| `farm_geometry` | check | nested corners, touch targets and text size, measured in a browser |
| `farm_details` | write | every element of a page mapped, twelve number checks, a cut-out of every finding |
| `farm_compare_sheet` | write | two renders side by side at one scale with their numbers; a sheet that shows a reference stays in its folder |
| `farm_component_new` | write | scaffold a role-only component with its example and register it as a draft |
| `farm_component_variant` | write | record a variant written on an existing component (variant before new) |
| `farm_component_done` | write | take a component off draft after checking its files, example and lint |
| `farm_ref_add` | write | take a reference image into `refs/NNN-name/` and register it |
| `farm_facet_add` | write | check a facet file and add it to its axis |
| `farm_recipe_add` | write | name a mix of facets |
| `farm_remix_start` | write | open a remix run with its contract skeleton and the reference's numbers |
| `farm_remix_check` | write | measure a run; writes the proof numbers, report and sheet |
| `farm_remix_bank` | write | bank one direction as new facets and a recipe, marked candidate until the owner picks |
| `farm_language_build` | write | build a language (kit) from a recipe: flat tokens, component CSS, specimen, LANGUAGE.md, as build output; keeps its `RULES.md` |
| `farm_sync` | write | regenerate what is derived from the registry (the token index, the font links, the built languages) and report drift |

The server also offers each job's guide as a prompt (`farm_harvest`, …) and as a resource (`farm://guide/harvest`),
and `farm://registry`. A read operation writes nothing; a check measures and writes nothing; a write says every file it wrote in
`changed` (a render and a remix check write evidence, so they are writes).
Command line only: `farm serve`, `farm mcp`, `farm registry_merge` (union of two registries by id; see below) and
`farm curve` (Bézier geometry for a harvest).

## The house and the round (24 December 2026)

"He" is the person who owns the project.

First draft: the farm hands out a style sheet and the app maps its colours to it. That is a second copy on the first day, and
an app that writes its own buttons beside it soon has hundreds of them. So a project has one house, the farm works in it.

| Attack | Settled |
|---|---|
| The farm keeps the parts and every app imports them | One app's wish would change another app. Look and first parts flow into the house once; the parts are its own from then on. |
| The farm copies its judgement into every house, so the rules drift | One maker, in `houses/react-vite/house/maker`. The farm reads every house with it; `farm_house_sync` says when a house's own copy is older. |
| An existing app cannot start over | `house.json` names the folders as they lie today, so the report has a true first number before anything moves. |
| History as a folder of old parts is a second source | History holds a picture, his words and git's number of every file. The old file comes from git. |
| An agent approves its own work | The gate checks a signature over the exact files. It is made by a key he pressed in the Studio, or by the farm after it found the quoted words in a message he typed. |
| The same machine and the same user can forge either | True, and not closed: an agent that writes into the chat records, or signs with the farm's private file, or guesses offline at the PIN's hash, gets through. It is a lock against taking a shortcut, not against a thief. Closing it needs a key on another device and a gate that trusts no other key. |
| A sentence about something else was accepted as his yes | Words count only as an answer: typed after he was shown it, naming the number on the picture, or the part with keep or back and the version. The whole message goes into the history, under the signature. One or two words also need their session. |
| An agent with a browser presses his key | A press needs a PIN he sets himself, right after he typed a line that made the device his. A slow salted hash lies outside every project; five wrong tries lock it for an hour. Without a PIN no key counts. |
| The report says 0 where a look is class lists (Tailwind) | It reads the finished sheet the project names and works out what each class sets, never what its name suggests. What it cannot see is counted and named in the report, its summary and the gate. |
| Two looks are equal because they are equal at rest | Every state either of them sets is worked out for both, dark also through the tokens. The share stays the one at rest; a difference in a state is named beside it. |
| Newly readable colours turn green houses red | Transparency is compared within one of 255 steps and a tenth of itself, so two steps a palette sets on purpose (8 % and 9 %) stay two. |
| Numbers choose the winner | They only sort out. What is red he never sees; what is left he decides. |

## The Studio

`farm serve` opens `http://127.0.0.1:5178` (bound to 127.0.0.1 only). Pages: **Home** (holdings, last in, next),
**References** (source, measured values, principles, the rebuilt page), **Styles** (every facet as a swatch;
switch and combine live), **Components** (each rendered live under any mix, with its code), **Recipes**,
**Languages** (kits and their specimens), **Remix runs** (contract, sheet, scores, verdicts), **Rounds** (today beside the candidates, alone and on real pages; the owner's keys; every version), **Tools** (the
operation table, as agents see it).

- **Two looks on one screen.** The Studio's own chrome wears one recipe (today the remix direction `ledger`);
  what is being previewed wears any mix. Previews are a second entry, the **stage**
  (`/stage?show=<component|page>&palette=…`), shown in a frame. A frame gives a real viewport (a phone width is a
  phone width), keeps the chrome's look out of the preview, and is the same URL `farm_render` photographs, so
  the Studio and the MCP cannot show different things.
- **The look is swappable.** The chrome reads only `--ds-*` roles. `ledger` is banked as a recipe marked
  `candidate` (the owner has not picked); `farm serve --look <recipe>` or the Look control changes it.
- **Live.** The server watches the holdings and tells open pages over server-sent events; a new component, facet
  or remix run made through the MCP appears without a reload.
- A component shows in the Studio because it has an example file next to it (`Name.example.tsx`), which
  `farm_component_new` writes. The Gallery page's hand-written demos move into those files.

## First draft, the attack, what changed

The first draft (main session): one core, two faces, Studio pages, MCP tools "grouped by the five jobs", write-back.

| Attack | Finding | Change |
|---|---|---|
| "The MCP harvests / remixes / unslops" | It cannot: those are judgement, and the server has no model. A tool that claimed to would be a stub or would need an API key. | Jobs are paths of small deterministic tools; the judgement stays with the caller. `farm_guide` gives the path. |
| Tools grouped by job | Render, lint and search serve several jobs; grouping by job would write them five times. | Tools are named by what they do; the job map is data (`jobs` on each operation) and a guide. |
| Two faces | Agents without MCP (Codex, OpenCode, a script, a test) need a third: the command line. Three faces invite three copies. | One operation table; all three faces are generated from it. |
| The registry is the source of truth | It was one of four hand-kept lists, and the remix run could not bank its pick because the registry had uncommitted changes elsewhere. | Other lists are generated (`farm sync`); all writes go through one writer (validated, stable order); `registry-merge` joins two registries by id. |
| Previews inside the Studio page | Derived roles in `tokens/base.css` are computed at `:root`, so a nested `data-palette` gets a stale focus ring and soft accent; widths would be fake. | Previews live in a frame (the stage). |
| Studio look = the remix winner | The owner has not picked, and the remix rule says bank only what he picks. | Banked as `candidate`, reversible, never over an existing id; the chrome reads roles only. |
| Skills hold the method | Harvest, remix and unslop text exists in the farm and again in `hl-design`. | One copy in `guides/`; skills route to it. |
| Python and Node | Two languages for one tool. | Kept: decoding WebP, JPEG and GIF needs Pillow, and the only Node route is `sharp` (a native dependency). Python stays behind `farm/lib/py.ts` and is the single home of the pixel maths, the contrast maths and the raw-colour lint. |

## Rejected

- **A hosted Studio or MCP.** Local tool; 127.0.0.1 only.
- **A hand-written MCP server with no dependency.** Tempting on an 8 GB laptop (about 42 MB less per session), but the
  official SDK tracks the protocol for us and its server needs only `zod` and its own core. Checked before install:
  16 package versions, all older than 7 days, no OSV id (`scripts/supply-check.mjs`; `jose` pinned to 6.2.17 because
  6.2.18 was one day old).
- **The SDK's v1 package** (`@modelcontextprotocol/sdk`): fixes only; v2 (`@modelcontextprotocol/server` 2.4.0) is current.
- **A build step for the core** (`tsc` to `dist/`): Node runs the TypeScript as written; one thing less to go stale.
- **One registry file per item.** It would end merge conflicts, but `registry.json` is a path other sessions and
  projects read today. The single writer plus `registry-merge` gives the same relief without moving it.
- **Porting the pixel tools to Node**, see the table above.
- **A served static build for the Studio** as the only mode: lean, but a component made a second ago would need a
  rebuild before it shows. The Studio runs on Vite's server inside `farm serve`. UNPROVEN until measured: its memory
  while open; if it is too heavy on this laptop a `--static` mode is the fallback.
- **Playwright for screenshots** (`tools/shoot.mjs`): never installed here, a 300 MB browser download. `farm_render`
  drives the Edge or Chrome already on the machine over the DevTools protocol, one browser for many shots, behind
  the `browser` lock when that wrapper exists.
- **Calling a model from the server** (an API key, or MCP sampling) to do the design work: a key must never be a
  requirement, and the caller already is a model.
- **Inventing a Studio look.** It wears a farm recipe like everything else.

## Measured before (tag `farm-v2-baseline`) and after (2026-11-20)

**Duplication**, `node scripts/dupes.mjs` (window 5 lines, at least 100 characters, tracked `ts tsx mjs js css py md
html`, without `vendor node_modules dist shots refs remix`), the same settings each time:

| | duplicated lines | of | share |
|---|---|---|---|
| before the refactor | 2,814 | 12,890 | 21.83 % |
| while built languages were committed (at the review) | 9,738 | 29,785 | 32.69 % |
| after | 954 | 22,991 | 4.15 % |

The middle row is why built languages are no longer committed. What is left: `kits/map-lens/diagrams.next.mjs`
against `kits/schematic-reference/diagrams.mjs` (107 blocks) and the two kits' `components.css` (43): both kits
were made by hand in another project and each is meant to be copied whole into a page that cannot import the
farm, so they share no module; their specimens are cut from that project's pages and cannot be built here. Then
one earlier run record under `docs/proof/e2e/` (35 blocks; the other three are kept as their difference to the
final record), and small pairs under 12 blocks.

**Speed**, three runs each, median (`node scripts/timings.mjs scripts/timings.spec.json`, `node scripts/startup.mjs`):

| path | before | after | |
|---|---|---|---|
| export tokens | 98 ms | 91 ms | |
| render one page | 2,672 ms | 1,550 ms | it also waits for the page's requests and says what the picture hides |
| measure an image | 2,575 ms | 1,134 ms | |
| remix check | 977 ms | 929 ms | and it now writes the sheet in the same run |
| typecheck | 3,104 ms | 697 ms | incremental; both projects in one `tsc -b` |
| build | 5,102 ms | 3,443 ms | the first build of a fresh copy takes about 7.5 s: twice the code, nothing cached yet |
| test, the 30 Python tests | 12,364 ms | 8,348 ms | like for like |
| test, everything | 12,364 ms | 70,420 ms | not like for like: 182 Node tests were added, most with a real browser |
| status / search (new) | | 121 ms / 132 ms | from the command line |

Through the MCP server an agent keeps open: tools listed 298 ms after start, first answer at 348 ms; then
`farm_get` 2 ms · `farm_tokens` 6 ms · `farm_status` 12 ms · `farm_search` 25 ms · `farm_lint` (one folder) 150 ms ·
`farm_measure_image` 1,042 ms · `farm_render` 1,446 ms. The Studio answers 506 ms after `farm serve`.

The first after-measure was slower than before on export (257 ms), render (3,952 ms) and build (8,662 ms). What
it was, found by timing the parts: zod loading on every command-line call (100 ms) and the whole table (50 ms);
a timer left running beside the browser's close, which held every render's worker open for 2 s; two full
typechecks one after the other.
