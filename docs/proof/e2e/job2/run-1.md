# End-to-end run through the MCP server: job 2, a new component from scratch on the farm's tokens (Sparkline)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:44:01.588Z

-> farm_status {}
<- (26 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 52 components, 3 languages; registry and files agree.

-> farm_guide {"job":"component"}
<- (2 ms) Make a new component on the farm's tokens: guides/component.md.
   guide steps: 1. **Variant before new.** 2. **Scaffold.** 3. **Write it.** 4. **Check.** 5. **See it in several looks.** 6. **Done**

## Step 1, variant before new: does anything already draw a series over time?

-> farm_search {"query":"trend sparkline chart series over time","kinds":["component"]}
<- (19 ms) 18 hit(s) for "trend sparkline chart series over time"; showing 10 from 0.
   hits: TimeChip, AnalogClock, AppGrid, AppTile, Badge, Card, CardHeader, CountdownCard, DigitalClock, DottedRule

-> farm_search {"query":"line graph history of a value","kinds":["component"]}
<- (14 ms) 52 hit(s) for "line graph history of a value"; showing 10 from 0.
   hits: KeyValueList, NavTabs, AppShell, CreateTile, NotificationItem, SideRail, StatusBanner, TopBar, Badge, Card

-> farm_list {"kind":"component","layer":"primitive"}
<- (3 ms) 16 components in layer primitive; rows 1 to 16.
   primitives: Icon, Button, IconButton, Badge, StatusDot, Avatar, AvatarGroup, SegmentedControl, SearchInput, TextField, MetaItem, DottedRule, Card, CardHeader, ProgressBar, ProgressRing

-> farm_component_code {"name":"Waveform","parts":["css"]}
<- (2 ms) Component Waveform (widget): 1 file(s).
   read: ["name","layer","files","props","omitted"]
   Decision: new. The nearest forms do another job: Waveform is bars for how much of a recording has played,
   ProgressRing and ProgressBar show one value against a whole, VerticalMeter one level. None takes a series.

## Step 2, scaffold

-> farm_component_new {"name":"Sparkline","layer":"primitive","purpose":"A series over time as one stroke with a dot on the latest value: the trend beside a figure, in a row of facts or alone in a card."}
<- (6 ms) Scaffolded Sparkline (primitive) in ui/components/primitives/Sparkline.tsx with its CSS and example; registered as a draft, root class ds-sparkline.
   changed: ui/components/primitives/Sparkline.tsx, ui/components/primitives/Sparkline.css, ui/components/primitives/Sparkline.example.tsx, ui/index.ts, registry.json

## Step 3, write it (the script overwrites the scaffold's three files with the real component)
   wrote ui/components/primitives/Sparkline.tsx, ui/components/primitives/Sparkline.css, ui/components/primitives/Sparkline.example.tsx

-> farm_tokens {"recipe":"schematic-night"}
<- (7 ms) 121 roles for schematic-night · flat · crisp · plex · compact as json.
   roles read by the CSS: --ds-text-accent, --ds-text-primary, --ds-text-success, --ds-text-danger, --ds-space-10, --ds-space-5, --ds-space-16, --ds-text-muted
   not set in schematic-night: none

## Step 4, check: farm_lint on the three files, then tsc

-> farm_lint {"files":["ui/components/primitives/Sparkline.tsx","ui/components/primitives/Sparkline.css","ui/components/primitives/Sparkline.example.tsx"]}
<- (160 ms) 3 finding(s) in 3 file(s).

RESULT: FAILED: lint findings: [{"file":"ui/components/primitives/Sparkline.tsx","line":63,"rule":"ds-classes","found":"ds-spark--","fix":"Use ds-<block> BEM classes (and is-<state>); a look comes from --ds-* roles in the component's CSS, not from utility classes."},{"file":"ui/components/primitives/Sparkline.tsx","line":63,"rule":"ds-classes","found":"ds-spark--","fix":"Use ds-<block> BEM classes (and is-<state>); a look comes from --ds-* roles in the component's CSS, not from utility classes."},{"file":"ui/components/primitives/Sparkline.tsx","line":63,"rule":"ds-classes","found":"ds-spark--","fix":"Use ds-<block> BEM classes (and is-<state>); a look comes from --ds-* roles in the component's CSS, not from utility classes."}]
