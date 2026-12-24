# Job 8: one house per project, and rounds that make it better

A project has one place for its look and its words: its house. Pages only take from it. The farm brings the look and
the first parts, then shows and measures the real parts. It keeps no second version of them. "He" below is the person who
owns the project.

## Give a project its house

- **A new project:** `farm_house_new` with a folder, a name and a recipe. It makes the parts, the maker, the gate, the
  stage and two pages, green from the start.
- **An app that already stands:** write `house.json` beside its `package.json` (`docs/house.md`), naming the folders where
  its parts, tokens and pages lie today. `farm_house_report` then says what is there: how many looks its keys, fields
  and sheets have, which are nearly the same, which pages style themselves. Its look is class lists (Tailwind): build it once
  and name the finished style sheet as `classes`, or the report can only say how many lists it could not read.
- **One more component of the farm:** `farm_house_part`. From then on it belongs to the house.
- **What has moved apart:** `farm_house_sync` with `check`. Without it, only files the house left alone are renewed. A new
  look of the farm never arrives by sync: it is a candidate in a round.

## Look and measure

`farm_house` lists the parts, or tells one in full. `farm_render` with `project` and `show: "part:<name>"` draws it in every theme
and language; `recipe` tries another look of the farm on it. `farm_details` and `farm_geometry` take `project` and
`target: "part:<name>"`; `farm_slop_audit` takes the project's folder, `farm_contrast` its `project`.

## A round: a part or a style gets better

1. **Pick.** `farm_round_pick` says which part deserves it and why, by number. Whoever asks can name another.
2. **Try.** `farm_round_try` lays a copy of the part into `house/rounds/`, where the app cannot reach it. Read what it
   returns: what he said no to before, and why. Change the copy, keep its properties and states. Two or three candidates
   that differ in one clear idea each beat five that differ a little. A style is a piece too: `style-<file>`, or a `recipe`.
3. **Measure.** `farm_round_check`. A red candidate is never shown to him; mend it or leave it red.
4. **Show.** `farm serve`, Rounds, or the one picture it names. Say in one sentence what each candidate does better.
5. **He decides.** He answers by the number on the picture ("take 2", "I take 1 and 3"), "keep today's", or "bring the button
   back to version 1": `farm_round_decide` with those words, exactly, and the session they stand in. Words typed before he was
   shown it, or that name no choice, are refused: ask him. Or he presses a key in the Studio and types his PIN. He sets it
   himself; never set, ask for or type it, and never press his keys.
6. **Afterwards.** Commit the house. The winner is the next version in its one place, the others stand in the history with
   his reason. `farm_round_history` shows every version; `does: "back"` brings one back the same way.

A repair that changes no picture needs nobody: `farm_round_same` proves it. Words in `house/words` are free.
