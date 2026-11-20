/**
 * Job 3: turn a reference image into a full design language. The reference is own work, so nothing of a third
 * party is touched: the render of the screen job 1 fixed (docs/proof/e2e/job1/after/shot-1280.png). The run
 * follows guides/harvest.md: take it in, measure, split into facets, add them, name the look, check it against
 * other facets, build the language, record. Runs once: the facet and the language are never overwritten, so a
 * second run stops at farm_facet_add. The notes it wrote were then corrected by hand against the measure
 * (refs/017-flowly-dispatch/notes.md).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

const DIR = "docs/proof/e2e/job3";
const IMAGE = "docs/proof/e2e/job1/after/shot-1280.png";

// Design work between the tools: the palette, written from the measured fills and the screen's own stylesheet.
// Every role palette/violet sets, so the facet works with every depth, shape, type and density.
const PALETTE = `/* Palette · dispatch: cool paper, ink and one petrol accent (hue 187), from reference flowly-dispatch.
   A dispatch office: the accent is a stamp, used on the one figure and the one action that matter. */
[data-palette="dispatch"] {
  color-scheme: light;

  --ds-bg-canvas: #f3f4f1;
  --ds-bg-app: #f3f4f1;
  --ds-bg-surface: #fbfcfa;
  --ds-bg-sunken: #e8eae5;
  --ds-bg-hover: #e1e4de;
  --ds-bg-inverse: #161a1d;
  --ds-bg-accent: #0b5c68;
  --ds-bg-accent-hover: #094e58;
  --ds-bg-accent-soft: #d5e6e6;
  --ds-bg-accent-subtle: #e6efee;
  --ds-bg-success: #1d6b45;
  --ds-bg-success-soft: #dcebe1;
  --ds-bg-danger: #a3323a;
  --ds-bg-danger-soft: #f3dedd;
  --ds-bg-warn-soft: #f1e6c8;

  --ds-text-primary: #161a1d;
  --ds-text-secondary: #4a5257;
  --ds-text-muted: #646d73;
  --ds-text-inverse: #f3f4f1;
  --ds-text-on-accent: #ffffff;
  --ds-text-accent: #0b5c68;
  --ds-text-success: #1d6b45;
  --ds-text-danger: #a3323a;
  --ds-text-on-danger: #ffffff;
  --ds-text-warn: #7a5a0a;

  --ds-border-subtle: #e3e6e0;
  --ds-border-default: #d0d4cd;
  --ds-border-dashed: #8fb3b6;
  --ds-border-focus: #0b5c68;

  --ds-status-online: #1d6b45;
  --ds-status-new: #0b5c68;
  --ds-status-attention: #b7791f;
  --ds-chart-track: #e8eae5;

  --ds-bg-selected: var(--ds-bg-accent);
  --ds-text-on-selected: var(--ds-text-on-accent);
  --ds-bg-highlight: #d5e6e6;
  --ds-text-on-highlight: #161a1d;
  --ds-ink: #161a1d;
  --ds-promo-cta-bg: #161a1d;
  --ds-promo-cta-fg: #f3f4f1;

  --ds-light: rgba(255, 255, 255, 0.9);
  --ds-shade: rgba(22, 26, 29, 0.16);
  --ds-glass: #fbfcfa;
}
`;

await run("job 3, a reference image to a full design language (harvest)", async (tool, note) => {
  const guide = await tool("farm_guide", { job: "harvest" });
  console.log("   guide steps: " + (guide.data.guide.match(/^\d+\. \*\*[^*]+\*\*/gm) ?? []).join(" "));

  note("1. Take it in");
  const refs = await tool("farm_list", { kind: "reference", limit: 200 });
  let ref = (refs.data.items as { id: string }[]).find((r) => r.id.endsWith("-flowly-dispatch"))?.id;
  if (!ref) {
    const added = await tool("farm_ref_add", { image: IMAGE, slug: "flowly-dispatch", title: "Flowly dispatch dashboard (own work: the screen job 1 fixed)", origin: "Own work: docs/proof/e2e/job1/after.html, rendered by farm_render at 1280 px" });
    ref = added.data.id as string;
    console.log("   " + JSON.stringify(added.data).slice(0, 300));
  } else console.log("   already in the farm as " + ref);
  const image = `refs/${ref}/reference.png`;

  note("2. Measure, do not eyeball");
  const whole = await tool("farm_measure_image", { image });
  console.log("   " + JSON.stringify(whole.data).slice(0, 1100));
  const lead = await tool("farm_measure_image", { image, crop: "272,280,180,80" });
  console.log("   lead figure crop: " + JSON.stringify(lead.data.palette ?? lead.data).slice(0, 500));
  const known = { paper: "#f3f4f1", ink: "#161a1d", accent: "#0b5c68", sunken: "#e8eae5" };
  const seen = JSON.stringify([whole.data, lead.data]).toLowerCase();
  console.log("   the screen's own stylesheet against the measure: " + Object.entries(known).map(([k, v]) => `${k} ${v} ${seen.includes(v) ? "measured exactly" : "NOT in the measure"}`).join("; "));

  note("3. Split into facets: reuse or add, axis by axis");
  const palettes = await tool("farm_list", { kind: "facet", axis: "palette", limit: 200 });
  console.log("   palettes held: " + (palettes.data.items as { title: string }[]).map((p) => p.title).join(", "));
  const crisp = await tool("farm_get", { kind: "facet", id: "shape/crisp" });
  const system = await tool("farm_get", { kind: "facet", id: "type/system" });
  console.log("   shape/crisp " + JSON.stringify(crisp.data.roles) + "\n   type/system " + JSON.stringify(system.data.roles));
  console.log([
    "palette: ADD dispatch. No palette the farm holds is a light ground with a petrol accent (tide is dark; celadon is green with ochre).",
    "depth: REUSE flat. The reference has no shadow at all; rules do the separating.",
    "shape: REUSE crisp (2, 3, 4 px). The reference uses 2 and 4.",
    "type: REUSE system. The reference is set in the system face (Segoe UI here), weights 400 and 600.",
    "density: REUSE comfortable. The 4 px grid at x1.",
  ].map((l) => "   " + l).join("\n"));

  note("4. Add them, and name the look");
  mkdirSync(join(repo, "refs", ref, "facets"), { recursive: true });
  const draft = `refs/${ref}/facets/dispatch.css`;
  writeFileSync(join(repo, draft), PALETTE);
  await tool("farm_contrast", { file: draft });
  await tool("farm_facet_add", { axis: "palette", id: "dispatch", file: draft, ref });
  await tool("farm_recipe_add", { name: "dispatch", palette: "dispatch", depth: "flat", shape: "crisp", type: "system", density: "comfortable", ref });
  await tool("farm_contrast", { recipe: "dispatch" });

  note("5. Components: variant before new");
  const near = await tool("farm_search", { query: "figure stat number progress bar side rail", kinds: ["component"], limit: 8 });
  console.log("   the reference's parts and what the farm already has: " + (near.data.hits as { id: string }[]).map((h) => h.id).join(", ") + ". Nothing new is needed: the lead figure is a StatCard, the bars are ProgressBar, the rail is SideRail, the action is Button.");

  note("6. See the look on a page built from the library, and against other facets");
  await tool("farm_render", { show: "page:dashboard", recipe: "dispatch", widths: [1280, 390], out_dir: DIR + "/dashboard" });
  await tool("farm_render", { show: "page:dashboard", mix: { palette: "dispatch", depth: "glass", shape: "capsule", type: "manrope", density: "roomy" }, widths: [1280], out_dir: DIR + "/other-facets" });
  await tool("farm_render", { show: "sheet:primitives", recipe: "dispatch", widths: [1280], out_dir: DIR + "/primitives" });
  console.log("   NOT DONE in this run: the guide's rebuild of the reference itself as a page of library components (studio/rebuilds), and its compare against the reference. The look is checked on the library's dashboard page instead.");

  note("7. Make it a language");
  await tool("farm_language_build", { id: "dispatch", recipe: "dispatch", title: "Dispatch" });
  await tool("farm_render", { target: "kits/dispatch/specimen.html", widths: [1280], out_dir: DIR + "/specimen" });

  note("8. Record");
  const notes = `refs/${ref}/notes.md`;
  const text = readFileSync(join(repo, notes), "utf8");
  if (!text.includes("palette/dispatch")) {
    if (!existsSync(join(repo, DIR))) mkdirSync(join(repo, DIR), { recursive: true });
    console.log("   the notes as farm_ref_add wrote them:\n" + text.split("\n").map((l) => "   | " + l).join("\n"));
    writeFileSync(join(repo, notes), text.trimEnd() + `

