# run-2-failed: an earlier run of job5.md, kept as its difference

This run came before the one recorded in `docs/proof/e2e/job5.md`. Its record was 109 lines, most of them the same as the
final one, so what is kept here is only where the two differ, as `diff job5.md <this run>` printed it
(`<` lines are the final record, `>` lines are this run). The whole record is in git: `git log --follow -- docs/proof/e2e/job5/run-2-failed.md`.

```diff
2c2
< Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:50:34.623Z
---
> Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:49:08.782Z
5c5
< <- (30 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.
---
> <- (28 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.
14c14
< <- (21 ms) 139 hit(s) for "which entry in a list is happening now"; showing 8 from 0.
---
> <- (24 ms) 139 hit(s) for "which entry in a list is happening now"; showing 8 from 0.
36c36
< <- (22 ms) 106 hit(s) for "schedule agenda of the day in order"; showing 8 from 0.
---
> <- (19 ms) 106 hit(s) for "schedule agenda of the day in order"; showing 8 from 0.
57c57
< <- (3 ms) Remix run 001-farm-home: 3 directions from a reference.
---
> <- (2 ms) Remix run 001-farm-home: 3 directions from a reference.
61c61
< <- (4 ms) Component TaskList (widget): 1 file(s).
---
> <- (3 ms) Component TaskList (widget): 1 file(s).
73c73
< <- (183 ms) recipe ledger: every must pair passes; worst --ds-text-muted on --ds-bg-app 3.33:1 (min 3).
---
> <- (159 ms) recipe ledger: every must pair passes; worst --ds-text-muted on --ds-bg-app 3.33:1 (min 3).
105,106c105,106
<    roles read by the CSS: --ds-text-md, --ds-leading-snug, --ds-text-primary, --ds-space-4, --ds-space-3, --ds-rule-strong, --ds-font-display, --ds-text-xl, --ds-weight-semibold, --ds-leading-tight, --ds-text-sm, --ds-text-secondary, --ds-border-subtle, --ds-space-2, --ds-weight-regular, --ds-z-raised, --ds-space-1, --ds-radius-lg, --ds-bg-surface, --ds-shadow-now, --ds-text-lg, --ds-text-accent, --ds-bg-accent
<    not set in schematic-night: none
---
>    roles read by the CSS: --ds-text-md, --ds-leading-snug, --ds-text-primary, --ds-space-4, --ds-space-3, --ds-rule-strong, --ds-font-display, --ds-text-xl, --ds-weight-semibold, --ds-leading-tight, --ds-text-sm, --ds-text-secondary, --ds-border-subtle, --ds-rundown-line, --ds-space-2, --ds-weight-regular, --ds-z-raised, --ds-space-1, --ds-radius-lg, --ds-bg-surface, --ds-shadow-now, --ds-text-lg, --ds-text-accent, --ds-bg-accent
>    not set in schematic-night: --ds-rundown-line
108,161c108
< -> farm_lint {"files":["ui/components/widgets/Rundown.tsx","ui/components/widgets/Rundown.css","ui/components/widgets/Rundown.example.tsx"]}
< <- (158 ms) 3 file(s) lint clean.
< 
< $ node node_modules/typescript/bin/tsc --noEmit
< 
< exit 0
< 
< -> farm_render {"show":"component:Rundown","recipe":"ledger","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job5/ledger"}
< <- (5632 ms) 2 PNGs of component:Rundown in 5625 ms: docs/proof/e2e/job5/ledger/shot-1280.png (1280x1613), docs/proof/e2e/job5/ledger/shot-390.png (390x1795).
<    changed: docs/proof/e2e/job5/ledger/shot-1280.png, docs/proof/e2e/job5/ledger/shot-390.png
<    clipped: [[],[]]
< 
< -> farm_render {"show":"component:Rundown","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/schematic-night"}
< <- (4383 ms) 1 PNG of component:Rundown in 4379 ms: docs/proof/e2e/job5/schematic-night/shot-1280.png (1280x1469).
<    changed: docs/proof/e2e/job5/schematic-night/shot-1280.png
<    clipped: [[]]
< 
< -> farm_render {"show":"component:Rundown","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/soft-cobalt"}
< <- (4013 ms) 1 PNG of component:Rundown in 4011 ms: docs/proof/e2e/job5/soft-cobalt/shot-1280.png (1280x1614).
<    changed: docs/proof/e2e/job5/soft-cobalt/shot-1280.png
<    clipped: [[]]
< 
< -> farm_render {"show":"component:Rundown","recipe":"quiet-porcelain","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/quiet-porcelain"}
< <- (4484 ms) 1 PNG of component:Rundown in 4480 ms: docs/proof/e2e/job5/quiet-porcelain/shot-1280.png (1280x1758).
<    changed: docs/proof/e2e/job5/quiet-porcelain/shot-1280.png
<    clipped: [[]]
< 
< -> farm_render {"show":"component:Rundown","recipe":"planify-light","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job5/planify-light"}
< <- (4106 ms) 1 PNG of component:Rundown in 4102 ms: docs/proof/e2e/job5/planify-light/shot-1280.png (1280x1614).
<    changed: docs/proof/e2e/job5/planify-light/shot-1280.png
<    clipped: [[]]
< 
< ## Step 6, report: what the farm knew, in the registry
< 
< -> farm_measure_image {"image":"docs/proof/e2e/job5/ledger/shot-1280.png"}
< <- (1543 ms) shot-1280.png 1280x1613: accent share 0.0001, 1 accent hue(s), tone 0.941, quiet 0.625; 10 palette colours.
<    scarce-colour asks for an accent share between 0.01 and 0.2 of a screen. This sheet of four lists: 0.0001
< 
< -> farm_get {"kind":"component","id":"Rundown"}
< <- (3 ms) Component Rundown (widget) in ui/components/widgets/Rundown.tsx.
<    registry entry: {"name":"Rundown","file":"ui/components/widgets/Rundown.tsx","layer":"widget","from":["001-farm-home/depth-is-now","001-farm-home/scarce-colour","TaskList","KeyValueList","ledger"],"status":"draft","css":"ui/components/widgets/Rundown.css","example":"ui/components/widgets/Rundown.example.tsx"}
< 
< -> farm_status {}
< <- (12 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.
< 
< ## Artifacts
< - docs/proof/e2e/job5/ledger/shot-1280.png
< - docs/proof/e2e/job5/ledger/shot-390.png
< - docs/proof/e2e/job5/planify-light/shot-1280.png
< - docs/proof/e2e/job5/quiet-porcelain/shot-1280.png
< - docs/proof/e2e/job5/schematic-night/shot-1280.png
< - docs/proof/e2e/job5/soft-cobalt/shot-1280.png
< 
< RESULT: done
---
> RESULT: FAILED: the CSS reads a role the look does not set: --ds-rundown-line
```
