# run-2: an earlier run of job3.md, kept as its difference

This run came before the one recorded in `docs/proof/e2e/job3.md`. Its record was 373 lines, most of them the same as the
final one, so what is kept here is only where the two differ, as `diff job3.md <this run>` printed it
(`<` lines are the final record, `>` lines are this run). The whole record is in git: `git log --follow -- docs/proof/e2e/job3/run-2.md`.

```diff
2c2
< Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T08:23:48.527Z
---
> Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T08:21:44.862Z
7,9c7,11
<    this is round 3 of the rebuild. Changed for this round:
<    - Palette slate-indigo: --ds-shade from rgba(26, 44, 68, 0.2) to rgba(26, 44, 68, 0.42), so cards separate on depths that draw shadows. The facet is this run's own and farm_facet_add never overwrites, so the file is edited by the script and farm_sync is called; the same token is brought up to date in kits/manual/tokens.css.
<    - Nothing on the rebuilt page changed: the recipe's depth is flat and draws no shade.
---
>    this is round 2 of the rebuild. Changed for this round:
>    - Page content: the sample call gains mix, full_page and a third next line, so the pane is 5 lines longer.
>    - Page content: the answer list gains its summary entry, so the text column runs to the frame's end.
>    - Page CSS, narrow layout: the contents list's inset is 8 px, so its group titles start on the page's 16 px edge.
>    - Nothing in a component or a facet changed: the language built in round 1 is still what the library holds.
14c16
< <- (5 ms) Reference 012-stripe-api-reference: Stripe API reference: the Charge object.
---
> <- (4 ms) Reference 012-stripe-api-reference: Stripe API reference: the Charge object.
21c23
< <- (1818 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (1782 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
31c33
< <- (445 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
---
> <- (492 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
35c37
< <- (465 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (453 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
39c41
< <- (442 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (463 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
43c45
< <- (471 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 6 palette colours.
---
> <- (467 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 6 palette colours.
47c49
< <- (456 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
---
> <- (451 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
51c53
< <- (464 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (456 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
55c57
< <- (451 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (474 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
59c61
< <- (494 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (478 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
63c65
< <- (464 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
---
> <- (456 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
67c69
< <- (449 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 7 palette colours.
---
> <- (446 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 7 palette colours.
78c80
< <- (7 ms) palette facet "violet" sets 43 roles (tokens/facets/palette/violet.css).
---
> <- (8 ms) palette facet "violet" sets 43 roles (tokens/facets/palette/violet.css).
81c83
< <- (7 ms) shape facet "crisp" sets 6 roles (tokens/facets/shape/crisp.css).
---
> <- (6 ms) shape facet "crisp" sets 6 roles (tokens/facets/shape/crisp.css).
84c86
< <- (8 ms) shape facet "rounded" sets 6 roles (tokens/facets/shape/rounded.css).
---
> <- (6 ms) shape facet "rounded" sets 6 roles (tokens/facets/shape/rounded.css).
104c106
< <- (169 ms) refs/012-stripe-api-reference/facets/slate-indigo.css: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).
---
> <- (150 ms) refs/012-stripe-api-reference/facets/slate-indigo.css: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).
110,114d111
<    tokens/facets/palette/slate-indigo.css differed from this run's palette (a fix made after looking: see the rounds in step 6). It is edited by hand, as AGENTS.md allows for a file followed by farm_sync:
< 
< -> farm_sync {}
< <- (26 ms) Derived files already in sync; drift 0 before, 0 after.
<    {"drift_before":[],"drift_after":[],"regenerated":[]}
117c114
< <- (2 ms) 5 facets on axis shape; rows 1 to 5.
---
> <- (1 ms) 5 facets on axis shape; rows 1 to 5.
125c122
< <- (156 ms) recipe manual: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).
---
> <- (149 ms) recipe manual: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).
130c127
< <- (37 ms) 28 hit(s) for "side navigation contents text links groups"; showing 5 from 0. Best: component SectionNav, holding 100% of the words.
---
> <- (36 ms) 28 hit(s) for "side navigation contents text links groups"; showing 5 from 0. Best: component SectionNav, holding 100% of the words.
134c131
< <- (21 ms) 31 hit(s) for "definition attribute name type description row"; showing 5 from 0. Best: component DefinitionList, holding 50% of the words.
---
> <- (20 ms) 31 hit(s) for "definition attribute name type description row"; showing 5 from 0. Best: component DefinitionList, holding 50% of the words.
138c135
< <- (21 ms) 14 hit(s) for "code block json pane syntax"; showing 5 from 0. Best: component CodePane, holding 60% of the words.
---
> <- (18 ms) 14 hit(s) for "code block json pane syntax"; showing 5 from 0. Best: component CodePane, holding 60% of the words.
142c139
< <- (19 ms) 42 hit(s) for "link button accent label"; showing 5 from 0. Best: component IconButton, holding 75% of the words.
---
> <- (18 ms) 42 hit(s) for "link button accent label"; showing 5 from 0. Best: component IconButton, holding 75% of the words.
160c157
< <- (152 ms) 3 file(s) lint clean.
---
> <- (149 ms) 3 file(s) lint clean.
168c165
< <- (179 ms) 3 file(s) lint clean.
---
> <- (148 ms) 3 file(s) lint clean.
182c179
< <- (146 ms) 3 file(s) lint clean.
---
> <- (151 ms) 3 file(s) lint clean.
189c186
< <- (5779 ms) 2 PNGs of component:SectionNav in 5772 ms: docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png (1280x1231), docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png (390x1250).
---
> <- (6590 ms) 2 PNGs of component:SectionNav in 6582 ms: docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png (1280x1231), docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png (390x1250).
194c191
< <- (4031 ms) 1 PNG of component:SectionNav in 4027 ms: docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png (1280x1110).
---
> <- (3951 ms) 1 PNG of component:SectionNav in 3948 ms: docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png (1280x1110).
199c196
< <- (3950 ms) 1 PNG of component:SectionNav in 3948 ms: docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png (1280x1231).
---
> <- (3980 ms) 1 PNG of component:SectionNav in 3976 ms: docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png (1280x1231).
207c204
< <- (4882 ms) 2 PNGs of component:DefinitionList in 4880 ms: docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png (1280x1369), docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png (390x1411).
---
> <- (4838 ms) 2 PNGs of component:DefinitionList in 4834 ms: docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png (1280x1369), docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png (390x1411).
212c209
< <- (3964 ms) 1 PNG of component:DefinitionList in 3961 ms: docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png (1280x1223).
---
> <- (4403 ms) 1 PNG of component:DefinitionList in 4399 ms: docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png (1280x1223).
217c214
< <- (4252 ms) 1 PNG of component:DefinitionList in 4247 ms: docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png (1280x1369).
---
> <- (4042 ms) 1 PNG of component:DefinitionList in 4040 ms: docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png (1280x1369).
225c222
< <- (5047 ms) 2 PNGs of component:CodePane in 5044 ms: docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png (1280x900), docs/proof/e2e/job3/components/CodePane/manual/shot-390.png (390x900).
---
> <- (4667 ms) 2 PNGs of component:CodePane in 4664 ms: docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png (1280x900), docs/proof/e2e/job3/components/CodePane/manual/shot-390.png (390x900).
230c227
< <- (3946 ms) 1 PNG of component:CodePane in 3943 ms: docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png (1280x900).
---
> <- (3835 ms) 1 PNG of component:CodePane in 3833 ms: docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png (1280x900).
235c232
< <- (3927 ms) 1 PNG of component:CodePane in 3924 ms: docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png (1280x900).
---
> <- (4178 ms) 1 PNG of component:CodePane in 4175 ms: docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png (1280x900).
242,244c239,241
< -> farm_render {"show":"page:reference","recipe":"manual","widths":[1360],"height":2000,"out_dir":"docs/proof/e2e/job3/rebuild/round-3"}
< <- (4430 ms) 1 PNG of page:reference in 4427 ms: docs/proof/e2e/job3/rebuild/round-3/shot-1360.png (1360x2000).
<    changed: docs/proof/e2e/job3/rebuild/round-3/shot-1360.png
---
> -> farm_render {"show":"page:reference","recipe":"manual","widths":[1360],"height":2000,"out_dir":"docs/proof/e2e/job3/rebuild/round-2"}
> <- (4360 ms) 1 PNG of page:reference in 4356 ms: docs/proof/e2e/job3/rebuild/round-2/shot-1360.png (1360x2000).
>    changed: docs/proof/e2e/job3/rebuild/round-2/shot-1360.png
247,249c244,246
< -> farm_render {"show":"page:reference","recipe":"manual","widths":[390],"full_page":true,"out_dir":"docs/proof/e2e/job3/rebuild/round-3"}
< <- (4356 ms) 1 PNG of page:reference in 4353 ms: docs/proof/e2e/job3/rebuild/round-3/shot-390.png (390x5652).
<    changed: docs/proof/e2e/job3/rebuild/round-3/shot-390.png
---
> -> farm_render {"show":"page:reference","recipe":"manual","widths":[390],"full_page":true,"out_dir":"docs/proof/e2e/job3/rebuild/round-2"}
> <- (4663 ms) 1 PNG of page:reference in 4660 ms: docs/proof/e2e/job3/rebuild/round-2/shot-390.png (390x5652).
>    changed: docs/proof/e2e/job3/rebuild/round-2/shot-390.png
252,253c249,250
< -> farm_compare {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png"}
< <- (569 ms) COPY: structure 0.129 (far from 0.6), accent 0, hue gap n/a, surface 0.004.
---
> -> farm_compare {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-2/shot-1360.png"}
> <- (586 ms) COPY: structure 0.129 (far from 0.6), accent 0, hue gap n/a, surface 0.004.
258,260c255,257
< -> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png","out":"refs/012-stripe-api-reference/rebuild-compare-round-3.png"}
< <- (642 ms) refs/012-stripe-api-reference/rebuild-compare-round-3.png: a and b side by side; COPY, structure 0.129 (far from 0.6), accent 0, hue gap n/a, pixel difference 0.021. It shows a reference: it stays on this machine.
<    changed: refs/012-stripe-api-reference/rebuild-compare-round-3.png
---
> -> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-2/shot-1360.png","out":"refs/012-stripe-api-reference/rebuild-compare-round-2.png"}
> <- (626 ms) refs/012-stripe-api-reference/rebuild-compare-round-2.png: a and b side by side; COPY, structure 0.129 (far from 0.6), accent 0, hue gap n/a, pixel difference 0.021. It shows a reference: it stays on this machine.
>    changed: refs/012-stripe-api-reference/rebuild-compare-round-2.png
262,263c259,260
< -> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png","out":"docs/proof/e2e/job3/sheet.png"}
< <- REFUSED (2 ms): The sheet would show a reference (refs/012-stripe-api-reference/) outside its folder.
---
> -> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-2/shot-1360.png","out":"docs/proof/e2e/job3/sheet.png"}
> <- REFUSED (1 ms): The sheet would show a reference (refs/012-stripe-api-reference/) outside its folder.
266,267c263,264
< -> farm_measure_image {"image":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png"}
< <- (1873 ms) shot-1360.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.98, quiet 0.323; 6 palette colours.
---
> -> farm_measure_image {"image":"docs/proof/e2e/job3/rebuild/round-2/shot-1360.png"}
> <- (1795 ms) shot-1360.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.98, quiet 0.323; 6 palette colours.
291,296d287
<      seen on its sheet: After the change the pane ends at y 1455 (the reference's at 1484) and the text column runs to the frame's end.
<      seen on its sheet: On the dashboard with OTHER facets (palette slate-indigo on depth lifted, shape capsule): the cards barely leave the white frame. The palette's --ds-shade was 0.2 alpha and its frame and cards are both white, so a shadow is all that separates them; violet, which lifted was made with, carries 0.55. In its own recipe (flat) the shade is never drawn, which is why round 1 did not show it.
<    Round 3 (2026-11-20T08:24:50.360Z): {"verdict":"COPY","structure":0.129,"edges_sim":0.849,"ink_sim":0.871,"accent":0,"hue_gap":null,"surface":0.004,"pixel_diff":0.021}
<      sheet refs/012-stripe-api-reference/rebuild-compare-round-3.png; our render docs/proof/e2e/job3/rebuild/round-3/shot-1360.png
<      changed for it: Palette slate-indigo: --ds-shade from rgba(26, 44, 68, 0.2) to rgba(26, 44, 68, 0.42), so cards separate on depths that draw shadows. The facet is this run's own and farm_facet_add never overwrites, so the file is edited by the script and farm_sync is called; the same token is brought up to date in kits/manual/tokens.css.
<      changed for it: Nothing on the rebuilt page changed: the recipe's depth is flat and draws no shade.
301c292
< <- (5157 ms) 2 PNGs of page:dashboard in 5152 ms: docs/proof/e2e/job3/dashboard/shot-1280.png (1280x900), docs/proof/e2e/job3/dashboard/shot-390.png (390x900).
---
> <- (5012 ms) 2 PNGs of page:dashboard in 5009 ms: docs/proof/e2e/job3/dashboard/shot-1280.png (1280x900), docs/proof/e2e/job3/dashboard/shot-390.png (390x900).
305c296
< <- (4503 ms) 1 PNG of page:dashboard in 4496 ms: docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png (1280x900).
---
> <- (4464 ms) 1 PNG of page:dashboard in 4451 ms: docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png (1280x900).
309c300
< <- (4531 ms) 1 PNG of page:dashboard in 4526 ms: docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png (1280x900).
---
> <- (4662 ms) 1 PNG of page:dashboard in 4658 ms: docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png (1280x900).
313c304
< <- (4507 ms) 1 PNG of page:dashboard in 4503 ms: docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png (1280x900).
---
> <- (4094 ms) 1 PNG of page:dashboard in 4090 ms: docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png (1280x900).
317c308
< <- (6331 ms) 1 PNG of page:reference in 6326 ms: docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png (1360x2000).
---
> <- (4449 ms) 1 PNG of page:reference in 4446 ms: docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png (1360x2000).
324c315
< <- (3 ms) 5 languages; rows 1 to 5.
---
> <- (2 ms) 5 languages; rows 1 to 5.
327,328d317
<    kits/manual/tokens.css: --ds-shade: rgba(26, 44, 68, 0.2); brought up to the palette's --ds-shade: rgba(26, 44, 68, 0.42); by hand (no tool refreshes a built language).
<    kits/manual/tokens.css against the palette, role for role: all 43 palette roles are in it with the facet's values
332c321
< <- (3 ms) Language manual, recipe manual, in kits/manual.
---
> <- (4 ms) Language manual, recipe manual, in kits/manual.
336c325
< <- (4054 ms) 1 PNG of kits/manual/specimen.html in 4052 ms: docs/proof/e2e/job3/specimen/shot-1280.png (1280x900).
---
> <- (3676 ms) 1 PNG of kits/manual/specimen.html in 3674 ms: docs/proof/e2e/job3/specimen/shot-1280.png (1280x900).
352d340
< - farm_render {show: component:CodePane, recipe: manual, widths: [1280, 390], full_page: true} answers clipped none for both pictures, yet the third example (a 240 px pane) holds a line that scrolls sideways and the picture cuts it at 'guide --job harve'. clipped does not see a box that scrolls on the x axis, so 'none' is not proof that nothing is hidden.
358c346
< <- (20 ms) 16 references, 11025 looks from 21 x 5 x 5 x 7 x 3 facets, 57 components, 5 languages; registry and files agree.
---
> <- (12 ms) 16 references, 11025 looks from 21 x 5 x 5 x 7 x 3 facets, 57 components, 5 languages; registry and files agree.
379,380c367,368
< - docs/proof/e2e/job3/rebuild/round-3/shot-1360.png
< - docs/proof/e2e/job3/rebuild/round-3/shot-390.png
---
> - docs/proof/e2e/job3/rebuild/round-2/shot-1360.png
> - docs/proof/e2e/job3/rebuild/round-2/shot-390.png
382c370
< - refs/012-stripe-api-reference/rebuild-compare-round-3.png
---
> - refs/012-stripe-api-reference/rebuild-compare-round-2.png
```
