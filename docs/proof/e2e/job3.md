# End-to-end run through the MCP server: job 3, a third-party reference image to a full design language (harvest of 012)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T08:23:48.527Z

-> farm_guide {"job":"harvest"}
<- (9 ms) Turn a reference image into a full design language: guides/harvest.md.
   guide steps: 1. **Take it in.** 2. **Measure, do not eyeball.** 3. **Split into facets.** 4. **Add them.** 5. **Components: variant before new.** 6. **Rebuild the reference as a page** 7. **Make it a language.** 8. **Record.**
   this is round 3 of the rebuild. Changed for this round:
   - Palette slate-indigo: --ds-shade from rgba(26, 44, 68, 0.2) to rgba(26, 44, 68, 0.42), so cards separate on depths that draw shadows. The facet is this run's own and farm_facet_add never overwrites, so the file is edited by the script and farm_sync is called; the same token is brought up to date in kits/manual/tokens.css.
   - Nothing on the rebuilt page changed: the recipe's depth is flat and draws no shade.

## 1. Take it in

-> farm_get {"kind":"reference","id":"012-stripe-api-reference"}
<- (5 ms) Reference 012-stripe-api-reference: Stripe API reference: the Charge object.
   Already taken in by another session earlier today (farm_ref_add is not called again). Registry entry: {"id":"012-stripe-api-reference","title":"Stripe API reference: the Charge object","file":"refs/012-stripe-api-reference/reference.png","origin":"https://docs.stripe.com/api/charges/object (Stripe). Public page, shot headless on 2026-11-20; image kept locally (gitignored), not redistributed.","harvested":"2026-11-20","notes_path":"refs/012-stripe-api-reference/notes.md","notes":"# 012 · Stripe API reference: the Char
   Third-party: a public documentation page. Its image stays in refs/012-stripe-api-reference/ (gitignored); so does every picture that shows it.

## 2. Measure, do not eyeball

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png"}
<- (1818 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   whole frame: #ffffff 0.5788, #f3f7fa 0.2131, #d9dde1 0.1005, #f6f9fb 0.0562, #feffff 0.0424, #fffffe 0.0024, #b8aff8 0.0022 | fills: #1874c4 0.0073, #1854a8 0.0046, #ffc484 0.0034
   suggested roles: {"bg-app":"#ffffff","bg-surface":"#ffffff","text-primary":"#182c44","bg-accent":"#1874c4","bg-highlight":"#ffc484"}
   character: {"tone":0.976,"contrast_span":0.097,"accent_share":0.001,"accent_hues":1,"accent_hue":289.9,"quiet":0.299,"accent":[]}
   Read with care: the text is rendered with subpixel smoothing, so the frame's 'fills' and the suggested bg-accent (#1874c4) are colour fringes of dark text, not design colours. The accent covers about 0.1% of the frame and only shows in a crop.

   | what | crop | farm_measure_image, strongest colours | set | role |
   |---|---|---|---|---|

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"306,220,478,1","colors":8}
<- (445 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
   | every rule (row dividers, pane and control edges, the side and top bar edges) | 306,220,478,1 | #d4dee9 1 | fills:  | #d4dee9 (#d4dee9 measured exactly) | --ds-border-default |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"34,808,210,24","colors":8}
<- (465 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | the current page in the side list: fill and label | 34,808,210,24 | #edebff 0.8706, #603afd 0.0361, #c0cdfe 0.0337, #7356fd 0.0256 | fills: #5438fc 0.0589, #5478fc 0.0319, #d49cfc 0.0115 | #edebff and #533afd (#edebff measured exactly; #533afd not in the answer) | --ds-bg-accent-soft, --ds-text-accent |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"1006,20,88,16","colors":8}
<- (442 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | links in the top bar | 1006,20,88,16 | #ffffff 0.6023, #533cfd 0.1179, #b5c4fe 0.093, #8970fd 0.0767 | fills: #5438fc 0.1385, #b060fc 0.0625, #5460fc 0.0625 | #533afd (#533afd not in the answer) | --ds-text-accent, --ds-bg-accent |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"1100,300,150,100","colors":8}
<- (471 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 6 palette colours.
   | code pane, body ground | 1100,300,150,100 | #f4f7fa 0.9723, #7ea977 0.0086, #d9e6db 0.0074, #579243 0.0043 | fills: #207004 0.0059 | #f4f7fa (#f4f7fa measured exactly) | --ds-bg-sunken |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"830,144,300,6","colors":8}
<- (456 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
   | code pane, head ground | 830,144,300,6 | #ecf1f6 1.0033 | fills:  | #ecf1f6 (#ecf1f6 measured exactly) | --ds-bg-hover (and sunken mixed 25% toward the rule colour in CodePane) |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"306,98,210,30","colors":8}
<- (464 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | page title (bold text) | 306,98,210,30 | #ffffff 0.6913, #1a2c44 0.1619, #9babaf 0.087, #1a2c6d 0.0278 | fills: #68c4ff 0.04, #182c84 0.0284, #e0a060 0.0265 | #1a2c44 (#1a2c44 measured exactly) | --ds-text-primary, --ds-ink |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"32,104,80,16","colors":8}
<- (451 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | side list labels (regular text) | 32,104,80,16 | #ffffff 0.7086, #ffe2b6 0.0727, #746782 0.0648, #a1abbe 0.0531 | fills: #6cace8 0.0586, #e4ac88 0.0453, #508cd0 0.025 | #50617a (#50617a not in the answer) | --ds-text-secondary |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"896,198,190,12","colors":8}
<- (494 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | code: a string value | 896,198,190,12 | #f4f7fa 0.6211, #81ab77 0.1154, #e3ece7 0.0763, #bdd3ba 0.075 | fills: #207004 0.0632 | #217005 (#217005 not in the answer) | --ds-text-success |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"922,230,28,12","colors":8}
<- (464 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | code: a number | 922,230,28,12 | #f4f7fa 0.6161, #e4c9bf 0.125, #cd886b 0.122, #c1653d 0.0744 | fills: #c87858 0.2679 | #b13600 (#b13600 not in the answer) | --ds-text-warn |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"955,277,28,12","colors":8}
<- (449 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 7 palette colours.
   | code: null | 955,277,28,12 | #f4f7fa 0.6905, #cdddf3 0.1101, #7eaae5 0.0833, #4986dc 0.0833 | fills: #80a8e4 0.247 | #045ad0 (#045ad0 not in the answer) | --ds-status-new (as text it folds into --ds-text-accent: see deviations) |

   Where the tool's answer was a blend (thin text), the exact value was read per pixel with Pillow, outside the farm's tools:
   ink #1a2c44 (978 px of the title), secondary #50617a, string #217005, number #b13600, null and the small flag link #045ad0.
   Geometry, read per pixel: side 250 px with a 1 px rule; bar 56 px; text column 306 to 784 and code pane 826 to 1304 (478 px each, 42 px apart, 56 px gutters);
   row pitch 85 px for a one-line entry, 22 px text lines, 32 px side-list pitch (28 px nested); corners 4 px (current page), 8 px (search field, code pane), a full pill (fold button); no shadow anywhere.

## 3. Split into facets: reuse or add, axis by axis

-> farm_get {"kind":"facet","id":"palette/violet"}
<- (7 ms) palette facet "violet" sets 43 roles (tokens/facets/palette/violet.css).

-> farm_get {"kind":"facet","id":"shape/crisp"}
<- (7 ms) shape facet "crisp" sets 6 roles (tokens/facets/shape/crisp.css).

-> farm_get {"kind":"facet","id":"shape/rounded"}
<- (8 ms) shape facet "rounded" sets 6 roles (tokens/facets/shape/rounded.css).

-> farm_get {"kind":"facet","id":"type/system"}
<- (6 ms) type facet "system" sets 2 roles (tokens/facets/type/system.css).

-> farm_get {"kind":"facet","id":"depth/flat"}
<- (6 ms) depth facet "flat" sets 20 roles (tokens/facets/depth/flat.css).
   nearest palette held, violet: accent #7466ee, ink #15153b, app #f7f7fb, canvas #e7e7f1, rule #dcdce8
   shape/crisp {"--ds-radius-xs":"2px","--ds-radius-sm":"3px","--ds-radius-md":"4px","--ds-radius-lg":"6px","--ds-radius-xl":"8px","--ds-radius-2xl":"12px"}
   shape/rounded {"--ds-radius-xs":"6px","--ds-radius-sm":"8px","--ds-radius-md":"10px","--ds-radius-lg":"16px","--ds-radius-xl":"24px","--ds-radius-2xl":"32px"}
   type/system {"--ds-font-sans":"ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif","--ds-font-display":"var(--ds-font-sans)"}
   palette: ADD slate-indigo. Measured: paper #ffffff, ink #1a2c44 (hue 214), accent #533afd, soft #edebff, rule #d4dee9, sunken #f4f7fa. Violet is the nearest held and is not it: a lilac-tinted ground, a navy-violet ink and a softer accent (#7466ee); the other light palettes have no indigo.
   depth: REUSE flat. Measured: no shadow in the frame; every edge is the one 1 px rule, which is what flat draws from --ds-border-default.
   shape: ADD steady. Measured: 4 px (current page), 8 px (search field and code pane), pill (fold button). crisp gives controls 4 and panes 6, rounded gives controls 10 and panes 16: neither puts controls and panes on the same 8 px.
   type: REUSE system. The reference's own face is a commercial one, not a Google font, so no web font is added; in this capture the text is drawn in the platform face, which is what system sets. Mono is the base role --ds-font-mono.
   density: REUSE comfortable. Measured: 32 px list pitch, 20 and 16 px row padding, 56 px bar: the 4 px grid at x1.

## 4. Add them, and name the look

-> farm_contrast {"file":"refs/012-stripe-api-reference/facets/slate-indigo.css"}
<- (169 ms) refs/012-stripe-api-reference/facets/slate-indigo.css: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).
   text-primary on bg-app 14.12 (min 4.5, must); text-primary on bg-surface 14.12 (min 4.5, must); text-secondary on bg-app 6.3 (min 4.5, must); text-secondary on bg-surface 6.3 (min 4.5, must); text-inverse on bg-inverse 14.12 (min 4.5, must); text-on-accent on bg-accent 6.19 (min 4.5, must); text-accent on bg-app 6.19 (min 4.5); text-muted on bg-app 4.76 (min 3)

-> farm_list {"kind":"facet","limit":200,"axis":"palette"}
<- (3 ms) 21 facets on axis palette; rows 1 to 21.
   palette/slate-indigo is already in the farm (an earlier run): farm_facet_add never overwrites, so it is skipped.
   tokens/facets/palette/slate-indigo.css differed from this run's palette (a fix made after looking: see the rounds in step 6). It is edited by hand, as AGENTS.md allows for a file followed by farm_sync:

-> farm_sync {}
<- (26 ms) Derived files already in sync; drift 0 before, 0 after.
   {"drift_before":[],"drift_after":[],"regenerated":[]}

-> farm_list {"kind":"facet","limit":200,"axis":"shape"}
<- (2 ms) 5 facets on axis shape; rows 1 to 5.
   shape/steady is already in the farm (an earlier run): skipped.

-> farm_list {"kind":"recipe","limit":200}
<- (2 ms) 21 recipes; rows 1 to 21.
   recipe manual is already in the farm (an earlier run): skipped.

-> farm_contrast {"recipe":"manual"}
<- (156 ms) recipe manual: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).

## 5. Components: variant before new

-> farm_search {"query":"side navigation contents text links groups","kinds":["component"],"limit":5}
<- (37 ms) 28 hit(s) for "side navigation contents text links groups"; showing 5 from 0. Best: component SectionNav, holding 100% of the words.
   SectionNav (1), SideRail (0.5), NavTabs (0.33), DefinitionList (0.5), TextField (0.17)

-> farm_search {"query":"definition attribute name type description row","kinds":["component"],"limit":5}
<- (21 ms) 31 hit(s) for "definition attribute name type description row"; showing 5 from 0. Best: component DefinitionList, holding 50% of the words.
   DefinitionList (0.5), CreateTile (0.33), FeatureCard (0.33), Greeting (0.33), KeyValueList (0.33)

-> farm_search {"query":"code block json pane syntax","kinds":["component"],"limit":5}
<- (21 ms) 14 hit(s) for "code block json pane syntax"; showing 5 from 0. Best: component CodePane, holding 60% of the words.
   CodePane (0.6), Button (0.4), Card (0.2), CardHeader (0.2), CreateTile (0.2)

-> farm_search {"query":"link button accent label","kinds":["component"],"limit":5}
<- (19 ms) 42 hit(s) for "link button accent label"; showing 5 from 0. Best: component IconButton, holding 75% of the words.
   IconButton (0.75), Button (0.5), Badge (0.5), StatusBanner (0.5), AppGrid (0.75)
   The reference's parts, and what the library has for each:
   - top bar: TopBar, as it is.
   - search field: SearchInput, as it is (36 px high, the reference's is 30).
   - bar links and the tools beside the title: Button. Its ghost variant covers the grey tools; the accent links need a VARIANT, link (accent label, no ground). A variant, not a component: same element, same sizes, same icon slots.
   - the small button beside the search field: Button surface, small. The dark-look switch: IconButton.
   - side list of text links in folding groups with one current page: nothing. SideRail is an icon rail, NavTabs needs an icon for each tab and has no groups. NEW: SectionNav.
   - entries (name, type, text, child fields): nothing. KeyValueList is label and value on one line. NEW: DefinitionList, beside KeyValueList.
   - titled code pane with tinted JSON: nothing. NEW: CodePane.
   Button: variant link is in Button.tsx and Button.css. No tool records a new variant of an existing component, so the registry's variant list for Button is unchanged (a finding).

-> farm_list {"kind":"component","limit":200}
<- (2 ms) 57 components; rows 1 to 57.
   SectionNav is already registered (an earlier run): the scaffold call is skipped.
   wrote ui/components/navigation/SectionNav.tsx, ui/components/navigation/SectionNav.css, ui/components/navigation/SectionNav.example.tsx

-> farm_lint {"files":["ui/components/navigation/SectionNav.tsx","ui/components/navigation/SectionNav.css","ui/components/navigation/SectionNav.example.tsx"]}
<- (152 ms) 3 file(s) lint clean.

-> farm_list {"kind":"component","limit":200}
<- (2 ms) 57 components; rows 1 to 57.
   DefinitionList is already registered (an earlier run): the scaffold call is skipped.
   wrote ui/components/widgets/DefinitionList.tsx, ui/components/widgets/DefinitionList.css, ui/components/widgets/DefinitionList.example.tsx

-> farm_lint {"files":["ui/components/widgets/DefinitionList.tsx","ui/components/widgets/DefinitionList.css","ui/components/widgets/DefinitionList.example.tsx"]}
<- (179 ms) 3 file(s) lint clean.

-> farm_list {"kind":"component","limit":200}
<- (2 ms) 57 components; rows 1 to 57.
   CodePane is already registered (an earlier run): the scaffold call is skipped.
   wrote ui/components/widgets/CodePane.tsx, ui/components/widgets/CodePane.css, ui/components/widgets/CodePane.example.tsx

-> farm_lint {"files":["ui/components/widgets/CodePane.tsx","ui/components/widgets/CodePane.css","ui/components/widgets/CodePane.example.tsx"]}
<- (144 ms) 3 file(s) lint clean.

## 6. Rebuild the reference as a page of library components, and compare
   wrote studio/rebuilds/Reference.tsx, studio/rebuilds/Reference.css (the stage shows it as page:reference). Content: the reference page of farm_render; no name, mark or text of the reference's owner.

-> farm_lint {"files":["studio/rebuilds/Reference.tsx","studio/rebuilds/Reference.css","ui/components/primitives/Button.css"]}
<- (146 ms) 3 file(s) lint clean.

$ node node_modules/typescript/bin/tsc --noEmit

exit 0

-> farm_render {"show":"component:SectionNav","recipe":"manual","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/SectionNav/manual"}
<- (5779 ms) 2 PNGs of component:SectionNav in 5772 ms: docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png (1280x1231), docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png (390x1250).
   changed: docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png, docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png
   clipped: ["none","none"]

-> farm_render {"show":"component:SectionNav","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/SectionNav/schematic-night"}
<- (4031 ms) 1 PNG of component:SectionNav in 4027 ms: docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png (1280x1110).
   changed: docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png
   clipped: ["none"]

-> farm_render {"show":"component:SectionNav","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/SectionNav/soft-cobalt"}
<- (3950 ms) 1 PNG of component:SectionNav in 3948 ms: docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png (1280x1231).
   changed: docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png
   clipped: ["none"]

-> farm_component_done {"name":"SectionNav"}
<- (2 ms) SectionNav is not a draft; nothing changed.

-> farm_render {"show":"component:DefinitionList","recipe":"manual","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/DefinitionList/manual"}
<- (4882 ms) 2 PNGs of component:DefinitionList in 4880 ms: docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png (1280x1369), docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png (390x1411).
   changed: docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png, docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png
   clipped: ["none","none"]

-> farm_render {"show":"component:DefinitionList","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/DefinitionList/schematic-night"}
<- (3964 ms) 1 PNG of component:DefinitionList in 3961 ms: docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png (1280x1223).
   changed: docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png
   clipped: ["none"]

-> farm_render {"show":"component:DefinitionList","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/DefinitionList/soft-cobalt"}
<- (4252 ms) 1 PNG of component:DefinitionList in 4247 ms: docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png (1280x1369).
   changed: docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png
   clipped: ["none"]

-> farm_component_done {"name":"DefinitionList"}
<- (2 ms) DefinitionList is not a draft; nothing changed.

-> farm_render {"show":"component:CodePane","recipe":"manual","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/CodePane/manual"}
<- (5047 ms) 2 PNGs of component:CodePane in 5044 ms: docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png (1280x900), docs/proof/e2e/job3/components/CodePane/manual/shot-390.png (390x900).
   changed: docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png, docs/proof/e2e/job3/components/CodePane/manual/shot-390.png
   clipped: ["none","none"]

-> farm_render {"show":"component:CodePane","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/CodePane/schematic-night"}
<- (3946 ms) 1 PNG of component:CodePane in 3943 ms: docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png
   clipped: ["none"]

-> farm_render {"show":"component:CodePane","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/CodePane/soft-cobalt"}
<- (3927 ms) 1 PNG of component:CodePane in 3924 ms: docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png
   clipped: ["none"]

-> farm_component_done {"name":"CodePane"}
<- (2 ms) CodePane is not a draft; nothing changed.

-> farm_render {"show":"page:reference","recipe":"manual","widths":[1360],"height":2000,"out_dir":"docs/proof/e2e/job3/rebuild/round-3"}
<- (4430 ms) 1 PNG of page:reference in 4427 ms: docs/proof/e2e/job3/rebuild/round-3/shot-1360.png (1360x2000).
   changed: docs/proof/e2e/job3/rebuild/round-3/shot-1360.png
   clipped: ["none"]   (the reference is 1360 x 2000: one viewport of the same size)

-> farm_render {"show":"page:reference","recipe":"manual","widths":[390],"full_page":true,"out_dir":"docs/proof/e2e/job3/rebuild/round-3"}
<- (4356 ms) 1 PNG of page:reference in 4353 ms: docs/proof/e2e/job3/rebuild/round-3/shot-390.png (390x5652).
   changed: docs/proof/e2e/job3/rebuild/round-3/shot-390.png
   clipped: ["none"]

-> farm_compare {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png"}
<- (569 ms) COPY: structure 0.129 (far from 0.6), accent 0, hue gap n/a, surface 0.004.
   {"verdict":"COPY","structure":0.129,"edges_sim":0.849,"ink_sim":0.871,"accent":0,"hue_gap":null,"surface":0.004,"pixel_diff":0.021}
   thresholds: {"structure":0.6,"accent":0.12,"hue_gap":30,"surface":0.08}
   reading: structure and palette are both close to a: a copy

-> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png","out":"refs/012-stripe-api-reference/rebuild-compare-round-3.png"}
<- (642 ms) refs/012-stripe-api-reference/rebuild-compare-round-3.png: a and b side by side; COPY, structure 0.129 (far from 0.6), accent 0, hue gap n/a, pixel difference 0.021. It shows a reference: it stays on this machine.
   changed: refs/012-stripe-api-reference/rebuild-compare-round-3.png

-> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png","out":"docs/proof/e2e/job3/sheet.png"}
<- REFUSED (2 ms): The sheet would show a reference (refs/012-stripe-api-reference/) outside its folder.
What to do: References are other people's work and their images are never committed: write the sheet to refs/012-stripe-api-reference/<name>.png.

-> farm_measure_image {"image":"docs/proof/e2e/job3/rebuild/round-3/shot-1360.png"}
<- (1873 ms) shot-1360.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.98, quiet 0.323; 6 palette colours.
   our render, whole frame: #ffffff 0.6052, #f4f7fa 0.233, #d9dee1 0.0775, #fafbfd 0.0572, #feffff 0.0235, #c1b8fe 0.0022 | fills: #ccc4ff 0.0021, #207004 0.001

   Rounds of the rebuild (docs/proof/e2e/job3/rounds.json; a round is one run of this script, the sheet of each stays in the reference's folder):
   Round 1 (2026-11-20T08:19:22.292Z): {"verdict":"COPY","structure":0.182,"edges_sim":0.818,"ink_sim":0.807,"accent":0,"hue_gap":null,"surface":0.005,"pixel_diff":0.021}
     sheet refs/012-stripe-api-reference/rebuild-compare-round-1.png; our render docs/proof/e2e/job3/rebuild/round-1/shot-1360.png
     changed for it: First build of the page, the three components, the palette and the shape.
     seen on its sheet: Looked at with same-scale bands of both pictures (the farm's sheet shows the two at different scales: see Findings).
     seen on its sheet: Side list, bar, title, first rule, row pitch and the code pane's top edge sit within 1 to 2 px of the reference.
     seen on its sheet: The code pane ends at y 1375; the reference's ends at 1484: ours is 107 px (7 lines) short.
     seen on its sheet: The text column ends at y 1916 and leaves the frame's foot empty; the reference's entries run to the frame's end.
     seen on its sheet: At 390 px the contents list starts 32 px in while everything above it starts at 16.
     seen on its sheet: Search field: ours is white with an edge and 36 px high; the reference's is the sunken tone and 30 px (SearchInput as the library has it).
     seen on its sheet: Bar: our version label is the second ink (Button ghost), the reference's is the first ink; our links are 13 px, the reference's 14; the icon registry has no down chevron, so the two menus carry a down arrow.
     seen on its sheet: The three tools beside the title have no hairlines between them; the reference has.
     seen on its sheet: The small button beside the search field has an accent label (Button surface); the reference's label is ink on the sunken tone.
   Round 2 (2026-11-20T08:22:47.514Z): {"verdict":"COPY","structure":0.129,"edges_sim":0.849,"ink_sim":0.871,"accent":0,"hue_gap":null,"surface":0.004,"pixel_diff":0.021}
     sheet refs/012-stripe-api-reference/rebuild-compare-round-2.png; our render docs/proof/e2e/job3/rebuild/round-2/shot-1360.png
     changed for it: Page content: the sample call gains mix, full_page and a third next line, so the pane is 5 lines longer.
     changed for it: Page content: the answer list gains its summary entry, so the text column runs to the frame's end.
     changed for it: Page CSS, narrow layout: the contents list's inset is 8 px, so its group titles start on the page's 16 px edge.
     changed for it: Nothing in a component or a facet changed: the language built in round 1 is still what the library holds.
     seen on its sheet: Left as they are, each for the reason in round 1's list: the search field's height and ground, the bar's label ink and size, the missing hairlines between the tools, the small button's accent label.
     seen on its sheet: Deliberate: links in the text keep a quiet underline, the pane's head is sentence case, and the answer's data entry is shown open to show the nested fields.
     seen on its sheet: After the change the pane ends at y 1455 (the reference's at 1484) and the text column runs to the frame's end.
     seen on its sheet: On the dashboard with OTHER facets (palette slate-indigo on depth lifted, shape capsule): the cards barely leave the white frame. The palette's --ds-shade was 0.2 alpha and its frame and cards are both white, so a shadow is all that separates them; violet, which lifted was made with, carries 0.55. In its own recipe (flat) the shade is never drawn, which is why round 1 did not show it.
   Round 3 (2026-11-20T08:24:50.360Z): {"verdict":"COPY","structure":0.129,"edges_sim":0.849,"ink_sim":0.871,"accent":0,"hue_gap":null,"surface":0.004,"pixel_diff":0.021}
     sheet refs/012-stripe-api-reference/rebuild-compare-round-3.png; our render docs/proof/e2e/job3/rebuild/round-3/shot-1360.png
     changed for it: Palette slate-indigo: --ds-shade from rgba(26, 44, 68, 0.2) to rgba(26, 44, 68, 0.42), so cards separate on depths that draw shadows. The facet is this run's own and farm_facet_add never overwrites, so the file is edited by the script and farm_sync is called; the same token is brought up to date in kits/manual/tokens.css.
     changed for it: Nothing on the rebuilt page changed: the recipe's depth is flat and draws no shade.

   The new facets against other facets (the guide: fix what only works in its own recipe):

-> farm_render {"show":"page:dashboard","recipe":"manual","widths":[1280,390],"out_dir":"docs/proof/e2e/job3/dashboard"}
<- (5157 ms) 2 PNGs of page:dashboard in 5152 ms: docs/proof/e2e/job3/dashboard/shot-1280.png (1280x900), docs/proof/e2e/job3/dashboard/shot-390.png (390x900).
   changed: docs/proof/e2e/job3/dashboard/shot-1280.png, docs/proof/e2e/job3/dashboard/shot-390.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"slate-indigo","depth":"lifted","shape":"capsule","type":"manrope","density":"roomy"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/mix-palette-on-lifted-capsule"}
<- (4503 ms) 1 PNG of page:dashboard in 4496 ms: docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"celadon","depth":"glass-still","shape":"steady","type":"plex","density":"compact"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/mix-shape-on-celadon-glass"}
<- (4531 ms) 1 PNG of page:dashboard in 4526 ms: docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"slate-indigo","depth":"neumorphic","shape":"steady","type":"system","density":"comfortable"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/mix-palette-on-neumorphic"}
<- (4507 ms) 1 PNG of page:dashboard in 4503 ms: docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png

-> farm_render {"show":"page:reference","recipe":"schematic-night","widths":[1360],"height":2000,"out_dir":"docs/proof/e2e/job3/page-in-schematic-night"}
<- (6331 ms) 1 PNG of page:reference in 6326 ms: docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png (1360x2000).
   changed: docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png
   clipped: ["none"]   (the rebuilt page and its three components in a dark look they were not made in)

## 7. Make it a language

-> farm_list {"kind":"language","limit":200}
<- (3 ms) 5 languages; rows 1 to 5.
   language manual is already built (an earlier run): farm_language_build never overwrites, so it is skipped.
   the Rules section of kits/manual/LANGUAGE.md is already written.
   kits/manual/tokens.css: --ds-shade: rgba(26, 44, 68, 0.2); brought up to the palette's --ds-shade: rgba(26, 44, 68, 0.42); by hand (no tool refreshes a built language).
   kits/manual/tokens.css against the palette, role for role: all 43 palette roles are in it with the facet's values
   kits/manual/components.css against the library, rule for rule: SectionNav, DefinitionList, CodePane and Button link are in it as the library has them

-> farm_get {"kind":"language","id":"manual"}
<- (3 ms) Language manual, recipe manual, in kits/manual.
   {"id":"manual","dir":"kits/manual","recipe":"manual","refs":["012-stripe-api-reference"],"note":"Manual: recipe manual, built by farm_language_build.","language_path":"kits/manual/LANGUAGE.md","language":"# Manual\n\nRecipe `manual`. Built by farm_language_build from the farm's tokens and components; `tokens.css`, `components.css` and `specimen.html` sit beside this file and need no build step.\n\

-> farm_render {"target":"kits/manual/specimen.html","widths":[1280],"out_dir":"docs/proof/e2e/job3/specimen"}
<- (4054 ms) 1 PNG of kits/manual/specimen.html in 4052 ms: docs/proof/e2e/job3/specimen/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/specimen/shot-1280.png
   No dark partner: none was designed in this run (not done).

## 8. Record
   wrote refs/012-stripe-api-reference/notes.md (the earlier text is kept and marked as the earlier, partial use)

## Findings: what the farm's tools got wrong or left unclear for an agent (reported, not patched)
- farm_compare_sheet {a: the reference, b: our render, both 1360 x 2000}: the sheet (1087 x 626) shows a whole at about a quarter scale and b cut to its top 900 px at half scale. The two halves are not at the same scale, so positions cannot be compared on it. This run looked at same-scale bands made with Pillow, kept in the reference's folder.
- farm_measure_image on the whole frame suggests bg-accent #1874c4 and fills #ffc484, #ffffc4: these are subpixel fringes of dark text, not colours of the design. The real accent (#533afd, 0.1% of the frame) is absent and character.accent is an empty list. An agent that trusts 'roles' on a text-heavy capture gets a wrong palette.
- farm_measure_image with crop: the summary line and character are the whole frame's, the same for every crop; and one crop returned a share above 1 (#ecf1f6 1.0033).
- farm_measure_image gives thin text as blends (#603afd for #533afd, #746782 for #50617a): exact inks needed a per-pixel read outside the farm. There is no way to ask for the darkest frequent colour of a crop.
- farm_compare on this pair: accent 0 and hue gap n/a, because the reference's accent is too small to count. The palette half of the verdict rests on the surface distance alone (0.005); whether a rebuild with a wrong accent would still read COPY was not tested.
- farm_component_new {name: DefinitionList, variant_of: KeyValueList}: refused with 'shares a word with registered components: TaskList (list)', and the refusal advises 'or with variant_of naming the one it sits beside', which the call already carried. Only force got through.
- No tool records a variant added to an existing component: Button has link in its code and not in the registry's variant list.
- farm_language_build never overwrites and nothing refreshes a kit: a component fixed after the build leaves kits/<id>/components.css behind. Here round 2 changed only the page, so the kit is current; the order (language before the last fix round) was this run's mistake to avoid.
- farm_render {show: component:CodePane, recipe: manual, widths: [1280, 390], full_page: true} answers clipped none for both pictures, yet the third example (a 240 px pane) holds a line that scrolls sideways and the picture cuts it at 'guide --job harve'. clipped does not see a box that scrolls on the x axis, so 'none' is not proof that nothing is hidden.
- farm_lint on studio/rebuilds reports 128 findings in the three existing pages (class names that are not ds- BEM): the form the brief says to copy does not pass the farm's own lint. The new page does.



-> farm_status {}
<- (20 ms) 16 references, 11025 looks from 21 x 5 x 5 x 7 x 3 facets, 57 components, 5 languages; registry and files agree.

## Artifacts
- docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png
- docs/proof/e2e/job3/components/CodePane/manual/shot-390.png
- docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png
- docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png
- docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png
- docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png
- docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png
- docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png
- docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png
- docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png
- docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png
- docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png
- docs/proof/e2e/job3/dashboard/shot-1280.png
- docs/proof/e2e/job3/dashboard/shot-390.png
- docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png
- docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png
- docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png
- docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png
- docs/proof/e2e/job3/rebuild/round-3/shot-1360.png
- docs/proof/e2e/job3/rebuild/round-3/shot-390.png
- docs/proof/e2e/job3/specimen/shot-1280.png
- refs/012-stripe-api-reference/rebuild-compare-round-3.png

RESULT: done
