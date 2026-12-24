# house.json: where a project's house is

One committed file at the root of the project (beside its `package.json`). Every farm operation, the design guard and
the project's own gate read it. The house it points at is the only source of the project's look and words; pages take.

```json
{
  "shape": 1,
  "name": "Example app",
  "house": "house",
  "parts": ["house/parts"],
  "tokens": ["house/tokens"],
  "words": "house/words",
  "pages": ["src"],
  "take": { "@house": "house/made/index.ts" },
  "stage": "house/stage",
  "gate": "npm run gate",
  "themes": ["light", "dark"],
  "langs": ["en"],
  "look": { "recipe": "quiet-ink", "dark": "ledger-night", "file": "house/tokens/look.css" }
}
```

| Field | Needed | Says |
|---|---|---|
| `shape` | yes | `1`, the version of this file |
| `name` | yes | the project, in words |
| `house` | yes | the folder of the house; whatever is under it is inside |
| `parts` | yes, a list | the warehouse: `<folder>/<name>/` holds one part, `Name.tsx`, `name.css`, `states.tsx` |
| `tokens` | yes, a list | folders or `.css` files whose sheets give the values |
| `words` | no | the folder of sentences, one `.json` per place, every language side by side |
| `pages` | yes, a list | the folders whose files only take from the house |
| `take` | yes | the import name pages use, and the file behind it |
| `stage` | no | the folder of the stage (`index.html`); without it nothing can be rendered |
| `gate` | no | the command that refuses what is outside |
| `themes`, `langs` | no | the looks the stage can show; `["light"]` and `["en"]` when left out |
| `views` | no | where a page can be seen with sample data and no sign-in: page file to address in the app, `{theme}` and `{lang}` filled in; a round shows candidates on these pages |
| `look` | no | the recipe the house takes from the farm, its dark partner and the generated file; left out when the look is the project's own |
| `sheets` | no, a list | style sheets of parts that still lie outside their own folder: an old app on its way into a house |
| `classes` | no | the project's finished style sheet, for a project whose look is written as class lists (Tailwind): a `.css` file, or the folder a build puts it in, e.g. `dist/assets`. Build the project once before a report. The farm looks up in it what each class really sets; it never guesses from a name |
| `free` | no, a list | paths the house does not own (mail templates, printed papers); the report counts them |
| `guard` | no | `warn` (also when left out): a guard only says what it would refuse. `block`: it refuses. `farm_house_new` writes `warn`; `block` is the owner's switch, per project |

Every path is relative to the folder of `house.json`, with forward slashes, and stays inside it.

## Who approves

A changed part or style is red in the gate until the person who owns the project has approved exactly those files. "He" and
"the owner" in the farm's texts mean that person. There are two ways:

- **A key in the Studio.** `farm serve`, Rounds. The browser makes a key pair, the owner types one line in a Claude Code chat to
  make the device theirs, then sets a PIN. Each decision needs the key and the PIN. Only a slow salted hash of the PIN is kept.
- **Their own words.** `farm round_decide --words "take 2"`. The farm looks for those words in the chat records of Claude Code
  on the same machine (`.claude/projects` in the home folder, or the folder `FARM_TRANSCRIPTS` names), counts only what a
  person typed after the round was shown, and only words that name the choice. That message goes into the history.

The history (`house/history/`) is committed with the project: pictures, reasons and the message that decided. The farm's
own key, the paired devices and the PIN's hash lie outside every project, in `design-farm` in the user's local data folder, or
where `FARM_PRIVATE` says.

## Finding it

The nearest `house.json` at or above the file or folder in question. None: the project has no house. One that cannot
be read or breaks the table above: an operation refuses and says why; a guard stays silent.

`--config <file>` reads a `house.json` that lies elsewhere for a project that has none yet, reading only.

## The stage's address

