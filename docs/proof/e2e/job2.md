# End-to-end run through the MCP server: job 2, a new component from scratch on the farm's tokens (Sparkline)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:47:24.437Z

-> farm_status {}
<- (28 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 53 components, 3 languages; registry and files agree.

-> farm_guide {"job":"component"}
<- (3 ms) Make a new component on the farm's tokens: guides/component.md.
   guide steps: 1. **Variant before new.** 2. **Scaffold.** 3. **Write it.** 4. **Check.** 5. **See it in several looks.** 6. **Done**

## Step 1, variant before new: does anything already draw a series over time?

-> farm_search {"query":"trend sparkline chart series over time","kinds":["component"]}
<- (20 ms) 19 hit(s) for "trend sparkline chart series over time"; showing 10 from 0.
   hits: Sparkline, TimeChip, AnalogClock, AppGrid, AppTile, Badge, Card, CardHeader, CountdownCard, DigitalClock

-> farm_search {"query":"line graph history of a value","kinds":["component"]}
<- (16 ms) 53 hit(s) for "line graph history of a value"; showing 10 from 0.
   hits: KeyValueList, NavTabs, Sparkline, AppShell, CreateTile, NotificationItem, SideRail, StatusBanner, TopBar, Badge

-> farm_list {"kind":"component","layer":"primitive"}
<- (3 ms) 17 components in layer primitive; rows 1 to 17.
   primitives: Icon, Button, IconButton, Badge, StatusDot, Avatar, AvatarGroup, SegmentedControl, SearchInput, TextField, MetaItem, DottedRule, Card, CardHeader, ProgressBar, ProgressRing, Sparkline

-> farm_component_code {"name":"Waveform","parts":["css"]}
<- (3 ms) Component Waveform (widget): 1 file(s).
   read: {"css":{"path":"ui/components/widgets/Media.css","text":"/* Waveform */\n.ds-wave {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  height: 36px;\n}\n
   Decision: new. The nearest forms do another job: Waveform is bars for how much of a recording has played,
   ProgressRing and ProgressBar show one value against a whole, VerticalMeter one level. None takes a series.

## Step 2, scaffold
   Sparkline is already registered (an earlier run of this script): farm_component_new would refuse, so the scaffold call is skipped. The first run is docs/proof/e2e/job2/run-1.md.

## Step 3, write it (the script overwrites the scaffold's three files with the real component)
   wrote ui/components/primitives/Sparkline.tsx, ui/components/primitives/Sparkline.css, ui/components/primitives/Sparkline.example.tsx

-> farm_tokens {"recipe":"schematic-night"}
<- (8 ms) 121 roles for schematic-night · flat · crisp · plex · compact as json.
   roles read by the CSS: --ds-text-accent, --ds-text-primary, --ds-text-success, --ds-text-danger, --ds-space-10, --ds-space-5, --ds-space-16, --ds-text-muted
   not set in schematic-night: none

## Step 4, check: farm_lint on the three files, then tsc

-> farm_lint {"files":["ui/components/primitives/Sparkline.tsx","ui/components/primitives/Sparkline.css","ui/components/primitives/Sparkline.example.tsx"]}
<- (157 ms) 3 file(s) lint clean.

$ node node_modules/typescript/bin/tsc --noEmit

exit 0

## Step 5, see it in several looks

-> farm_render {"show":"Sparkline","recipe":"ledger","widths":[1280],"out_dir":"docs/proof/e2e/job2/bare-name"}
<- REFUSED (3 ms): Input validation error: Invalid arguments for tool farm_render: show: component:<Name>, page:<name>, sheet:<folder> or all
   The guide writes show: "<Name>"; the bare name is refused (see the line above). component:<Name> is the form that works.

-> farm_render {"show":"component:Sparkline","recipe":"quiet-porcelain","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job2/quiet-porcelain"}
<- (5101 ms) 1 PNG of component:Sparkline in 5096 ms: docs/proof/e2e/job2/quiet-porcelain/shot-1280.png (1280x1150).
   changed: docs/proof/e2e/job2/quiet-porcelain/shot-1280.png
   clipped: [[]]

-> farm_render {"show":"component:Sparkline","recipe":"schematic-night","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job2/schematic-night"}
<- (5065 ms) 2 PNGs of component:Sparkline in 5061 ms: docs/proof/e2e/job2/schematic-night/shot-1280.png (1280x900), docs/proof/e2e/job2/schematic-night/shot-390.png (390x966).
   changed: docs/proof/e2e/job2/schematic-night/shot-1280.png, docs/proof/e2e/job2/schematic-night/shot-390.png
   clipped: [[],[]]

-> farm_render {"show":"component:Sparkline","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job2/soft-cobalt"}
<- (4216 ms) 1 PNG of component:Sparkline in 4212 ms: docs/proof/e2e/job2/soft-cobalt/shot-1280.png (1280x1006).
   changed: docs/proof/e2e/job2/soft-cobalt/shot-1280.png
   clipped: [[]]

-> farm_render {"show":"component:Sparkline","recipe":"ledger","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job2/ledger"}
<- (3982 ms) 1 PNG of component:Sparkline in 3979 ms: docs/proof/e2e/job2/ledger/shot-1280.png (1280x1006).
   changed: docs/proof/e2e/job2/ledger/shot-1280.png
   clipped: [[]]

-> farm_render {"show":"component:Sparkline","recipe":"planify-light","widths":[390],"full_page":true,"out_dir":"docs/proof/e2e/job2/planify-light"}
<- (4008 ms) 1 PNG of component:Sparkline in 4004 ms: docs/proof/e2e/job2/planify-light/shot-390.png (390x1134).
   changed: docs/proof/e2e/job2/planify-light/shot-390.png
   clipped: [[]]

## Step 6, done: registry and files agree

-> farm_get {"kind":"component","id":"Sparkline"}
<- (3 ms) Component Sparkline (primitive) in ui/components/primitives/Sparkline.tsx.
   registry entry: {"name":"Sparkline","file":"ui/components/primitives/Sparkline.tsx","layer":"primitive","status":"draft","css":"ui/components/primitives/Sparkline.css","example":"ui/components/primitives/Sparkline.example.tsx"}

-> farm_status {}
<- (10 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 53 components, 3 languages; registry and files agree.

## Artifacts
- docs/proof/e2e/job2/ledger/shot-1280.png
- docs/proof/e2e/job2/planify-light/shot-390.png
- docs/proof/e2e/job2/quiet-porcelain/shot-1280.png
- docs/proof/e2e/job2/schematic-night/shot-1280.png
- docs/proof/e2e/job2/schematic-night/shot-390.png
- docs/proof/e2e/job2/soft-cobalt/shot-1280.png

RESULT: done
