/**
 * Job 4: a new design language from farmed designs. The remix run 001-farm-home exists (contract, three
 * directions built in a clean room, judgement); this run measures it again, banks the judge's pick "ledger" as a
 * candidate, designs its dark partner, and builds the language.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

// Design work between the tools: the dark partner of ledger-paper. The same page of accounts read at night:
// the paper goes to warm black, the ink to the paper's own colour, and the vermilion is lifted so that it
// still carries text. One hue, as the contract's first principle asks.
const NIGHT = `/* Palette · ledger-night: the dark partner of ledger-paper (remix 001-farm-home, direction "ledger").
   Warm black paper, the day paper's colour as ink, one lifted vermilion (hue 10). */
[data-palette="ledger-night"] {
  color-scheme: dark;

  --ds-bg-canvas: #17130f;
  --ds-bg-app: #17130f;
  --ds-bg-surface: #211b15;
  --ds-bg-sunken: #110e0b;
  --ds-bg-hover: #2a231b;
  --ds-bg-inverse: #f3ecdf;
  --ds-bg-accent: #e0553a;
  --ds-bg-accent-hover: #ea6a50;
  --ds-bg-accent-soft: #4a2219;
  --ds-bg-accent-subtle: #33190f;
  --ds-bg-success: #6fae84;
  --ds-bg-success-soft: #1f3327;
  --ds-bg-danger: #e0607a;
  --ds-bg-danger-soft: #3d1a22;
  --ds-bg-warn-soft: #3d2f10;

  --ds-text-primary: #f3ecdf;
  --ds-text-secondary: #c2b6a4;
  --ds-text-muted: #8f8474;
  --ds-text-inverse: #211b15;
  --ds-text-on-accent: #1a0d08;
  --ds-text-accent: #f0745a;
  --ds-text-success: #8fcaa2;
  --ds-text-danger: #f08aa0;
  --ds-text-on-danger: #1a0d08;
  --ds-text-warn: #e0b354;

  --ds-border-subtle: #2e261d;
  --ds-border-default: #453a2d;
  --ds-border-dashed: #7a3a2c;
  --ds-border-focus: #e0553a;

  --ds-status-online: #6fae84;
  --ds-status-new: #6fae84;
  --ds-status-attention: #e0a53a;
  --ds-chart-track: #2e261d;

  --ds-bg-selected: var(--ds-bg-accent);
  --ds-text-on-selected: var(--ds-text-on-accent);
  --ds-bg-highlight: #4a2219;
  --ds-text-on-highlight: #f3ecdf;
  --ds-ink: #f3ecdf;
  --ds-promo-cta-bg: #f3ecdf;
  --ds-promo-cta-fg: #211b15;

  --ds-light: rgba(255, 244, 228, 0.08);
  --ds-shade: rgba(0, 0, 0, 0.6);
  --ds-glass: #211b15;

  --ds-shadow-now:
    0 0 0 1px rgba(255, 244, 228, 0.1),
    0 12px 22px -8px rgba(0, 0, 0, 0.6),
    0 30px 48px -18px rgba(0, 0, 0, 0.7);
  --ds-rule-strong: #f3ecdf;
}
`;

await run("job 4, a new design language from farmed designs (remix)", async (tool, note) => {
  await tool("farm_status");
  const guide = await tool("farm_guide", { job: "remix" });
  console.log("   guide steps: " + (guide.data.guide.match(/^\d+\. \*\*[^*]+\*\*/gm) ?? []).join(" "));

  note("Measure the run again (steps 5 and 6 of the guide)");
  const check = await tool("farm_remix_check", { run: "001-farm-home", reference: "refs/001-planify-dashboard/reference.webp" });
  console.log("   " + JSON.stringify(check.data.directions ?? check.data).slice(0, 900));

  note("Bank the judge's pick as a candidate (the owner has not picked yet)");
  await tool("farm_remix_bank", { run: "001-farm-home", direction: "ledger" }, { refusal: true });
  await tool("farm_remix_bank", {
    run: "001-farm-home", direction: "ledger", status: "candidate",
    role_defaults: {
      "--ds-shadow-now": "var(--ds-shadow-2)", "--ds-rule-strong": "var(--ds-text-primary)",
      "--ds-text-hero": "var(--ds-text-display)", "--ds-leading-hero": "var(--ds-leading-tight)", "--ds-tracking-hero": "normal",
    },
  });
  await tool("farm_contrast", { recipe: "ledger" });

  note("Design the dark partner (the run's result named it as not done), then add it");
  mkdirSync(join(repo, "remix/001-farm-home/directions/ledger"), { recursive: true });
  writeFileSync(join(repo, "remix/001-farm-home/directions/ledger/night.css"), NIGHT);
  await tool("farm_contrast", { file: "remix/001-farm-home/directions/ledger/night.css" });
  await tool("farm_facet_add", { axis: "palette", id: "ledger-night", file: "remix/001-farm-home/directions/ledger/night.css", remix: "001-farm-home", status: "candidate", derived: true, note: "Dark partner of ledger-paper, designed after the run." });
  await tool("farm_recipe_add", { name: "ledger-night", palette: "ledger-night", depth: "flat", shape: "crisp", type: "ledger-serif", density: "comfortable", remix: "001-farm-home", status: "candidate" });

  note("See both on a page built from the library, then build the language");
  await tool("farm_render", { show: "page:dashboard", recipe: "ledger", widths: [1280, 390] });
  await tool("farm_render", { show: "page:dashboard", recipe: "ledger-night", widths: [1280] });
  await tool("farm_language_build", { id: "ledger", recipe: "ledger", dark: "ledger-night", title: "Ledger" });
  await tool("farm_render", { target: "kits/ledger/specimen.html", widths: [1280], full_page: true });
  const status = await tool("farm_status");
  if (status.data.drift.length) throw new Error("drift after the run: " + status.data.drift.join("; "));
});
