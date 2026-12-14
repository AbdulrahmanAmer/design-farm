# Job 6: references in, a design system and style sheet for an app out

The whole road from a handful of reference images (and the app as it is today) to a style sheet the app can ship.
It strings jobs 3 and 4 together in the only order that works: **nothing can be blended or remixed until it is
harvested**, because a blend or a remix draws on the facets a harvest produces.

## Steps

1. **Take every image in.** `farm_ref_add` for each reference, and for the current app (origin: own work), so the
   new look can be measured against what it replaces.
2. **Harvest every reference (job 3, `farm_guide` job `harvest`), in full, before step 3.** Image to code first: rebuild a
   screen of each reference with the screenshot-to-code method, render it (`farm_render`), set it beside the reference
   (`farm_compare_sheet`) and fix until close; its CSS custom properties are the reference's style sheet. Then measure
   (`farm_measure_image` on crops, `bench trace` for radii), split into facets, `farm_facet_add` each with `ref`, and
   `farm_recipe_add` the reference's own look. `farm_remix_start` refuses a reference that has no facet or recipe.
3. **Write down what each reference does well**, with its numbers (accent share, hue count, quiet, tone, radii, type),
   and what is wrong with the current app. This becomes the remix contract's keep and drop lists.
4. **Blend.** Recipes that take each axis from the reference that does it best (`farm_recipe_add`); a facet that mixes
   references itself is registered with `blend` (`farm_facet_add`). `farm_contrast` on each recipe; render each on the app's
   real screens (`farm_render` with `show` and `recipe`); `farm_compare` against every reference: a blend that is a COPY
   of one reference is that reference.
5. **Remix** when something new is wanted (job 4, `farm_guide` job `remix`): `farm_remix_start` on the main reference, a
   contract with the app's real content, clean-room builders, `farm_remix_check`, and `farm_compare` of every direction
   against the other references and the current app (all must be NEW).
6. **The owner picks by eye**, from blends and directions rendered side by side. A judge who built nothing ranks them first.
7. **Bank.** `farm_remix_bank` the picked direction, or keep the picked blend recipe.
8. **Build the language.** `farm_language_build` with the app's name as id, the picked recipe, and a dark partner if the
   app has a dark mode. Write `kits/<id>/RULES.md` (what the language is for, what never to do), build again.
9. **Ship the style sheet.** The kit's `tokens.css` and `components.css`, or one file from `farm_tokens_export`.
   Map every colour and size the app uses today to a `--ds-*` role; `farm_slop_audit` the app afterwards.
10. **Record and commit.** Notes per reference; `farm_status` with no drift; one commit per harvest, one per remix,
    one for the language. Never push without the owner's go-ahead. Reference images and rebuild sheets never enter git.