`<stage>/index.html?part=<name>,<name>&at=<number>&theme=<theme>&lang=<lang>&bare`: the parts to show (all when left
out), one state by its place in `states`, the look, and without headings. The farm renders and measures parts there.
The stage is built from a copy of the project: imports by the `paths` of `tsconfig.json` work, a `vite.config` is not read.
It imports the project's style sheet itself. A Tailwind 4 sheet is compiled for the files in that copy, so a candidate's new
classes are drawn too. A stage that would draw a part without its classes is refused: no picture, no round.
`states.tsx` exports `states`, a list of `{ name, draw, wide?, on? }`.

## What a guard refuses on a write

`<inside>` is anything under `house`, `parts`, `tokens`, `sheets`, `words` or `stage`. Files under `free`,
`node_modules`, `dist` and `made` are never judged, and only what the write introduced counts.

| Written file | Refused |
|---|---|
| `.css` inside | the signs of `farm slop_audit` |
| a part's `.css` | also a rule that dresses a class another part wears |
| a part's `.tsx` | also a part another folder already exports |
| `.tsx` or `.jsx` under `pages` | `className`, `style`, a colour, a size, an inline `<svg>`, an own sheet or picture, an import into the house other than `take`, a component named like a part |
| `.css`, `.scss`, `.less` elsewhere in the project | always: a look outside the house |
| `.html` elsewhere, except the project's `index.html` | one that carries its own style |

A project without
`house.json`: one hint per session, never a stop. A page drawn to choose a direction says `house: trial` in a comment at its top.

## Look-alikes inside the house

A house can grow the same disorder it was built against. The gate, the guard and `farm house_report` refuse the same
things by number:

| Look-alike | Number |
|---|---|
| two steps of one scale (text, radius) | the larger is less than 1.07 times the smaller: 18 beside 17 |
| two colour tokens | not equal, yet under 2 apart in CIEDE2000 in every theme |
| weights | more than one weight of 600 or above in the parts: 700 beside 600 |
| a bare look in a part's sheet | a text size, weight, radius, colour, shadow or time that is no token |
| a boolean beside a kind | a part that has a named kind and also a yes/no property that puts on a class; it becomes a kind. States stay yes/no: off, busy, open, current, selected, checked, disabled, active, pressed |
| two looks of one sort | keys, fields, sheets, chips or titles whose worked-out values differ in at most a quarter of what they set |

A pair that is the same at rest and differs under a finger, in dark, when switched off or on a wider screen is named with that
state, never "no difference". Two things that are nearly the same inside one part are a finding of the report; the gate does
not refuse them. Transparency is its own number: two colours are near only if theirs is within one of 255 steps and within a tenth of it.

## A house whose look is class lists (Tailwind)

With `classes` named, every element of a part that wears a class list counts as a look: its values worked out from the finished
sheet, sorted into keys, fields, titles, sheets and chips, compared like the looks of plain sheets.

- **Read:** `className="..."`, templates, `cn`, `clsx`, `twMerge` and their like, `cva` (the base with each variant), and lists
  kept elsewhere and used by name (`looks.card`, `{...looks.card}`, `tones[kind]`), also through the `paths` of `tsconfig.json`.
- **Parts of a library** (Base UI, Radix) count as the element that library draws: its `Button`, `Toggle`, `Tab`, `Trigger` and
  `Close` as keys, `Input`, `Textarea` and `Select.Trigger` as fields, `Title` as a title. `group` and `peer` only mark, they set nothing.
- **Two classes that set the same:** in `cn` and `twMerge` the later one counts, everywhere else the order in the sheet.
- **Not a look:** width, margin and place. Two buttons that differ only there are the same look.
- **One look in many places** is one look with its number of places. Taken from one list it is no look-alike.
- **Tokens** in `@theme` count like tokens in `:root`; the `:root` of the finished sheet counts over both.
- **Bare or token** is what the sheet says: `text-sm` reads a token, `text-[13px]` does not. A theme's own shadow stands written
  out in the sheet, so a shadow counts as bare only when its class writes the value.

What the farm could not see stands in the report, in its summary and in the gate's text: class lists no sheet explains, a
named sheet that does not exist, lists put together at run time (with file and line), colours it cannot read. A list put together
from a value the farm cannot follow (`bg-${name}`) is one of those. A class handed in by whoever uses a part is read where it is written.
