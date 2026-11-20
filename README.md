# design-farm

A farm of design languages. You feed it reference images. It **measures** them, splits each one into
independent **facets** (palette, depth, shape, type, density), and keeps the components it finds as
**role-only React components** that work under any combination of facets. Each new reference adds options to
the axes, so the number of looks multiplies, including ones no reference ever had.

```bash
git clone --recurse-submodules https://github.com/AbdulrahmanAmer/design-farm.git
cd design-farm
npm install                       # also fetches vendor/screenshot-to-code if the clone skipped it, then runs the doctor
pip install -r requirements.txt   # Pillow, for measure/palette.py
npm run doctor                    # checks Node, the upstream submodule, node_modules, Python + Pillow, Playwright
npm run dev                       # playground on :5178. Dashboard /, board #board, gallery #components, Mixer bottom-right
npm run build                     # type-check + build
npm test                          # measure/remix.py tests (Python + Pillow)
```

**Agents.** `AGENTS.md` holds the rules (Claude Code reads it via `CLAUDE.md`). The skills are in `.claude/skills/`,
which Claude Code and OpenCode both load when you open the repo, so `harvest`, `screenshot-to-code` and `unslop`
are available in either one with no extra config.

```tsx
import { applyRecipe, recipes, Card, Button } from "./ui"; // ui/index.ts also pulls in tokens/index.css
applyRecipe(recipes["soft-cobalt"]);                         // or any { palette, depth, shape, type, density }
```

## How it grows

1. **Harvest** a reference with the [`harvest` skill](.claude/skills/harvest/SKILL.md). It measures colours with
   `measure/palette.py`, decomposes the reference into facets, reuses or extends components (variant before new),
   rebuilds the reference as a page, verifies it, and records provenance in `registry.json`.
2. **Mix** in the playground Mixer, or with URL params (`?palette=cobalt-signal&depth=lifted&shape=crisp`).
   Keep good finds as named recipes in `registry.json`.
3. **Remix** a reference with the [`remix` skill](.claude/skills/remix/SKILL.md) when the goal is something new,
   not a copy: an inspiration contract (principles to keep, signature to drop), several directions built in a
   clean room, and `measure/remix.py` measuring each render against the reference. See [docs/remix.md](docs/remix.md).

[docs/method.md](docs/method.md) explains the model, the tools and the environment gotchas.
[AGENTS.md](AGENTS.md) lists the rules agents follow.

## Repo map

