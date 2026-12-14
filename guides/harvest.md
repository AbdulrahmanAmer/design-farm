# Job 3: turn a reference image into a full design language

The farm grows one reference at a time. A harvest adds **options to independent axes** (palette, depth, shape,
type, density), so every new image multiplies the looks instead of adding one more copy. This is the faithful
path; for something new, use job 4 (remix).

## Steps

1. **Take it in.** `farm_ref_add` with the image, a slug, a title and the origin. References are other people's
   work: the image stays local (gitignored); only `notes.md` is committed.
2. **Image to code.** Rebuild one screen of the reference as HTML and CSS with the screenshot-to-code method
   (`.claude/skills/screenshot-to-code/SKILL.md`; upstream prompts in `vendor/screenshot-to-code/backend/prompts/`),
   every value a CSS custom property, in `refs/NNN-name/rebuild/`. `farm_render` it at the reference's width and
   `farm_compare_sheet` it beside the reference (the sheet stays in `refs/NNN-name/`); list the differences, fix,
   repeat, three rounds at most. Its custom properties are the reference's style sheet and the first draft of every
   facet below. Skipping this step leaves the farm with colours only, and nothing to blend or remix.
3. **Measure, do not eyeball.** `farm_measure_image` (and again with `crop` for a single widget). The accent
   fills are the designer's exact values; the quantized table gives surfaces; ink is the darkest frequent colour.
   A screenshot's thin text has coloured edges, which can come back as a blue or orange accent that is not
   there: read an accent from a crop of a filled shape (a button, a bar), never from the whole frame alone.
4. **Split into facets.** For each axis decide: reuse an existing option (`farm_list` with kind facet and the
   axis, `farm_get` for the roles one sets, `farm_contrast` for its text pairs) or add one. Write a new facet as one CSS file holding `[data-<axis>="<id>"] { … }`:
   - palette: every role `palette/violet` sets, including `--ds-light` and `--ds-shade` (the light physics);
   - depth: every `--ds-shadow-*` and `--ds-rail-*` role, from `--ds-light`, `--ds-shade` and role colours only,
     so it works on any palette;
   - shape: radii xs to 2xl; type: the families (and the `fonts` field for web fonts); density: only when the
     rhythm is clearly tighter or looser than x0.8, x1, x1.2.
5. **Add them.** `farm_facet_add` per facet (it checks the roles, the contrast and the id, files it, registers
   it and regenerates `tokens/index.css`), then `farm_recipe_add` for the reference's own look.
6. **Components: variant before new.** List every component in the image; for each, job 2
   (`farm_guide` with job `component`). Give `ref` so the registry knows where it came from.
7. **Rebuild the reference as a page** from library components only, with its real content, and compare:
   `farm_render` the page at the reference's width, `farm_compare` for the numbers, `farm_compare_sheet` to see both
   side by side (the sheet stays in the reference's folder, which is never committed); list concrete differences,
   fix, repeat. Then render the new
   facets against **other** palettes and depths; fix what only works in its own recipe.
8. **Make it a language.** `farm_language_build` from the recipe: flat tokens, component CSS, a specimen and
   `LANGUAGE.md` for projects that cannot import the farm. Those four files are build output (not committed;
   `farm_sync` writes them again). What you write and commit is `kits/<id>/RULES.md`: what the language is for
   and what never to do with it; call `farm_language_build` again and `LANGUAGE.md` takes the rules in. A project
   that only needs the tokens of every look takes one file from `farm_tokens_export`.
9. **Record.** `refs/NNN-name/notes.md`: measured values, what was reused, what was added, deliberate
   deviations. `farm_status` must report no drift. One commit per harvest: `harvest(NNN-name): …`. Never push
   without the owner's go-ahead.
