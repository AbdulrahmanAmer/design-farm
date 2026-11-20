# End-to-end run through the MCP server: job 5, a new component from what the farm knows (Rundown)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:47:50.287Z

-> farm_status {}
<- (27 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 53 components, 3 languages; registry and files agree.

-> farm_guide {"job":"knowledge"}
<- (2 ms) Use what the farm knows to create a new component: guides/knowledge.md.
   guide steps: 1. **Ask the farm.** 2. **Read the two or three best hits.** 3. **Write down what you take** 4. **Scaffold with provenance.** 5. **Build and check** 6. **Report**

## Step 1, ask the farm in plain words, no kind filter

-> farm_search {"query":"which entry in a list is happening now","limit":8}
<- (20 ms) 138 hit(s) for "which entry in a list is happening now"; showing 8 from 0.
   principle 001-farm-home/depth-is-now: The plane is flat; depth is spent only on what is current.
   principle 001-farm-home/one-hue: One hue carries every act of emphasis; ink is the second voice.
   remix 001-farm-home: Farm home: one screen that says what the design farm holds (references, facets per axis, recipes, components), what came in last, and what to do next. Real numbers from registry.json.
   component KeyValueList: KeyValueList
   component NotificationItem: NotificationItem
   guide unslop: Job 1: fix AI slop in an existing screen
   reference 003-lens-glass: Lens: optical liquid glass (router app, direction A)
   reference 005-engine-map-baseline: Outreach Engine Map as built (baseline, not a reference)

-> farm_search {"query":"current entry list plane depth","limit":8}
<- (18 ms) 33 hit(s) for "current entry list plane depth"; showing 8 from 0.
   principle 001-farm-home/depth-is-now: The plane is flat; depth is spent only on what is current.
   facet depth/flat: depth flat
   facet depth/glass: depth glass
   facet depth/glass-still: depth glass-still
   facet depth/lifted: depth lifted
   facet depth/neumorphic: depth neumorphic
   component KeyValueList: KeyValueList
   component TaskList: TaskList

-> farm_search {"query":"schedule agenda of the day in order","limit":8}
<- (17 ms) 105 hit(s) for "schedule agenda of the day in order"; showing 8 from 0.
   principle 001-farm-home/one-hue: One hue carries every act of emphasis; ink is the second voice.
   component Button: Button
   principle 001-farm-home/scarce-colour: The accent covers a small part of the screen.
   principle 001-farm-home/steep-scale: One large human sentence, then small quiet labels, with almost nothing in between.
   remix 001-farm-home: Farm home: one screen that says what the design farm holds (references, facets per axis, recipes, components), what came in last, and what to do next. Real numbers from registry.json.
   component DayChips: DayChips
   component Greeting: Greeting
   component WeatherCard: WeatherCard

## Step 2, read the best hits

-> farm_get {"kind":"principle","id":"001-farm-home/depth-is-now"}
<- (3 ms) Principle 001-farm-home/depth-is-now: The plane is flat; depth is spent only on what is current.
   {"id":"001-farm-home/depth-is-now","principle":"The plane is flat; depth is spent only on what is current.","why":"One lifted card and one lifted row are the only things that leave the plane, so elevation means \"now\", not decoration.","check":{"eye":"Is exactly one thing (two at most) lifted, lit or raised, and is it the current item?"},"run":"001-farm-home","contract":"remix/001-farm-home/contract.json"}

-> farm_get {"kind":"principle","id":"001-farm-home/scarce-colour"}
<- (2 ms) Principle 001-farm-home/scarce-colour: The accent covers a small part of the screen.
   {"id":"001-farm-home/scarce-colour","principle":"The accent covers a small part of the screen.","why":"The reference spends its one colour on about a tenth of the pixels; the rest is neutral ground, so the eye lands where the colour is.","check":{"metric":"accent_share","min":0.01,"max":0.2},"run":"001-farm-home","contract":"remix/001-farm-home/contract.json"}

-> farm_get {"kind":"remix","id":"001-farm-home"}
<- (3 ms) Remix run 001-farm-home: 3 directions from a reference.
   chosen direction: ledger; kept: one-hue, scarce-colour, depth-is-now, steep-scale, one-irregular, air

-> farm_component_code {"name":"TaskList","parts":["css"]}
<- (3 ms) Component TaskList (widget): 1 file(s).
   read: {"css":{"path":"ui/components/widgets/Tasks.css","text":".ds-tasklist {\n  display: flex;\n  flex-direction: column;\n  gap: var(--ds-space-2);\n  margin: 0 cal

-> farm_component_code {"name":"KeyValueList","parts":["css"]}
<- (2 ms) Component KeyValueList (widget): 1 file(s).
   read: {"css":{"path":"ui/components/widgets/Status.css","text":"/* StatusBanner */\n.ds-status {\n  display: flex;\n  align-items: center;\n  gap: var(--ds-space-4);\

-> farm_get {"kind":"language","id":"ledger"}
<- (2 ms) Language ledger, recipe ledger, in kits/ledger.
   {"id":"ledger","dir":"kits/ledger","recipe":"ledger","refs":["001-planify-dashboard"],"note":"Ledger: recipe ledger with dark partner ledger-night, built by farm_language_build.","language_path":"kits/ledger/LANGUAGE.md","language":"# Ledger\n\nRecipe `ledger`, dark partner `ledger-night`. Built by 

-> farm_contrast {"recipe":"ledger"}
<- (157 ms) recipe ledger: every must pair passes; worst --ds-text-muted on --ds-bg-app 3.33:1 (min 3).

## Step 3, what is taken (the provenance)
- from 001-farm-home/depth-is-now
  took: Only the current entry gets a surface and --ds-shadow-now. Nothing else in the list has a shadow, and no row lifts on hover.
  why: Elevation then means "now" and nothing else; a second lifted thing would take that meaning away.
- from 001-farm-home/scarce-colour
  took: The accent appears once per list: the mark on the current entry. Done entries get an ink tick, not a green one.
  why: The eye lands where the colour is, so the colour has to be where "you are here" is.
- from TaskList
  took: Structure: a list whose one current row carries aria-current and bleeds past the list's edge by its own padding, so its text stays in the same columns as the rows around it.
  why: The lifted row reads as the same kind of row, moved, not as a different block. Left behind: the fixed task columns, the hover background, and --ds-shadow-2 for the lift (in a flat look that is the hairline every card has).
- from KeyValueList
  took: Structure: hairlines only between rows, on --ds-border-subtle, never a box round each row.
  why: Rules carry the order; boxes would make every entry an object and the current one could not stand out.
- from ledger
  took: Two values. The role --ds-rule-strong for the one ruling under the head (banked from this language's remix run). And the measured contrast of --ds-text-muted in this look, 3.33:1: so times and details read --ds-text-secondary, and muted is not used for text.
  why: A component that is quiet by using the muted role would fail AA in the very look the idea came from.
- left on purpose: 001-farm-home/one-irregular (one irregular shape per screen is the page's to spend, not every list's);
  the ledger slip's vermilion stub (a coloured edge on a card reads as a template, and it would spend the accent twice).

## Step 4, scaffold with provenance

-> farm_list {"kind":"component","layer":"widget","limit":100}
<- (3 ms) 31 components in layer widget; rows 1 to 31.

-> farm_component_new {"name":"Rundown","layer":"widget","purpose":"A day's plan, an agenda or a run's steps in order on a ruled list; the entry happening now is the only thing that leaves the plane.","from":["001-farm-home/depth-is-now","001-farm-home/scarce-colour","TaskList","KeyValueList","ledger"]}
<- (6 ms) Scaffolded Rundown (widget) in ui/components/widgets/Rundown.tsx with its CSS and example; registered as a draft, root class ds-rundown.
   changed: ui/components/widgets/Rundown.tsx, ui/components/widgets/Rundown.css, ui/components/widgets/Rundown.example.tsx, ui/index.ts, registry.json

## Step 5, build and check as in job 2 (steps 3 to 6 of the component guide)
   wrote ui/components/widgets/Rundown.tsx, ui/components/widgets/Rundown.css, ui/components/widgets/Rundown.example.tsx

-> farm_tokens {"recipe":"schematic-night"}
<- (6 ms) 121 roles for schematic-night · flat · crisp · plex · compact as json.
   roles read by the CSS: --ds-text-primary, --ds-space-4, --ds-space-3, --ds-rule-strong, --ds-font-display, --ds-text-xl, --ds-weight-semibold, --ds-leading-tight, --ds-text-sm, --ds-text-secondary, --ds-border-subtle, --ds-text-md, --ds-leading-snug, --ds-space-2, --ds-weight-regular, --ds-z-raised, --ds-space-1, --ds-radius-lg, --ds-bg-surface, --ds-shadow-now, --ds-text-lg, --ds-text-accent, --ds-bg-accent
   not set in schematic-night: none

-> farm_lint {"files":["ui/components/widgets/Rundown.tsx","ui/components/widgets/Rundown.css","ui/components/widgets/Rundown.example.tsx"]}
<- (154 ms) 3 file(s) lint clean.

$ node node_modules/typescript/bin/tsc --noEmit

exit 0

-> farm_render {"show":"component:Rundown","recipe":"ledger","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job5/ledger"}
<- (5850 ms) 2 PNGs of component:Rundown in 5841 ms: docs/proof/e2e/job5/ledger/shot-1280.png (1280x1628), docs/proof/e2e/job5/ledger/shot-390.png (390x1885).
   changed: docs/proof/e2e/job5/ledger/shot-1280.png, docs/proof/e2e/job5/ledger/shot-390.png
   clipped: [[],[]]

-> farm_render {"show":"component:Rundown","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/schematic-night"}
<- (4229 ms) 1 PNG of component:Rundown in 4225 ms: docs/proof/e2e/job5/schematic-night/shot-1280.png (1280x1483).
   changed: docs/proof/e2e/job5/schematic-night/shot-1280.png
   clipped: [[]]

-> farm_render {"show":"component:Rundown","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/soft-cobalt"}
<- (3994 ms) 1 PNG of component:Rundown in 3991 ms: docs/proof/e2e/job5/soft-cobalt/shot-1280.png (1280x1629).
   changed: docs/proof/e2e/job5/soft-cobalt/shot-1280.png
   clipped: [[]]

-> farm_render {"show":"component:Rundown","recipe":"quiet-porcelain","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/quiet-porcelain"}
<- (4074 ms) 1 PNG of component:Rundown in 4071 ms: docs/proof/e2e/job5/quiet-porcelain/shot-1280.png (1280x1786).
   changed: docs/proof/e2e/job5/quiet-porcelain/shot-1280.png
   clipped: [[]]

-> farm_render {"show":"component:Rundown","recipe":"planify-light","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/planify-light"}
<- (4123 ms) 1 PNG of component:Rundown in 4120 ms: docs/proof/e2e/job5/planify-light/shot-1280.png (1280x1590).
   changed: docs/proof/e2e/job5/planify-light/shot-1280.png
   clipped: [[]]

## Step 6, report: what the farm knew, in the registry

-> farm_get {"kind":"component","id":"Rundown"}
<- (2 ms) Component Rundown (widget) in ui/components/widgets/Rundown.tsx.
   registry entry: {"name":"Rundown","file":"ui/components/widgets/Rundown.tsx","layer":"widget","from":["001-farm-home/depth-is-now","001-farm-home/scarce-colour","TaskList","KeyValueList","ledger"],"status":"draft","css":"ui/components/widgets/Rundown.css","example":"ui/components/widgets/Rundown.example.tsx"}

-> farm_status {}
<- (11 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.

## Artifacts
- docs/proof/e2e/job5/ledger/shot-1280.png
- docs/proof/e2e/job5/ledger/shot-390.png
- docs/proof/e2e/job5/planify-light/shot-1280.png
- docs/proof/e2e/job5/quiet-porcelain/shot-1280.png
- docs/proof/e2e/job5/schematic-night/shot-1280.png
- docs/proof/e2e/job5/soft-cobalt/shot-1280.png
- registry.json
- ui/components/widgets/Rundown.css
- ui/components/widgets/Rundown.example.tsx
- ui/components/widgets/Rundown.tsx
- ui/index.ts

RESULT: done
