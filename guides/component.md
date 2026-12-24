# Job 2: make a new component on the farm's tokens

For a project that has a house, the part is made there (`farm_guide` job `house`). This job is for the farm's own library.

A farm component reads only roles, so it works in every look the farm holds and in every look it will hold.

## Steps

1. **Variant before new.** `farm_search` the job the component does (kinds: component), or `farm_list` a whole
   layer. The same job in another form is a variant prop on the existing component, not a new one;
   `farm_component_code` shows its source, and
   `farm_component_variant` records the variant once it is written.
2. **Scaffold.** `farm_component_new` with the name, the layer and one sentence of purpose. It writes
   `Name.tsx`, `Name.css` and `Name.example.tsx`, adds the export and registers the component as a draft. It
   refuses when a near match exists and names it; pass `force` only with a reason.
3. **Write it.** Rules, all checked in step 4:
   - CSS reads only `--ds-*` roles: no raw colour, no facet name, no `[data-*]` selector. A need the roles do not
     express becomes a new role with a value in the facets, never a one-off colour. `farm_tokens` lists the roles.
   - Classes are `ds-` + BEM (`ds-card__title`, `ds-btn--primary`); states are `is-active`.
   - Icons come through the `Icon` registry. An icon-only control takes `label`; switches, meters, timers and
     segmented controls carry their ARIA role.
   - Spacing is `calc(var(--ds-space-N) * …)` so density facets scale it.
   - The example file shows every variant and state with real content, no lorem ipsum.
4. **Check.** `farm_lint` on the three files, then `npx tsc --noEmit`.
5. **See it in several looks.** `farm_render` with `show: "component:<Name>"` under at least three unlike recipes (a light
   one, a dark one, a glass or neumorphic one) and at 390 wide. Fix what only works in one look.
6. **Done.** `farm_component_done` takes it off draft: it checks the three files, the example and lint again and
   refuses with what is left. Then `farm_status` must report no drift. The Studio shows the component as soon as
   its example file exists.
