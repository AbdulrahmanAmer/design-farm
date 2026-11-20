# run-1: an earlier run of job5.md, kept as its difference

This run came before the one recorded in `docs/proof/e2e/job5.md`. Its record was 166 lines, most of them the same as the
final one, so what is kept here is only where the two differ, as `diff job5.md <this run>` printed it
(`<` lines are the final record, `>` lines are this run). The whole record is in git: `git log --follow -- docs/proof/e2e/job5/run-1.md`.

```diff
2c2
< Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:50:34.623Z
---
> Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:47:50.287Z
5c5
< <- (30 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.
---
> <- (27 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 53 components, 3 languages; registry and files agree.
14c14
< <- (21 ms) 139 hit(s) for "which entry in a list is happening now"; showing 8 from 0.
---
> <- (20 ms) 138 hit(s) for "which entry in a list is happening now"; showing 8 from 0.
25c25
< <- (20 ms) 34 hit(s) for "current entry list plane depth"; showing 8 from 0.
---
> <- (18 ms) 33 hit(s) for "current entry list plane depth"; showing 8 from 0.
33c33
<    component Rundown: Rundown
---
>    component TaskList: TaskList
36c36
< <- (22 ms) 106 hit(s) for "schedule agenda of the day in order"; showing 8 from 0.
---
> <- (17 ms) 105 hit(s) for "schedule agenda of the day in order"; showing 8 from 0.
61c61
< <- (4 ms) Component TaskList (widget): 1 file(s).
---
> <- (3 ms) Component TaskList (widget): 1 file(s).
73c73
< <- (183 ms) recipe ledger: every must pair passes; worst --ds-text-muted on --ds-bg-app 3.33:1 (min 3).
---
> <- (157 ms) recipe ledger: every must pair passes; worst --ds-text-muted on --ds-bg-app 3.33:1 (min 3).
97,98c97,101
< <- (3 ms) 32 components in layer widget; rows 1 to 32.
<    Rundown is already registered (an earlier run of this script): farm_component_new would refuse, so the scaffold call is skipped. The first run is docs/proof/e2e/job5/run-1.md.
---
> <- (3 ms) 31 components in layer widget; rows 1 to 31.
> 
> -> farm_component_new {"name":"Rundown","layer":"widget","purpose":"A day's plan, an agenda or a run's steps in order on a ruled list; the entry happening now is the only thing that leaves the plane.","from":["001-farm-home/depth-is-now","001-farm-home/scarce-colour","TaskList","KeyValueList","ledger"]}
> <- (6 ms) Scaffolded Rundown (widget) in ui/components/widgets/Rundown.tsx with its CSS and example; registered as a draft, root class ds-rundown.
>    changed: ui/components/widgets/Rundown.tsx, ui/components/widgets/Rundown.css, ui/components/widgets/Rundown.example.tsx, ui/index.ts, registry.json
104,105c107,108
< <- (7 ms) 121 roles for schematic-night · flat · crisp · plex · compact as json.
<    roles read by the CSS: --ds-text-md, --ds-leading-snug, --ds-text-primary, --ds-space-4, --ds-space-3, --ds-rule-strong, --ds-font-display, --ds-text-xl, --ds-weight-semibold, --ds-leading-tight, --ds-text-sm, --ds-text-secondary, --ds-border-subtle, --ds-space-2, --ds-weight-regular, --ds-z-raised, --ds-space-1, --ds-radius-lg, --ds-bg-surface, --ds-shadow-now, --ds-text-lg, --ds-text-accent, --ds-bg-accent
---
> <- (6 ms) 121 roles for schematic-night · flat · crisp · plex · compact as json.
>    roles read by the CSS: --ds-text-primary, --ds-space-4, --ds-space-3, --ds-rule-strong, --ds-font-display, --ds-text-xl, --ds-weight-semibold, --ds-leading-tight, --ds-text-sm, --ds-text-secondary, --ds-border-subtle, --ds-text-md, --ds-leading-snug, --ds-space-2, --ds-weight-regular, --ds-z-raised, --ds-space-1, --ds-radius-lg, --ds-bg-surface, --ds-shadow-now, --ds-text-lg, --ds-text-accent, --ds-bg-accent
109c112
< <- (158 ms) 3 file(s) lint clean.
---
> <- (154 ms) 3 file(s) lint clean.
116c119
< <- (5632 ms) 2 PNGs of component:Rundown in 5625 ms: docs/proof/e2e/job5/ledger/shot-1280.png (1280x1613), docs/proof/e2e/job5/ledger/shot-390.png (390x1795).
---
> <- (5850 ms) 2 PNGs of component:Rundown in 5841 ms: docs/proof/e2e/job5/ledger/shot-1280.png (1280x1628), docs/proof/e2e/job5/ledger/shot-390.png (390x1885).
121c124
< <- (4383 ms) 1 PNG of component:Rundown in 4379 ms: docs/proof/e2e/job5/schematic-night/shot-1280.png (1280x1469).
---
> <- (4229 ms) 1 PNG of component:Rundown in 4225 ms: docs/proof/e2e/job5/schematic-night/shot-1280.png (1280x1483).
126c129
< <- (4013 ms) 1 PNG of component:Rundown in 4011 ms: docs/proof/e2e/job5/soft-cobalt/shot-1280.png (1280x1614).
---
> <- (3994 ms) 1 PNG of component:Rundown in 3991 ms: docs/proof/e2e/job5/soft-cobalt/shot-1280.png (1280x1629).
131c134
< <- (4484 ms) 1 PNG of component:Rundown in 4480 ms: docs/proof/e2e/job5/quiet-porcelain/shot-1280.png (1280x1758).
---
> <- (4074 ms) 1 PNG of component:Rundown in 4071 ms: docs/proof/e2e/job5/quiet-porcelain/shot-1280.png (1280x1786).
136c139
< <- (4106 ms) 1 PNG of component:Rundown in 4102 ms: docs/proof/e2e/job5/planify-light/shot-1280.png (1280x1614).
---
> <- (4123 ms) 1 PNG of component:Rundown in 4120 ms: docs/proof/e2e/job5/planify-light/shot-1280.png (1280x1590).
142,145d144
< -> farm_measure_image {"image":"docs/proof/e2e/job5/ledger/shot-1280.png"}
< <- (1543 ms) shot-1280.png 1280x1613: accent share 0.0001, 1 accent hue(s), tone 0.941, quiet 0.625; 10 palette colours.
<    scarce-colour asks for an accent share between 0.01 and 0.2 of a screen. This sheet of four lists: 0.0001
< 
147c146
< <- (3 ms) Component Rundown (widget) in ui/components/widgets/Rundown.tsx.
---
> <- (2 ms) Component Rundown (widget) in ui/components/widgets/Rundown.tsx.
151c150
< <- (12 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.
---
> <- (11 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 54 components, 3 languages; registry and files agree.
159a159,163
> - registry.json
> - ui/components/widgets/Rundown.css
> - ui/components/widgets/Rundown.example.tsx
> - ui/components/widgets/Rundown.tsx
> - ui/index.ts
```
