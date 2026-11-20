# End-to-end run through the MCP server: job 4, a new design language from farmed designs (remix)
Server: node bin/farm.mjs mcp (stdio), client @modelcontextprotocol/client, farm D:\design-farm-wt\farm-v2, 2026-11-20T06:50:50.795Z

-> farm_status {}
<- (36 ms) 15 references, 6120 looks from 17 x 5 x 4 x 6 x 3 facets, 52 components, 2 languages; registry and files agree.

-> farm_guide {"job":"remix"}
<- (2 ms) Produce a new design language from farmed designs: guides/remix.md.
   guide steps: 1. **Start.** 2. **Reader: write `contract.json`.** 3. **Builders: one per seat, in a clean room.** 4. **Render.** 5. **Measure.** 6. **Judge.** 7. **Bank.** 8. **Make it a language.**

## Measure the run again (steps 5 and 6 of the guide)

-> farm_remix_check {"run":"001-farm-home","reference":"refs/001-planify-dashboard/reference.webp"}
<- (1011 ms) Run 001-farm-home: ledger, observatory, marquee measured; 3 of 3 passed (ledger NEW, observatory NEW, marquee NEW).
   changed: remix/001-farm-home/proof/numbers.json, remix/001-farm-home/proof/report.md, remix/001-farm-home/proof/sheet.png, remix/001-farm-home/proof/compare.local.png
   [{"id":"ledger","status":"PASS","verdict":"NEW","structure":0.694,"accent":0.294,"hue_gap":113.3,"surface":0.067,"keep":[{"id":"one-hue","kind":"measured","ok":true},{"id":"scarce-colour","kind":"measured","ok":true},{"id":"depth-is-now","kind":"eye","ok":true},{"id":"steep-scale","kind":"eye","ok":true},{"id":"one-irregular","kind":"eye","ok":true},{"id":"air","kind":"measured","ok":true}],"contrast_failed":[],"lint_findings":0},{"id":"observatory","status":"PASS","verdict":"NEW","structure":0.768,"accent":0.309,"hue_gap":120.7,"surface":0.762,"keep":[{"id":"one-hue","kind":"measured","ok":true},{"id":"scarce-colour","kind":"measured","ok":true},{"id":"depth-is-now","kind":"eye","ok":true},{"id":"steep-scale","kind":"eye","ok":true},{"id":"one-irregular","kind":"eye","ok":true},{"id":"air","kind":"measured","ok":true}],"contrast_failed":[],"lint_findings":0},{"id":"marquee","status":"PA

## Bank the judge's pick as a candidate (the owner has not picked yet)

-> farm_remix_bank {"run":"001-farm-home","direction":"ledger"}
<- REFUSED (18 ms): The direction sets 5 role(s) that no other facet or tokens/base.css sets: --ds-shadow-now, --ds-rule-strong, --ds-text-hero, --ds-leading-hero, --ds-tracking-hero.
What to do: Every other look needs a value for them. Call again with role_defaults, e.g. {"--ds-shadow-now": "var(--ds-shadow-2)"}: a value that reads like the farm's own (a var() of an existing role, or a plain length).

-> farm_remix_bank {"run":"001-farm-home","direction":"ledger","status":"candidate","role_defaults":{"--ds-shadow-now":"var(--ds-shadow-2)","--ds-rule-strong":"var(--ds-text-primary)","--ds-text-hero":"var(--ds-text-display)","--ds-leading-hero":"var(--ds-leading-tight)","--ds-tracking-hero":"normal"}}
<- (36 ms) Banked ledger of 001-farm-home as candidate: 2 new facet(s) (palette/ledger-paper, type/ledger-serif), recipe ledger, 5 new role(s) in tokens/base.css.
   changed: tokens/facets/palette/ledger-paper.css, tokens/facets/type/ledger-serif.css, tokens/base.css, registry.json, tokens/index.css

-> farm_contrast {"recipe":"ledger"}
<- (179 ms) recipe ledger: every must pair passes; worst --ds-text-muted on --ds-bg-app 3.33:1 (min 3).

## Design the dark partner (the run's result named it as not done), then add it

-> farm_contrast {"file":"remix/001-farm-home/directions/ledger/night.css"}
<- (165 ms) remix/001-farm-home/directions/ledger/night.css: every must pair passes; worst --ds-text-on-accent on --ds-bg-accent 5:1 (min 4.5).

-> farm_facet_add {"axis":"palette","id":"ledger-night","file":"remix/001-farm-home/directions/ledger/night.css","remix":"001-farm-home","status":"candidate","derived":true,"note":"Dark partner of ledger-paper, designed after the run."}
<- (191 ms) Added palette facet "ledger-night" (45 roles) and regenerated tokens/index.css.
   changed: tokens/facets/palette/ledger-night.css, registry.json, tokens/index.css

-> farm_recipe_add {"name":"ledger-night","palette":"ledger-night","depth":"flat","shape":"crisp","type":"ledger-serif","density":"comfortable","remix":"001-farm-home","status":"candidate"}
<- (4 ms) Added recipe "ledger-night": ledger-night · flat · crisp · ledger-serif · comfortable.
   changed: registry.json

## See both on a page built from the library, then build the language

-> farm_render {"show":"page:dashboard","recipe":"ledger","widths":[1280,390]}
<- (5877 ms) 2 PNGs of page:dashboard in 5871 ms: shots/page-dashboard-ledger/page-dashboard-ledger-1280.png (1280x900), shots/page-dashboard-ledger/page-dashboard-ledger-390.png (390x900).
   changed: shots/page-dashboard-ledger/page-dashboard-ledger-1280.png, shots/page-dashboard-ledger/page-dashboard-ledger-390.png

-> farm_render {"show":"page:dashboard","recipe":"ledger-night","widths":[1280]}
<- (4103 ms) 1 PNG of page:dashboard in 4099 ms: shots/page-dashboard-ledger-night/page-dashboard-ledger-night-1280.png (1280x900).
   changed: shots/page-dashboard-ledger-night/page-dashboard-ledger-night-1280.png

-> farm_language_build {"id":"ledger","recipe":"ledger","dark":"ledger-night","title":"Ledger"}
<- (244 ms) Built language ledger from recipe ledger and dark ledger-night: 51 components, 6 example files rendered, in kits/ledger.
   changed: kits/ledger/tokens.css, kits/ledger/components.css, kits/ledger/specimen.html, kits/ledger/LANGUAGE.md, registry.json

-> farm_render {"target":"kits/ledger/specimen.html","widths":[1280],"full_page":true}
<- (3605 ms) 1 PNG of kits/ledger/specimen.html in 3604 ms: shots/ledger-specimen/ledger-specimen-1280.png (1280x3612).
   changed: shots/ledger-specimen/ledger-specimen-1280.png

-> farm_status {}
<- (19 ms) 15 references, 7980 looks from 19 x 5 x 4 x 7 x 3 facets, 52 components, 3 languages; registry and files agree.

## Artifacts
- kits/ledger/LANGUAGE.md
- kits/ledger/components.css
- kits/ledger/specimen.html
- kits/ledger/tokens.css
- registry.json
- remix/001-farm-home/proof/compare.local.png
- remix/001-farm-home/proof/numbers.json
- remix/001-farm-home/proof/report.md
- remix/001-farm-home/proof/sheet.png
- shots/ledger-specimen/ledger-specimen-1280.png
- shots/page-dashboard-ledger-night/page-dashboard-ledger-night-1280.png
- shots/page-dashboard-ledger/page-dashboard-ledger-1280.png
- shots/page-dashboard-ledger/page-dashboard-ledger-390.png
- tokens/base.css
- tokens/facets/palette/ledger-night.css
- tokens/facets/palette/ledger-paper.css
- tokens/facets/type/ledger-serif.css
- tokens/index.css

RESULT: done
