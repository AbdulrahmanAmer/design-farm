# The house

One place for the look and the words. Pages only take from it. `house.json` at the project's root says where each branch is.

| Branch | Holds |
|---|---|
| `parts/<name>/` | the warehouse: `Name.tsx`, `name.css`, `states.tsx` with every look the part can have |
| `tokens/` | the values; `look.css` comes from the design farm |
| `words/<place>.json` | every sentence, all languages side by side |
| `stage/` | shows the warehouse: `?part=button&theme=dark` |
| `rounds/` | candidates that nobody has approved; the app can never take them |
| `history/` | every version: picture, day, his words |
| `maker/`, `made/`, `lib/` | the maker and gate (from the farm), what the maker writes, small helpers |

Change a look: `farm round_try`, `farm round_check`, then a human decides in the Studio. A repair that changes no
picture: `farm round_same`. Build and commit: `npm run gate`.
