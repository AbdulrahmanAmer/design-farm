> Own-work run, kept as an extra: the reference here is the farm's own screen from job 1, so it shows the path
> but not a harvest of someone else's design. The run on a third-party reference is job3.md. Paths below say
> docs/proof/e2e/job3/; the folder is now docs/proof/e2e/job3-own-work/.

# End-to-end run through the MCP server: job 3, a reference image to a full design language (harvest)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T07:52:02.784Z

-> farm_guide {"job":"harvest"}
<- (8 ms) Turn a reference image into a full design language: guides/harvest.md.
   guide steps: 1. **Take it in.** 2. **Measure, do not eyeball.** 3. **Split into facets.** 4. **Add them.** 5. **Components: variant before new.** 6. **Rebuild the reference as a page** 7. **Make it a language.** 8. **Record.**

## 1. Take it in

-> farm_list {"kind":"reference","limit":200}
<- (3 ms) 15 references; rows 1 to 15.

-> farm_ref_add {"image":"docs/proof/e2e/job1/after/shot-1280.png","slug":"flowly-dispatch","title":"Flowly dispatch dashboard (own work: the screen job 1 fixed)","origin":"Own work: docs/proof/e2e/job1/after.html, rendered by farm_render at 1280 px"}
<- (8 ms) Added reference 017-flowly-dispatch. The image stays on this machine (gitignored, other people's work); notes.md is committed.
   changed: refs/017-flowly-dispatch/reference.png, refs/017-flowly-dispatch/notes.md, registry.json
   {"id":"017-flowly-dispatch","file":"refs/017-flowly-dispatch/reference.png","notes":"refs/017-flowly-dispatch/notes.md"}

## 2. Measure, do not eyeball

-> farm_measure_image {"image":"refs/017-flowly-dispatch/reference.png"}
<- (1011 ms) reference.png 1280x900: accent share 0.0115, 1 accent hue(s), tone 0.947, quiet 0.664; 8 palette colours.
   {"image":"refs/017-flowly-dispatch/reference.png","size":[1280,900],"palette":{"colors":[{"hex":"#f3f4f1","share":0.8598,"hue":80,"sat":0.12,"lum":0.901},{"hex":"#f3f4f0","share":0.0448,"hue":75,"sat":0.15,"lum":0.9},{"hex":"#c2c6c4","share":0.044,"hue":150,"sat":0.03,"lum":0.558},{"hex":"#f7f7f4","share":0.0263,"hue":60,"sat":0.16,"lum":0.928},{"hex":"#f4f4f2","share":0.0153,"hue":60,"sat":0.08,"lum":0.903},{"hex":"#025562","share":0.0032,"hue":188,"sat":0.96,"lum":0.074},{"hex":"#1b6771","share":0.0024,"hue":187,"sat":0.61,"lum":0.111},{"hex":"#075a66","share":0.0024,"hue":188,"sat":0.87,"lum":0.083}],"fills":[{"hex":"#0c5c68","share":0.0134,"hue":188,"sat":0.79,"lum":0.087},{"hex":"#f4c08c","share":0.0017,"hue":30,"sat":0.83,"lum":0.588}],"roles":{"bg-app":"#f3f4f1","bg-surface":"#f7f7f4","text-primary":"#18181c","bg-accent":"#0c5c68","bg-highlight":"#f4c08c"}},"character":{"tone":0.947,"contrast_span":0.097,"accent_share":0.0115,"accent_hues":1,"accent_hue":208.4,"quiet":0.664,"hue_families":[{"share":0.996,"hue":208.4}],"surface":[{"w":0.923,"hex":"#f3f4f1","lab":[0.9658,-0.0021

-> farm_measure_image {"image":"refs/017-flowly-dispatch/reference.png","crop":"272,280,180,80"}
<- (444 ms) reference.png 1280x900: accent share 0.0115, 1 accent hue(s), tone 0.947, quiet 0.664; 8 palette colours.
   lead figure crop: {"colors":[{"hex":"#f3f4f1","share":0.7748,"hue":80,"sat":0.12,"lum":0.901},{"hex":"#0b5c68","share":0.1568,"hue":188,"sat":0.81,"lum":0.087},{"hex":"#87aaad","share":0.0184,"hue":185,"sat":0.19,"lum":0.369},{"hex":"#3e7e88","share":0.0143,"hue":188,"sat":0.37,"lum":0.177},{"hex":"#d2dedd","share":0.0134,"hue":175,"sat":0.15,"lum":0.712},{"hex":"#196571","share":0.0113,"hue":188,"sat":0.64,"lum":0.107},{"hex":"#ecefed","share":0.0099,"hue":140,"sat":0.09,"lum":0.857},{"hex":"#87b2b0","share":0.0
   the screen's own stylesheet against the measure: paper #f3f4f1 measured exactly; ink #161a1d NOT in the measure; accent #0b5c68 measured exactly; sunken #e8eae5 NOT in the measure

## 3. Split into facets: reuse or add, axis by axis

-> farm_list {"kind":"facet","axis":"palette","limit":200}
<- (2 ms) 19 facets on axis palette; rows 1 to 19.
   palettes held: violet, violet-night, cobalt-signal, nocturne, daybreak, tide, ember, ink, porcelain, ember-quiet, celadon, schematic, schematic-night, map-lens, map-lens-night, map-still, map-still-night, ledger-paper, ledger-night

-> farm_get {"kind":"facet","id":"shape/crisp"}
<- (7 ms) shape facet "crisp" sets 6 roles (tokens/facets/shape/crisp.css).

-> farm_get {"kind":"facet","id":"type/system"}
<- (5 ms) type facet "system" sets 2 roles (tokens/facets/type/system.css).
   shape/crisp {"--ds-radius-xs":"2px","--ds-radius-sm":"3px","--ds-radius-md":"4px","--ds-radius-lg":"6px","--ds-radius-xl":"8px","--ds-radius-2xl":"12px"}
   type/system {"--ds-font-sans":"ui-sans-serif, system-ui, -apple-system, \"Segoe UI\", Roboto, sans-serif","--ds-font-display":"var(--ds-font-sans)"}
   palette: ADD dispatch. No palette the farm holds is a light ground with a petrol accent (tide is dark; celadon is green with ochre).
   depth: REUSE flat. The reference has no shadow at all; rules do the separating.
   shape: REUSE crisp (2, 3, 4 px). The reference uses 2 and 4.
   type: REUSE system. The reference is set in the system face (Segoe UI here), weights 400 and 600.
   density: REUSE comfortable. The 4 px grid at x1.

## 4. Add them, and name the look

-> farm_contrast {"file":"refs/017-flowly-dispatch/facets/dispatch.css"}
<- (160 ms) refs/017-flowly-dispatch/facets/dispatch.css: every must pair passes; worst --ds-text-accent on --ds-bg-app 6.93:1 (min 4.5).

-> farm_facet_add {"axis":"palette","id":"dispatch","file":"refs/017-flowly-dispatch/facets/dispatch.css","ref":"017-flowly-dispatch"}
<- (165 ms) Added palette facet "dispatch" (43 roles) and regenerated tokens/index.css.
   changed: tokens/facets/palette/dispatch.css, registry.json, tokens/index.css

-> farm_recipe_add {"name":"dispatch","palette":"dispatch","depth":"flat","shape":"crisp","type":"system","density":"comfortable","ref":"017-flowly-dispatch"}
<- (4 ms) Added recipe "dispatch": dispatch · flat · crisp · system · comfortable.
   changed: registry.json

-> farm_contrast {"recipe":"dispatch"}
<- (148 ms) recipe dispatch: every must pair passes; worst --ds-text-accent on --ds-bg-app 6.93:1 (min 4.5).

## 5. Components: variant before new

-> farm_search {"query":"figure stat number progress bar side rail","kinds":["component"],"limit":8}
<- (30 ms) 45 hit(s) for "figure stat number progress bar side rail"; showing 8 from 0.
   the reference's parts and what the farm already has: ProgressBar, SideRail, StatusBanner, ProgressRing, TopBar, KeyValueList, Readout, ReadoutGroup. Nothing new is needed: the lead figure is a StatCard, the bars are ProgressBar, the rail is SideRail, the action is Button.

## 6. See the look on a page built from the library, and against other facets

-> farm_render {"show":"page:dashboard","recipe":"dispatch","widths":[1280,390],"out_dir":"docs/proof/e2e/job3/dashboard"}
<- (6643 ms) 2 PNGs of page:dashboard in 6636 ms: docs/proof/e2e/job3/dashboard/shot-1280.png (1280x900), docs/proof/e2e/job3/dashboard/shot-390.png (390x900).
   changed: docs/proof/e2e/job3/dashboard/shot-1280.png, docs/proof/e2e/job3/dashboard/shot-390.png

-> farm_render {"show":"page:dashboard","mix":{"palette":"dispatch","depth":"glass","shape":"capsule","type":"manrope","density":"roomy"},"widths":[1280],"out_dir":"docs/proof/e2e/job3/other-facets"}
<- (4362 ms) 1 PNG of page:dashboard in 4357 ms: docs/proof/e2e/job3/other-facets/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/other-facets/shot-1280.png

-> farm_render {"show":"sheet:primitives","recipe":"dispatch","widths":[1280],"out_dir":"docs/proof/e2e/job3/primitives"}
<- (4110 ms) 1 PNG of sheet:primitives in 4107 ms: docs/proof/e2e/job3/primitives/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/primitives/shot-1280.png
   NOT DONE in this run: the guide's rebuild of the reference itself as a page of library components (studio/rebuilds), and its compare against the reference. The look is checked on the library's dashboard page instead.

## 7. Make it a language

-> farm_language_build {"id":"dispatch","recipe":"dispatch","title":"Dispatch"}
<- (612 ms) Built language dispatch from recipe dispatch: 53 components, 53 example files rendered, in kits/dispatch.
   changed: kits/dispatch/tokens.css, kits/dispatch/components.css, kits/dispatch/specimen.html, kits/dispatch/LANGUAGE.md, registry.json

-> farm_render {"target":"kits/dispatch/specimen.html","widths":[1280],"out_dir":"docs/proof/e2e/job3/specimen"}
<- (3519 ms) 1 PNG of kits/dispatch/specimen.html in 3517 ms: docs/proof/e2e/job3/specimen/shot-1280.png (1280x900).
   changed: docs/proof/e2e/job3/specimen/shot-1280.png

## 8. Record
   the notes as farm_ref_add wrote them:
   | # 017 · Flowly dispatch dashboard (own work: the screen job 1 fixed)
   | 
   | Harvested 2026-11-20. Origin: Own work: docs/proof/e2e/job1/after.html, rendered by farm_render at 1280 px
   | 
   | ## Measured
   | 
   | 
   | ## Reused
   | 
   | 
   | ## Added
   | 
   | 
   | ## Deviations
   | 

-> farm_status {}
<- (9 ms) 16 references, 8400 looks from 20 x 5 x 4 x 7 x 3 facets, 54 components, 4 languages; registry and files agree.

## Artifacts
- docs/proof/e2e/job3/dashboard/shot-1280.png
- docs/proof/e2e/job3/dashboard/shot-390.png
- docs/proof/e2e/job3/other-facets/shot-1280.png
- docs/proof/e2e/job3/primitives/shot-1280.png
- docs/proof/e2e/job3/specimen/shot-1280.png
- kits/dispatch/LANGUAGE.md
- kits/dispatch/components.css
- kits/dispatch/specimen.html
- kits/dispatch/tokens.css
- refs/017-flowly-dispatch/notes.md
- refs/017-flowly-dispatch/reference.png
- registry.json
- tokens/facets/palette/dispatch.css
- tokens/index.css

RESULT: done
