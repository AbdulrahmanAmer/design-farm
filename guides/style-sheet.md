# Job 6: references in, the look of an app's house out

From a handful of reference images, and the app as it is today, to one look in the app's house.

## Steps

1. **Take every image in.** `farm_ref_add` for each reference, and for the current app (origin: own work), so the
   new look can be measured against what it replaces.
2. **Harvest every reference** (`farm_guide` job `harvest`), in full, before step 3: a blend or a remix draws on the facets a
   harvest produces.
3. **Write down what each reference does well**, with its numbers (accent share, hue count, quiet, tone, radii, type),
   and what is wrong with the current app. This becomes the remix contract's keep and drop lists.
4. **Blend.** Recipes that take each axis from the reference that does it best (`farm_recipe_add`); a facet that mixes
   references itself is registered with `blend` (`farm_facet_add`). `farm_contrast` on each; `farm_compare` against every
   reference: a blend that is a COPY of one reference is that reference.
5. **Remix** when something new is wanted (`farm_guide` job `remix`). Its pages are trials for choosing a direction; nothing is
   built from them.
6. **Show the choice on real parts.** The app has a house: `farm_round_try` with piece `style-look` and each recipe, then
   `farm_round_check`; he decides on his own pages. It has none yet: he picks from the trials, side by side, then
   `farm_house_new` with the picked recipe, or a `house.json` for the app that stands (`farm_guide` job `house`).
7. **Bank a remix direction** with `farm_remix_bank` before it goes into the house.
8. **Record and commit.** Notes per reference; `farm_status` with no drift; one commit per harvest, one per remix.
   Never push without the owner's go-ahead.