| Path | What |
|---|---|
| `tokens/` | `base.css` scales · `facets/{palette,depth,shape,type,density}` · `index.css` · `index.ts` (`applyRecipe`) |
| `ui/` | component library: primitives, navigation, widgets, illustrations |
| `playground/` | Vite app: pages rebuilt from refs, gallery, Mixer |
| `remix/NNN-slug/` | one remix run: contract, directions, judgement, proof |
| `refs/NNN-name/` | `notes.md` (measured vs shipped, deviations). The reference image itself stays local (gitignored): it is someone else's work |
| `registry.json` | refs, facets, recipes, components, provenance |
| `tools/` | `setup.mjs` (fetch submodule + doctor) · `palette.py` (measure colours) · `curve.mjs` (Bézier geometry) · `shoot.mjs` (screenshot matrix) · `export-css.mjs` (flatten tokens for pages that can't import the farm) · `remix.py` (fingerprint an image; structure and palette distance; `check` a remix run) · `snippets/` |
| `.claude/skills/` | `harvest` · `remix` · `screenshot-to-code` · `unslop` (CC BY 4.0). Loaded by Claude Code and OpenCode |
| `AGENTS.md` | agent rules (OpenCode, Codex; Claude Code via `CLAUDE.md`) |
| `vendor/screenshot-to-code` | upstream app, git submodule (MIT) |

## Facets

| Axis | Options | Roles it sets |
|---|---|---|
| palette | `violet` (001) · `violet-night` (derived) · `cobalt-signal` (002) · `nocturne` · `daybreak` · `tide` · `ember` (003) · `ink` · `porcelain` · `ember-quiet` · `celadon` (004) | every colour role (incl. danger and warn), selection/highlight, `--ds-ink`, light physics `--ds-light` / `--ds-shade`, pane body `--ds-glass`, and optionally a wall `--ds-wall` (gradient layers the body paints over the canvas) |
| depth | `lifted` (001) · `neumorphic` (002) · `flat` (derived) · `glass` (003) · `glass-still` (004) | `--ds-shadow-0…3`, `-frame`, `-accent`, `-inset(-sm)`, `-control`, `-tile`, `-selected`, `--ds-filter-1/2` (drop-shadow for SVG shapes), `--ds-track-size`, `--ds-rail-*`; a depth may also re-map surfaces (`glass`, `glass-still`: translucent panes, no app frame) |
| shape | `rounded` (001) · `soft` (002) · `crisp` (derived) · `capsule` (003, reused by 004) | `--ds-radius-xs…2xl` |
| type | `urbanist` (001) · `manrope` (002) · `system` (derived) | `--ds-font-sans`, `--ds-font-display` |
| density | `compact` ×0.8 · `comfortable` ×1 · `roomy` ×1.2 | `--ds-density`, which scales every `--ds-space-*` and control height |

11 × 5 × 4 × 3 × 3 = **1,980 looks** from four references. Named recipes: `planify-light`, `planify-dark`, `soft-cobalt`,
`lens-nocturne`, `lens-daybreak`, `lens-tide`, `lens-ember`, `quiet-ink`, `quiet-porcelain`, `quiet-ember`, `quiet-celadon`.

The glass facets are paint only: no `backdrop-filter`. `glass` (003) is the lit one: specular edges, a solid bead for
the selected thing. `glass-still` (004) is the quiet one: hairline panes that cast nothing, a tinted hairline for the
selected thing. Neither has been checked in a browser yet (see the notes in `refs/003-lens-glass` and `refs/004-quiet-glass`).

Base scales (all recipes): type 11 / 12 / 13 / 14 / 16 / 20 / 26 / 40 · weights 300 (large figures) / 400 / 500 / 600 / 700 · spacing on a 4px grid × density ·
controls 28 / 36 / 40 × density.

## Component map

### Primitives: `ui/components/primitives/`

| Component | Key props | First seen as (ref 001) |
|---|---|---|
| `Icon` | `name`, `size`, `filled`, `label?` | every icon |
| `Button` | `variant: primary \| inverse \| soft \| surface \| ghost \| dashed \| danger \| danger-soft`, `size`, `leadingIcon`, `trailing` | Accept invite · Add new board · Reschedule · Edit/Share/Clear · Export data + `xls` · Restart / Block (ref 003) · Refresh as a pane (ref 004) |
| `IconButton` | `icon`, `label` (required), `variant: ghost \| soft \| surface \| accent`, `dot` | bell, gear, `…`, calendar pager |
| `Badge` | `tone: accent \| success \| danger \| warn \| neutral`, `variant: solid \| soft`, `size: xs \| sm \| md` | High · Package design · Motion design · NEW · xls · "Wi-Fi will drop" (ref 003) |
| `StatusDot` | `tone`, `ring` | green "live" dot, amber/green rail dots |
| `Avatar`, `AvatarGroup` | `name`, `src?`, `size: xs \| sm \| md \| lg` / `people`, `max`, `onAdd` | Rachel Lee, Today-tasks team + "+" |
| `SegmentedControl` | `options`, `value`, `onChange`, `variant: filled \| plain` | Light/Dark switch, list/grid/board view, Mixer axes |
| `SearchInput`, `TextField` | native input props | "Search or type command", quick-reply field |
| `MetaItem`, `DottedRule` | `icon` | "Sat, 10 May", "11 AM – 11:45 AM", calendar separators |
| `Card`, `CardHeader` | `elevation 0–3`, `padding`, `radius`, `tone: surface \| accent \| sunken`, `interactive` / `title`, `actions`, `adornment` | every panel |
| `ProgressBar`, `ProgressRing` | `value`, `tone` (incl. `highlight`), `label`, `valuePosition` | task progress, 90% / 65% rings, battery |

### Navigation and layout: `ui/components/navigation/`

| Component | Notes |
|---|---|
| `AppShell` | Rounded frame on the canvas: rail column plus header and main content |
| `TopBar` | Three slots (`start`, `center`, `end`). `variant="capsule"` (ref 003) makes it its own raised bar, for layouts with no app frame |
| `NavTabs` | Icon + label links; the current link gets an underline and `aria-current="page"`. `variant="capsule"` (ref 003) is a phone tab bar: stacked icon + label in one capsule, coloured by `--ds-rail-*`, the current tab the only filled one |
| `SideRail` | Wave-silhouette rail. Fixed-ratio caps and a stretching body; inset from `tools/curve.mjs rail`. Items take a `badge` and a `dot`. Restyled per depth facet via `--ds-rail-*` |

### Widgets: `ui/components/widgets/`

| Component | Reference block |
|---|---|
| `Greeting` + `WorkspaceTokens` | "Hi, James! What are your plans for today?" |
| `CreateTile` (`square` / `row`) | dashed + tile, "Add new assignment" |
| `FeatureCard` | Stay organized / Sync your notes / Collaborate and share |
| `NotificationItem` + `SwipeActions` | Upcoming event (raised, tray revealed) and Message cards. With `leading` it is an entity row: a device card with avatar, facts and one action (ref 003) |
| `AssignmentCard` | packaging-concept assignment |
| `CalendarCard` = `WeekStrip` + `TimeSlot` + `AgendaItem` | May 2021 agenda |
| `TaskList` / `TaskRow` | Today tasks table with a highlighted (raised) row |
| `PromoCard` | Go premium! |
| `StatCard` | Marketing 90% / Typography 65% |
| `MeetingCard` | Board meeting invite |
| `CalendarIllustration`, `NotesIllustration`, `CollaborateIllustration`, `GiftIllustration` | line-art spots; fills read `--ds-illus-paper` / `--ds-illus-accent` |

#### Ambient widgets (ref 002)

`useNow` drives the live ones; pass `value` / `now` to freeze them.

| Component | File | Reference block | Notes |
|---|---|---|---|
| `DigitalClock` | `Clocks.tsx` | 09:44 · 09/24 Thu · 40% | live; optional `meter` |
| `AnalogClock` | `Clocks.tsx` | dial with cobalt ring, yellow knob | 200-unit SVG: ring r96, ticks r74→80 (majors from 70); raised face at 13% inset and hub at 35% |
| `DayChips` | `Readouts.tsx` | 21 22 23 **24** 25 | raised round chips; selected = `bg-selected` |
| `WeatherCard` | `Readouts.tsx` | fine · 00 °C · sun | raised plate + DayChips |
| `TimeChip`, `CountdownCard` | `Readouts.tsx` | Birthday left 098d 02h 15m | counts down to `target`; `role="timer"` |
| `AppTile`, `AppGrid` | `Controls.tsx` | launcher tiles, fan, photo frame | raised square that presses in on `:active`; `filled` for silhouette glyphs |
| `KnobSwitch`, `Smiley` | `Controls.tsx` | "luck…" toggle | `role="switch"`; inset track, 84px raised knob |
| `IntakeStepper` | `Controls.tsx` | Water intake − cup 0/8 + | cup fills via clip path |
| `Waveform`, `sampleWaveform` | `Media.tsx` | blue/yellow waveform | played bars use the accent, the rest the highlight |
| `TransportControls`, `MusicPlayer` | `Media.tsx` | ◀ ● ▶ pill | knob is inset when paused, raised while playing |
| `VerticalMeter`, `MeterGroup` | `Meters.tsx` | Count down: Today / Week / Month / Year | inset 12×128 well; `role="meter"` |

#### Status and facts (refs 003, 004): `Status.tsx`

| Component | Reference block | Notes |
|---|---|---|
| `StatusBanner` | ✓ Internet is working | tinted icon disc + the state in words; `tone: success \| danger \| warn \| accent \| neutral`; `role="status"` |
| `ReadoutGroup` + `Readout` | Line speed: Down 5.8 MB/s · Up 0.6 MB/s | a definition list of large tabular figures split by hairlines; `divided` draws a rule above; `figures="light"` (ref 004) sets them in weight 300 |
| `KeyValueList` | Devices 4 · Router on for 2d 8h 4m · Firmware | label and value rows; put it in a `Card` with `padding="none"` |

### Layouts: `playground/pages/`

**Dashboard** (ref 001) uses a 6-column grid with named areas. It drops to 4 columns below 1280px and to
1 column below 860px.

```
greeting greeting create f1     f2   f3
notif    notif    assign assign cal  cal
tasks    tasks    tasks  promo  side side     (side = 2 stat cards + meeting)
```

**Board** (ref 002) uses a 4-column phone grid, max 520px wide:

```
clock    clock    weather  weather
apps     apps     analog   analog
birthday birthday luck     luck
music    music    meters   meters
fan      frame    water    water
```

**Router** (refs 003 and 004, `#router`; opens in `lens-nocturne`, try `?recipe=quiet-ink`) has no app frame: cards sit on the canvas and its wall. Wide: `SideRail`
beside a capsule `TopBar` and three columns. Below 1180px two columns; below 860px one column, max 568px,
and the navigation becomes the capsule `NavTabs` under the content.

```
rail | top bar ..............................
     | Home          Devices       Router
     | status+speed  device card   restart confirmation
     | facts         device card
     | Refresh       ...
```

## Licence

MIT, see [LICENSE](LICENSE) and [NOTICE](NOTICE). Third-party parts keep their own: `vendor/screenshot-to-code` is MIT (Abi Raja) and
`.claude/skills/unslop` is CC BY 4.0 (Damir Sokolovsky; keep the credit). Reference images are not included.