## Harvest of 2026-11-20 (job 3, through the MCP; record in docs/proof/e2e/job3.md)

Own work: the image is the farm's render of docs/proof/e2e/job1/after.html, the screen job 1 fixed.

### Measured (farm_measure_image on the whole frame and on the lead figure)

| role | value | where |
|---|---|---|
| ground | \`#f3f4f1\` | the largest share of the frame |
| ink | \`#161a1d\` | headline, figures, two of the three bars |
| accent | \`#0b5c68\` | the lead figure, the first bar, the primary action |
| sunken | \`#e8eae5\` | the bar tracks |

### Reused

depth \`flat\`, shape \`crisp\`, type \`system\`, density \`comfortable\`. Components: nothing new (StatCard, ProgressBar,
SideRail, Button cover the reference).

### Added

palette/dispatch (43 roles: every role palette/violet sets), recipe \`dispatch\`, language \`kits/dispatch\`.

### Deviations (deliberate)

- The reference has four neutrals and one accent; the palette needs 43 roles. Danger, warning, success-soft,
  highlight and the status colours are designed to sit with it, not measured.
- \`--ds-border-default\` is \`#d0d4cd\`, one step darker than the reference's rule (\`#d9dcd6\`), so a control's edge
  holds on the surface colour.

### Not done

The reference was not rebuilt as a page of library components (guide step 6); the look was checked on the
library's dashboard page, and with glass, capsule, manrope and roomy instead of its own facets.
`);
  }
  const status = await tool("farm_status");
  if (status.data.drift.length) throw new Error("drift after the run: " + status.data.drift.join("; "));
});
