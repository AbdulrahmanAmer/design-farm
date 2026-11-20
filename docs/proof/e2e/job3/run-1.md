# End-to-end run through the MCP server: job 3, a third-party reference image to a full design language (harvest of 012)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T08:18:19.131Z

-> farm_guide {"job":"harvest"}
<- (9 ms) Turn a reference image into a full design language: guides/harvest.md.
   guide steps: 1. **Take it in.** 2. **Measure, do not eyeball.** 3. **Split into facets.** 4. **Add them.** 5. **Components: variant before new.** 6. **Rebuild the reference as a page** 7. **Make it a language.** 8. **Record.**
   this is round 1 of the rebuild. Changed for this round:
   - First build of the page, the three components, the palette and the shape.

## 1. Take it in

-> farm_get {"kind":"reference","id":"012-stripe-api-reference"}
<- (3 ms) Reference 012-stripe-api-reference: Stripe API reference: the Charge object.
   Already taken in by another session earlier today (farm_ref_add is not called again). Registry entry: {"id":"012-stripe-api-reference","title":"Stripe API reference: the Charge object","file":"refs/012-stripe-api-reference/reference.png","origin":"https://docs.stripe.com/api/charges/object (Stripe). Public page, shot headless on 2026-11-20; image kept locally (gitignored), not redistributed.","harvested":"2026-11-20","notes_path":"refs/012-stripe-api-reference/notes.md","notes":"# 012 · Stripe API reference: the Char
   Third-party: a public documentation page. Its image stays in refs/012-stripe-api-reference/ (gitignored); so does every picture that shows it.

## 2. Measure, do not eyeball

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png"}
<- (1954 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   whole frame: #ffffff 0.5788, #f3f7fa 0.2131, #d9dde1 0.1005, #f6f9fb 0.0562, #feffff 0.0424, #fffffe 0.0024, #b8aff8 0.0022 | fills: #1874c4 0.0073, #1854a8 0.0046, #ffc484 0.0034
   suggested roles: {"bg-app":"#ffffff","bg-surface":"#ffffff","text-primary":"#182c44","bg-accent":"#1874c4","bg-highlight":"#ffc484"}
   character: {"tone":0.976,"contrast_span":0.097,"accent_share":0.001,"accent_hues":1,"accent_hue":289.9,"quiet":0.299,"accent":[]}
   Read with care: the text is rendered with subpixel smoothing, so the frame's 'fills' and the suggested bg-accent (#1874c4) are colour fringes of dark text, not design colours. The accent covers about 0.1% of the frame and only shows in a crop.

   | what | crop | farm_measure_image, strongest colours | set | role |
   |---|---|---|---|---|

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"306,220,478,1","colors":8}
<- (465 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
   | every rule (row dividers, pane and control edges, the side and top bar edges) | 306,220,478,1 | #d4dee9 1 | fills:  | #d4dee9 (#d4dee9 measured exactly) | --ds-border-default |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"34,808,210,24","colors":8}
<- (452 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | the current page in the side list: fill and label | 34,808,210,24 | #edebff 0.8706, #603afd 0.0361, #c0cdfe 0.0337, #7356fd 0.0256 | fills: #5438fc 0.0589, #5478fc 0.0319, #d49cfc 0.0115 | #edebff and #533afd (#edebff measured exactly; #533afd not in the answer) | --ds-bg-accent-soft, --ds-text-accent |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"1006,20,88,16","colors":8}
<- (456 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | links in the top bar | 1006,20,88,16 | #ffffff 0.6023, #533cfd 0.1179, #b5c4fe 0.093, #8970fd 0.0767 | fills: #5438fc 0.1385, #b060fc 0.0625, #5460fc 0.0625 | #533afd (#533afd not in the answer) | --ds-text-accent, --ds-bg-accent |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"1100,300,150,100","colors":8}
<- (457 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 6 palette colours.
   | code pane, body ground | 1100,300,150,100 | #f4f7fa 0.9723, #7ea977 0.0086, #d9e6db 0.0074, #579243 0.0043 | fills: #207004 0.0059 | #f4f7fa (#f4f7fa measured exactly) | --ds-bg-sunken |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"830,144,300,6","colors":8}
<- (452 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 1 palette colours.
   | code pane, head ground | 830,144,300,6 | #ecf1f6 1.0033 | fills:  | #ecf1f6 (#ecf1f6 measured exactly) | --ds-bg-hover (and sunken mixed 25% toward the rule colour in CodePane) |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"306,98,210,30","colors":8}
<- (453 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | page title (bold text) | 306,98,210,30 | #ffffff 0.6913, #1a2c44 0.1619, #9babaf 0.087, #1a2c6d 0.0278 | fills: #68c4ff 0.04, #182c84 0.0284, #e0a060 0.0265 | #1a2c44 (#1a2c44 measured exactly) | --ds-text-primary, --ds-ink |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"32,104,80,16","colors":8}
<- (459 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | side list labels (regular text) | 32,104,80,16 | #ffffff 0.7086, #ffe2b6 0.0727, #746782 0.0648, #a1abbe 0.0531 | fills: #6cace8 0.0586, #e4ac88 0.0453, #508cd0 0.025 | #50617a (#50617a not in the answer) | --ds-text-secondary |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"896,198,190,12","colors":8}
<- (449 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | code: a string value | 896,198,190,12 | #f4f7fa 0.6211, #81ab77 0.1154, #e3ece7 0.0763, #bdd3ba 0.075 | fills: #207004 0.0632 | #217005 (#217005 not in the answer) | --ds-text-success |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"922,230,28,12","colors":8}
<- (446 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 8 palette colours.
   | code: a number | 922,230,28,12 | #f4f7fa 0.6161, #e4c9bf 0.125, #cd886b 0.122, #c1653d 0.0744 | fills: #c87858 0.2679 | #b13600 (#b13600 not in the answer) | --ds-text-warn |

-> farm_measure_image {"image":"refs/012-stripe-api-reference/reference.png","crop":"955,277,28,12","colors":8}
<- (452 ms) reference.png 1360x2000: accent share 0.001, 1 accent hue(s), tone 0.976, quiet 0.299; 7 palette colours.
   | code: null | 955,277,28,12 | #f4f7fa 0.6905, #cdddf3 0.1101, #7eaae5 0.0833, #4986dc 0.0833 | fills: #80a8e4 0.247 | #045ad0 (#045ad0 not in the answer) | --ds-status-new (as text it folds into --ds-text-accent: see deviations) |

   Where the tool's answer was a blend (thin text), the exact value was read per pixel with Pillow, outside the farm's tools:
   ink #1a2c44 (978 px of the title), secondary #50617a, string #217005, number #b13600, null and the small flag link #045ad0.
   Geometry, read per pixel: side 250 px with a 1 px rule; bar 56 px; text column 306 to 784 and code pane 826 to 1304 (478 px each, 42 px apart, 56 px gutters);
   row pitch 85 px for a one-line entry, 22 px text lines, 32 px side-list pitch (28 px nested); corners 4 px (current page), 8 px (search field, code pane), a full pill (fold button); no shadow anywhere.

## 3. Split into facets: reuse or add, axis by axis

-> farm_get {"kind":"facet","id":"palette/violet"}
<- (16 ms) palette facet "violet" sets 43 roles (tokens/facets/palette/violet.css).

-> farm_get {"kind":"facet","id":"shape/crisp"}
<- (5 ms) shape facet "crisp" sets 6 roles (tokens/facets/shape/crisp.css).

-> farm_get {"kind":"facet","id":"shape/rounded"}
<- (5 ms) shape facet "rounded" sets 6 roles (tokens/facets/shape/rounded.css).

-> farm_get {"kind":"facet","id":"type/system"}
<- (5 ms) type facet "system" sets 2 roles (tokens/facets/type/system.css).

-> farm_get {"kind":"facet","id":"depth/flat"}
<- (5 ms) depth facet "flat" sets 20 roles (tokens/facets/depth/flat.css).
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
<- (161 ms) refs/012-stripe-api-reference/facets/slate-indigo.css: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).
   text-primary on bg-app 14.12 (min 4.5, must); text-primary on bg-surface 14.12 (min 4.5, must); text-secondary on bg-app 6.3 (min 4.5, must); text-secondary on bg-surface 6.3 (min 4.5, must); text-inverse on bg-inverse 14.12 (min 4.5, must); text-on-accent on bg-accent 6.19 (min 4.5, must); text-accent on bg-app 6.19 (min 4.5); text-muted on bg-app 4.76 (min 3)

-> farm_list {"kind":"facet","limit":200,"axis":"palette"}
<- (2 ms) 20 facets on axis palette; rows 1 to 20.

-> farm_facet_add {"axis":"palette","id":"slate-indigo","file":"refs/012-stripe-api-reference/facets/slate-indigo.css","ref":"012-stripe-api-reference","note":"White paper, slate ink, one indigo for links and the current page; code tints on the success, warn and accent text roles."}
<- (165 ms) Added palette facet "slate-indigo" (43 roles) and regenerated tokens/index.css.
   changed: tokens/facets/palette/slate-indigo.css, registry.json, tokens/index.css

-> farm_list {"kind":"facet","limit":200,"axis":"shape"}
<- (2 ms) 4 facets on axis shape; rows 1 to 4.

-> farm_facet_add {"axis":"shape","id":"steady","file":"refs/012-stripe-api-reference/facets/steady.css","ref":"012-stripe-api-reference","note":"One 8 px corner for controls and panes, 4 px for small marks."}
<- (14 ms) Added shape facet "steady" (6 roles) and regenerated tokens/index.css.
   changed: tokens/facets/shape/steady.css, registry.json, tokens/index.css

-> farm_list {"kind":"recipe","limit":200}
<- (2 ms) 20 recipes; rows 1 to 20.

-> farm_recipe_add {"name":"manual","palette":"slate-indigo","depth":"flat","shape":"steady","type":"system","density":"comfortable","ref":"012-stripe-api-reference","note":"The look of a reference manual: white paper, one rule colour, indigo links."}
<- (4 ms) Added recipe "manual": slate-indigo · flat · steady · system · comfortable.
   changed: registry.json

-> farm_contrast {"recipe":"manual"}
<- (152 ms) recipe manual: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 6.19:1 (min 4.5).

## 5. Components: variant before new

-> farm_search {"query":"side navigation contents text links groups","kinds":["component"],"limit":5}
<- (69 ms) 25 hit(s) for "side navigation contents text links groups"; showing 5 from 0. Best: component SideRail, holding 50% of the words.
   SideRail (0.5), NavTabs (0.33), TextField (0.17), AppShell (0.33), NotificationItem (0.33)

-> farm_search {"query":"definition attribute name type description row","kinds":["component"],"limit":5}
<- (17 ms) 28 hit(s) for "definition attribute name type description row"; showing 5 from 0. Best: component CreateTile, holding 33% of the words (weak: probably nothing fits).
   CreateTile (0.33), FeatureCard (0.33), Greeting (0.33), KeyValueList (0.33), Readout (0.33)

-> farm_search {"query":"code block json pane syntax","kinds":["component"],"limit":5}
<- (16 ms) 12 hit(s) for "code block json pane syntax"; showing 5 from 0. Best: component Button, holding 40% of the words (weak: probably nothing fits).
   Button (0.4), Card (0.2), CardHeader (0.2), CreateTile (0.2), DottedRule (0.2)

-> farm_search {"query":"link button accent label","kinds":["component"],"limit":5}
<- (17 ms) 40 hit(s) for "link button accent label"; showing 5 from 0. Best: component IconButton, holding 75% of the words.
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
<- (2 ms) 54 components; rows 1 to 54.

-> farm_component_new {"name":"SectionNav","layer":"navigation","purpose":"The contents of a manual down the side: runs of text links in folding groups, one level of pages under a link, and one current page.","ref":"012-stripe-api-reference","from":["012-stripe-api-reference"]}
<- REFUSED (4 ms): SectionNav shares a word with registered components: NavTabs (nav).
What to do: Variant before new: add a variant prop to one of them (farm_component_code shows its source). If SectionNav is truly a different thing, call again with force true, or with variant_of naming the one it sits beside.
   The farm names a near match (farm_component_new was refused: SectionNav shares a word with registered components: NavTabs (nav).
What to do: Variant before new: add a variant prop to one of them (farm_component_code shows its sou). It was read in step 5 and does another job, so the call is repeated with force.

-> farm_component_new {"name":"SectionNav","layer":"navigation","purpose":"The contents of a manual down the side: runs of text links in folding groups, one level of pages under a link, and one current page.","ref":"012-stripe-api-reference","from":["012-stripe-api-reference"],"force":true}
<- (4 ms) Scaffolded SectionNav (navigation) in ui/components/navigation/SectionNav.tsx with its CSS and example; registered as a draft, root class ds-section-nav.
   changed: ui/components/navigation/SectionNav.tsx, ui/components/navigation/SectionNav.css, ui/components/navigation/SectionNav.example.tsx, ui/index.ts, registry.json
   wrote ui/components/navigation/SectionNav.tsx, ui/components/navigation/SectionNav.css, ui/components/navigation/SectionNav.example.tsx

-> farm_lint {"files":["ui/components/navigation/SectionNav.tsx","ui/components/navigation/SectionNav.css","ui/components/navigation/SectionNav.example.tsx"]}
<- (165 ms) 3 file(s) lint clean.

-> farm_list {"kind":"component","limit":200}
<- (2 ms) 55 components; rows 1 to 55.

-> farm_component_new {"name":"DefinitionList","layer":"widget","purpose":"Reference entries for names the code uses: the name in mono with its type beside it, the long text under it, one rule between entries, and an entry's own fields folded behind one button.","ref":"012-stripe-api-reference","from":["012-stripe-api-reference","KeyValueList"],"variant_of":"KeyValueList"}
<- REFUSED (1 ms): DefinitionList shares a word with registered components: TaskList (list).
What to do: Variant before new: add a variant prop to one of them (farm_component_code shows its source). If DefinitionList is truly a different thing, call again with force true, or with variant_of naming the one it sits beside.
   The farm names a near match (farm_component_new was refused: DefinitionList shares a word with registered components: TaskList (list).
What to do: Variant before new: add a variant prop to one of them (farm_component_code shows i). It was read in step 5 and does another job, so the call is repeated with force.

-> farm_component_new {"name":"DefinitionList","layer":"widget","purpose":"Reference entries for names the code uses: the name in mono with its type beside it, the long text under it, one rule between entries, and an entry's own fields folded behind one button.","ref":"012-stripe-api-reference","from":["012-stripe-api-reference","KeyValueList"],"variant_of":"KeyValueList","force":true}
<- (4 ms) Scaffolded DefinitionList (widget) in ui/components/widgets/DefinitionList.tsx with its CSS and example; registered as a draft, root class ds-definition-list.
   changed: ui/components/widgets/DefinitionList.tsx, ui/components/widgets/DefinitionList.css, ui/components/widgets/DefinitionList.example.tsx, ui/index.ts, registry.json
   wrote ui/components/widgets/DefinitionList.tsx, ui/components/widgets/DefinitionList.css, ui/components/widgets/DefinitionList.example.tsx

-> farm_lint {"files":["ui/components/widgets/DefinitionList.tsx","ui/components/widgets/DefinitionList.css","ui/components/widgets/DefinitionList.example.tsx"]}
<- (154 ms) 3 file(s) lint clean.

-> farm_list {"kind":"component","limit":200}
<- (2 ms) 56 components; rows 1 to 56.

-> farm_component_new {"name":"CodePane","layer":"widget","purpose":"Code beside the text it belongs to: a titled pane on the sunken ground, set in mono, with JSON tinted by kind through the text roles.","ref":"012-stripe-api-reference","from":["012-stripe-api-reference"]}
<- (4 ms) Scaffolded CodePane (widget) in ui/components/widgets/CodePane.tsx with its CSS and example; registered as a draft, root class ds-code-pane.
   changed: ui/components/widgets/CodePane.tsx, ui/components/widgets/CodePane.css, ui/components/widgets/CodePane.example.tsx, ui/index.ts, registry.json
   wrote ui/components/widgets/CodePane.tsx, ui/components/widgets/CodePane.css, ui/components/widgets/CodePane.example.tsx

-> farm_lint {"files":["ui/components/widgets/CodePane.tsx","ui/components/widgets/CodePane.css","ui/components/widgets/CodePane.example.tsx"]}
<- (156 ms) 3 file(s) lint clean.

## 6. Rebuild the reference as a page of library components, and compare
   wrote studio/rebuilds/Reference.tsx, studio/rebuilds/Reference.css (the stage shows it as page:reference). Content: the reference page of farm_render; no name, mark or text of the reference's owner.

-> farm_lint {"files":["studio/rebuilds/Reference.tsx","studio/rebuilds/Reference.css","ui/components/primitives/Button.css"]}
<- (161 ms) 3 file(s) lint clean.

$ node node_modules/typescript/bin/tsc --noEmit

exit 0

-> farm_render {"show":"component:SectionNav","recipe":"manual","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/SectionNav/manual"}
<- (6691 ms) 2 PNGs of component:SectionNav in 6681 ms: docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png (1280x1231), docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png (390x1250).
   changed: docs/proof/e2e/job3/components/SectionNav/manual/shot-1280.png, docs/proof/e2e/job3/components/SectionNav/manual/shot-390.png
   clipped: ["none","none"]

-> farm_render {"show":"component:SectionNav","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/SectionNav/schematic-night"}
<- (3921 ms) 1 PNG of component:SectionNav in 3918 ms: docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png (1280x1110).
   changed: docs/proof/e2e/job3/components/SectionNav/schematic-night/shot-1280.png
   clipped: ["none"]

-> farm_render {"show":"component:SectionNav","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/SectionNav/soft-cobalt"}
<- (4008 ms) 1 PNG of component:SectionNav in 4004 ms: docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png (1280x1231).
   changed: docs/proof/e2e/job3/components/SectionNav/soft-cobalt/shot-1280.png
   clipped: ["none"]

-> farm_component_done {"name":"SectionNav"}
<- (159 ms) SectionNav is off draft: its three files exist, the example is its own, and lint is clean.
   changed: registry.json

-> farm_render {"show":"component:DefinitionList","recipe":"manual","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/DefinitionList/manual"}
<- (4821 ms) 2 PNGs of component:DefinitionList in 4818 ms: docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png (1280x1369), docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png (390x1411).
   changed: docs/proof/e2e/job3/components/DefinitionList/manual/shot-1280.png, docs/proof/e2e/job3/components/DefinitionList/manual/shot-390.png
   clipped: ["none","none"]

-> farm_render {"show":"component:DefinitionList","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/DefinitionList/schematic-night"}
<- (4126 ms) 1 PNG of component:DefinitionList in 4124 ms: docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png (1280x1223).
   changed: docs/proof/e2e/job3/components/DefinitionList/schematic-night/shot-1280.png
   clipped: ["none"]

-> farm_render {"show":"component:DefinitionList","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/DefinitionList/soft-cobalt"}
<- (4012 ms) 1 PNG of component:DefinitionList in 4009 ms: docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png (1280x1369).
   changed: docs/proof/e2e/job3/components/DefinitionList/soft-cobalt/shot-1280.png
   clipped: ["none"]

-> farm_component_done {"name":"DefinitionList"}
<- (149 ms) DefinitionList is off draft: its three files exist, the example is its own, and lint is clean.
   changed: registry.json

-> farm_render {"show":"component:CodePane","recipe":"manual","widths":[1280,390],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/CodePane/manual"}
<- (4720 ms) 2 PNGs of component:CodePane in 4716 ms: docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png (1280x900), docs/proof/e2e/job3/components/CodePane/manual/shot-390.png (390x900).
   changed: docs/proof/e2e/job3/components/CodePane/manual/shot-1280.png, docs/proof/e2e/job3/components/CodePane/manual/shot-390.png
   clipped: ["none","none"]

-> farm_render {"show":"component:CodePane","recipe":"schematic-night","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/CodePane/schematic-night"}
<- (3944 ms) 1 PNG of component:CodePane in 3941 ms: docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/components/CodePane/schematic-night/shot-1280.png
   clipped: ["none"]

-> farm_render {"show":"component:CodePane","recipe":"soft-cobalt","widths":[1280],"full_page":true,"out_dir":"docs/proof/e2e/job3/components/CodePane/soft-cobalt"}
<- (3943 ms) 1 PNG of component:CodePane in 3939 ms: docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/components/CodePane/soft-cobalt/shot-1280.png
   clipped: ["none"]

-> farm_component_done {"name":"CodePane"}
<- (153 ms) CodePane is off draft: its three files exist, the example is its own, and lint is clean.
   changed: registry.json

-> farm_render {"show":"page:reference","recipe":"manual","widths":[1360],"height":2000,"out_dir":"docs/proof/e2e/job3/rebuild/round-1"}
<- (4359 ms) 1 PNG of page:reference in 4355 ms: docs/proof/e2e/job3/rebuild/round-1/shot-1360.png (1360x2000).
   changed: docs/proof/e2e/job3/rebuild/round-1/shot-1360.png
   clipped: ["none"]   (the reference is 1360 x 2000: one viewport of the same size)

-> farm_render {"show":"page:reference","recipe":"manual","widths":[390],"full_page":true,"out_dir":"docs/proof/e2e/job3/rebuild/round-1"}
<- (4371 ms) 1 PNG of page:reference in 4368 ms: docs/proof/e2e/job3/rebuild/round-1/shot-390.png (390x5466).
   changed: docs/proof/e2e/job3/rebuild/round-1/shot-390.png
   clipped: ["none"]

-> farm_compare {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-1/shot-1360.png"}
<- (539 ms) COPY: structure 0.182 (far from 0.6), accent 0, hue gap n/a, surface 0.005.
   {"verdict":"COPY","structure":0.182,"edges_sim":0.818,"ink_sim":0.807,"accent":0,"hue_gap":null,"surface":0.005,"pixel_diff":0.021}
   thresholds: {"structure":0.6,"accent":0.12,"hue_gap":30,"surface":0.08}
   reading: structure and palette are both close to a: a copy

-> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-1/shot-1360.png","out":"refs/012-stripe-api-reference/rebuild-compare-round-1.png"}
<- (621 ms) refs/012-stripe-api-reference/rebuild-compare-round-1.png: a and b side by side; COPY, structure 0.182 (far from 0.6), accent 0, hue gap n/a, pixel difference 0.021. It shows a reference: it stays on this machine.
   changed: refs/012-stripe-api-reference/rebuild-compare-round-1.png

-> farm_compare_sheet {"a":"refs/012-stripe-api-reference/reference.png","b":"docs/proof/e2e/job3/rebuild/round-1/shot-1360.png","out":"docs/proof/e2e/job3/sheet.png"}
<- REFUSED (1 ms): The sheet would show a reference (refs/012-stripe-api-reference/) outside its folder.
What to do: References are other people's work and their images are never committed: write the sheet to refs/012-stripe-api-reference/<name>.png.

-> farm_measure_image {"image":"docs/proof/e2e/job3/rebuild/round-1/shot-1360.png"}
<- (1827 ms) shot-1360.png 1360x2000: accent share 0.0009, 1 accent hue(s), tone 0.981, quiet 0.344; 6 palette colours.
   our render, whole frame: #ffffff 0.623, #f4f7fa 0.2205, #d9dee1 0.0742, #fafbfd 0.0541, #feffff 0.0247, #c0b7fe 0.0025 | fills: #ccc4ff 0.0021

   Rounds of the rebuild (docs/proof/e2e/job3/rounds.json; a round is one run of this script, the sheet of each stays in the reference's folder):
   Round 1 (2026-11-20T08:19:22.292Z): {"verdict":"COPY","structure":0.182,"edges_sim":0.818,"ink_sim":0.807,"accent":0,"hue_gap":null,"surface":0.005,"pixel_diff":0.021}
     sheet refs/012-stripe-api-reference/rebuild-compare-round-1.png; our render docs/proof/e2e/job3/rebuild/round-1/shot-1360.png
     changed for it: First build of the page, the three components, the palette and the shape.

   The new facets against other facets (the guide: fix what only works in its own recipe):

-> farm_render {"show":"page:dashboard","recipe":"manual","widths":[1280,390],"out_dir":"docs/proof/e2e/job3/dashboard"}
<- (5124 ms) 2 PNGs of page:dashboard in 5121 ms: docs/proof/e2e/job3/dashboard/shot-1280.png (1280x900), docs/proof/e2e/job3/dashboard/shot-390.png (390x900).
   changed: docs/proof/e2e/job3/dashboard/shot-1280.png, docs/proof/e2e/job3/dashboard/shot-390.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"slate-indigo","depth":"lifted","shape":"capsule","type":"manrope","density":"roomy"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/mix-palette-on-lifted-capsule"}
<- (4477 ms) 1 PNG of page:dashboard in 4473 ms: docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/mix-palette-on-lifted-capsule/shot-1280.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"celadon","depth":"glass-still","shape":"steady","type":"plex","density":"compact"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/mix-shape-on-celadon-glass"}
<- (4570 ms) 1 PNG of page:dashboard in 4566 ms: docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/mix-shape-on-celadon-glass/shot-1280.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"slate-indigo","depth":"neumorphic","shape":"steady","type":"system","density":"comfortable"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/mix-palette-on-neumorphic"}
<- (4347 ms) 1 PNG of page:dashboard in 4343 ms: docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/mix-palette-on-neumorphic/shot-1280.png

-> farm_render {"show":"page:reference","recipe":"schematic-night","widths":[1360],"height":2000,"out_dir":"docs/proof/e2e/job3/page-in-schematic-night"}
<- (4427 ms) 1 PNG of page:reference in 4423 ms: docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png (1360x2000).
   changed: docs/proof/e2e/job3/page-in-schematic-night/shot-1360.png
   clipped: ["none"]   (the rebuilt page and its three components in a dark look they were not made in)

## 7. Make it a language

-> farm_list {"kind":"language","limit":200}
<- (2 ms) 4 languages; rows 1 to 4.

-> farm_language_build {"id":"manual","recipe":"manual","title":"Manual"}
<- (641 ms) Built language manual from recipe manual: 56 components, 56 example files rendered, in kits/manual.
   changed: kits/manual/tokens.css, kits/manual/components.css, kits/manual/specimen.html, kits/manual/LANGUAGE.md, registry.json
   wrote the Rules section of kits/manual/LANGUAGE.md

-> farm_get {"kind":"language","id":"manual"}
<- (3 ms) Language manual, recipe manual, in kits/manual.
   {"id":"manual","dir":"kits/manual","recipe":"manual","refs":["012-stripe-api-reference"],"note":"Manual: recipe manual, built by farm_language_build.","language_path":"kits/manual/LANGUAGE.md","language":"# Manual\n\nRecipe `manual`. Built by farm_language_build from the farm's tokens and components; `tokens.css`, `components.css` and `specimen.html` sit beside this file and need no build step.\n\

-> farm_render {"target":"kits/manual/specimen.html","widths":[1280],"out_dir":"docs/proof/e2e/job3/specimen"}
<- (3591 ms) 1 PNG of kits/manual/specimen.html in 3588 ms: docs/proof/e2e/job3/specimen/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/specimen/shot-1280.png
   No dark partner: none was designed in this run (not done).

## 8. Record
   wrote refs/012-stripe-api-reference/notes.md (the earlier text is kept and marked as the earlier, partial use)

-> farm_status {}
<- (10 ms) 16 references, 11025 looks from 21 x 5 x 5 x 7 x 3 facets, 57 components, 5 languages; registry and files agree.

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
- docs/proof/e2e/job3/rebuild/round-1/shot-1360.png
- docs/proof/e2e/job3/rebuild/round-1/shot-390.png
- docs/proof/e2e/job3/specimen/shot-1280.png
- kits/manual/LANGUAGE.md
- kits/manual/components.css
- kits/manual/specimen.html
- kits/manual/tokens.css
- refs/012-stripe-api-reference/rebuild-compare-round-1.png
- registry.json
- tokens/facets/palette/slate-indigo.css
- tokens/facets/shape/steady.css
- tokens/index.css
- ui/components/navigation/SectionNav.css
- ui/components/navigation/SectionNav.example.tsx
- ui/components/navigation/SectionNav.tsx
- ui/components/widgets/CodePane.css
- ui/components/widgets/CodePane.example.tsx
- ui/components/widgets/CodePane.tsx
- ui/components/widgets/DefinitionList.css
- ui/components/widgets/DefinitionList.example.tsx
- ui/components/widgets/DefinitionList.tsx
- ui/index.ts

RESULT: done
