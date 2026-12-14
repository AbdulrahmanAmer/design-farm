---
name: design-farm
description: How to use design-farm (D:\design-farm, github.com/AbdulrahmanAmer/design-farm) end to end - every capability and the exact order of steps that makes each one work. Use for ANY design work with the farm - references or screenshots to "add", "harvest", "extract tokens/style sheet from", "blend", "remix", "combine", "make a design system / style sheet for <app>"; fixing an AI-looking screen; making a component; writing any front-end UI from scratch. Read it before the first farm call of a session.
---

# design-farm: what it does, and the order that makes it work

The farm turns reference images into **facets** (palette, depth, shape, type, density) and **role-only components**.
Facets combine freely, so harvested references multiply into looks no reference had. Everything downstream
(blend, remix, languages, style sheets, components) draws on harvested facets: **if a reference was not harvested,
the farm has nothing of it to work with.**

Every operation is one table with three faces: `node bin/farm.mjs <op> --key value` (run from the farm root),
MCP tool `farm_<op>` (`node bin/farm.mjs mcp`), and the Studio (`node bin/farm.mjs serve`, http://127.0.0.1:5178).
Each answers `{ ok, summary, data, changed, next }`; follow `next`. A refusal says what to do instead: do that, never work around it.
`farm <op> --help` gives an op's inputs; `farm guide --job <job>` gives the full method of a job.

## Session start (always)

1. `farm status`: counts, last reference, drift. Drift must be empty before you write anything (`farm sync` fixes derived files).
2. `farm search --query "<what you are about to make>"`: the farm may already hold it.
3. Pick the pipeline below that matches the ask. Run its steps **in order**; do not skip a gate.

## The pipelines

### A. References in → design system / style sheet for an app (the main one)
Use when the owner sends references (and maybe the app as it is today) and wants a style sheet or design system.
`farm guide --job style-sheet` is this pipeline in full.

1. **Take each image in.** `farm ref_add --image <file> --slug <name> --title "<t>" --origin "<where from>"` for every
   reference, and for the current app too (origin "own work"). Images stay local (gitignored); `notes.md` is committed.
2. **Harvest every reference (pipeline B) before anything else.** This is the step that makes blend and remix possible.
   Not done = no facets = nothing to blend. `remix_start` refuses a reference that was not harvested.
3. **Blend (pipeline C):** new recipes that mix harvested facets of several references; render them on the app's real screens.
4. **Remix (pipeline D)** when the owner wants something new rather than a mix: clean-room directions, measured NEW
   against every reference **and** against the current app.
5. **Owner picks by eye** from renders (blends and remix directions side by side). Never pick for him.
6. **Bank and build:** `farm remix_bank` (remix pick) or `farm recipe_add` (blend pick), then
   `farm language_build --id <app> --recipe <pick> [--dark <night recipe>]`, write `kits/<app>/RULES.md`, build again.
7. **Ship the style sheet:** the kit's `tokens.css` + `components.css`, or one file with
   `farm tokens_export --out <path> --fonts --dark <palette>`. Map the app's old colours to `--ds-*` roles.

### B. Harvest a reference (job 3: `farm guide --job harvest`)
Order matters; each step feeds the next.
1. `ref_add` (above).
2. **Image to code.** Rebuild one screen of the reference as HTML + CSS with the screenshot-to-code method
   (`.claude/skills/screenshot-to-code/SKILL.md`, upstream prompts in `vendor/screenshot-to-code/backend/prompts/`), every
   value a CSS custom property. `farm render --target refs/<id>/rebuild/screen.html --widths 390 --out-dir refs/<id>/rebuild`,
   then `farm compare_sheet --a refs/<id>/<image> --b refs/<id>/rebuild/shot-390.png --out refs/<id>/rebuild/compare.png`;
   list the differences, fix, repeat (3 rounds max). The rebuild's custom properties are the reference's style sheet.
   (Sheets showing a reference must stay in `refs/<id>/`: never committed.)
3. **Measure, do not eyeball.** `farm measure_image --image <ref> --crop x,y,w,h` on filled shapes (buttons, bars) for exact
   colours; `bench trace <ref> --crop … --json` for radii; ink = darkest frequent colour of a text crop. Thin text gives
   false accents: never read an accent from the whole frame.
4. **Split into facets.** Per axis: reuse (`farm list --kind facet --axis <a>`, `farm get --kind facet --id <a>/<id>`) or write
   one CSS block `[data-<axis>="<id>"] { … }`. A palette sets every role `palette/violet` sets; a depth every role `depth/lifted` sets.
5. **Register.** `farm facet_add --axis <a> --id <id> --file <css> --ref <ref-id>` per new facet (checks roles, contrast, id),
   then `farm recipe_add --name <ref-look> --palette … --depth … --shape … --type … --density … --ref <ref-id>`.
6. **Components: variant before new** (pipeline E) for anything the library lacks.
7. **Verify.** Rebuild the reference from library components, `farm render` it, `farm compare`; then render the new facets
   under other palettes and depths (`farm render --show page:dashboard --mix '{"palette":"<new>"}'`) and fix what only works in its own recipe.
8. **Record.** `refs/<id>/notes.md`: measured values with crops, reused, added, deviations. `farm status` no drift.
   One commit: `harvest(<id>): …`.

### C. Blend references into one look
Needs: pipeline B done for every reference in the blend.
1. Choose per axis which reference's facet carries it (e.g. calm palette from one, depth from another, shapes from a third),
   from the measured numbers in each `notes.md` and what the app needs.
2. Where one axis itself must mix references (a palette drawn from two), write a new facet and register it with
   `farm facet_add … --blend <ref-a>,<ref-b>`: the registry records every reference it blends.
3. `farm recipe_add` the blend; `farm contrast --recipe <name>` must be ok.
4. Render it on the app's real content (`farm render --show page:<page> --recipe <name> --widths 1360,390`), look at it,
   and `farm compare` it against each reference: a blend that measures COPY against one reference is that reference, not a blend.
5. `farm language_build` when it is picked.

### D. Remix: something new from farmed references (job 4: `farm guide --job remix`)
Needs: the reference harvested (B). Roles never merge: the **reader** sees the reference, **builders** never do, the **judge** built nothing.
1. `farm remix_start --ref <id> --slug <run>` (refuses an unharvested reference).
2. Reader writes `remix/<run>/contract.json`: subject with real content, 3-6 KEEP principles each with a measurable check,
   DROP traits (the signature), 3-4 seats that differ in hue family (30°+ apart and from the reference), archetype and tone.
3. One clean-room builder per seat writes `directions/<seat>/` (facets.css, page.html, page.css, notes.md), using
   `farm search/list/get/tokens/component_code` to reuse, and `farm contrast/lint/slop_audit/render/measure_image` to check.
4. `farm render` each page at 1360 and 390; `farm remix_check --run <run>`; for a blend of references also
   `farm compare --a <other ref> --b <shot>` for each other reference. RESKIN, PALETTE-LIFT, COPY go back (two rounds max).
5. Judge writes `judgement.json`; `farm remix_check` again; owner picks.
6. `farm remix_bank --run <run> --direction <seat>` (role_defaults for new roles), then `language_build`. One commit: `remix(<run>): …`.

### E. A component (job 2 `component`, job 5 `knowledge`)
1. `farm search --query "<words>"` → a near match means a **variant**: add the variant prop + CSS, then `farm component_variant`.
2. Only when nothing fits: `farm component_new --name <Pascal> --layer <layer> --purpose "<one sentence>" --from <ids>`.
3. CSS reads only `--ds-*` roles, `ds-` BEM; `farm lint --files <css,tsx>` = 0.
4. `farm render --show component:<Name> --recipe <r>` under several recipes; look at each.
5. `farm component_done --name <Name>`.

### F. Fix an AI-looking screen (job 1: `farm guide --job unslop`)
`farm slop_audit --path <file|folder>` → the nine passes in the guide, in order → `slop_audit` again (the count must fall) → render and look.

### G. Use the farm in another project
`farm tokens --recipe <r> --format css` (one look), `farm tokens_export --out <file>` (every look, switchable by `data-*`),
a built kit in `kits/<id>/` (`farm sync` builds kits in a fresh clone), or `import { applyRecipe, recipes } from "./ui"`.

## Gates (a step is not done until its gate passes)
- Harvest: rebuild compare sheet looked at; every new facet through `facet_add` (contrast ok); recipe added; `status` no drift.
- Blend / remix: every reference in it harvested; `compare`/`remix_check` NEW against each reference and the current app.
- Component: `lint` 0, rendered under several looks, `component_done`.
- Before commit: `npm run typecheck`, `npm test`, `npm run build`, look at a render.

## Mistakes already made (do not repeat)
- **Remixing straight from references without harvesting them** (2026-12-14): only colours were measured, no image-to-code
  rebuild, no facets, so there was nothing to blend. Harvest first; `remix_start` now refuses.
- Reading an accent from a whole screenshot: thin text edges come back as fake accents. Crop a filled shape.
- Writing `registry.json` by hand: only operations write it (`ref_add`, `facet_add`, `recipe_add`, `component_new`, `remix_bank`, `language_build`, `registry_merge`).
- Committing or publishing reference images, rebuild sheets or saved copies of other people's pages. They stay in `refs/<id>/`, gitignored.
- Showing builders the reference, the rebuild or harvested facets of it during a remix: that breaks the clean room.
- Wrapping `farm render` (or `compare_sheet`) in `browser run`: they take the browser lock themselves, so the wrapper holds
  the lock the render waits for, a deadlock (2026-12-14). Call them directly; they queue and refuse below the memory floor.
