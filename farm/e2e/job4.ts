/**
 * Job 4: a new design language from farmed designs. The remix run 001-farm-home exists (contract, three
 * directions built in a clean room, judgement); this run measures it again, banks the judge's pick "ledger" as a
 * candidate, designs its dark partner, and builds the language.
 */
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

/**
 * The design work this run wrote is in the farm now, and the run reads it from there, so there is one copy. The
 * record beside it (docs/proof/e2e) is the run as it happened; on a farm without these files the run cannot
 * make them again.
 */
const here = (path: string): string => readFileSync(join(repo, path), "utf8");

// Design work between the tools: the dark partner of ledger-paper. The same page of accounts read at night:
// the paper goes to warm black, the ink to the paper's own colour, and the vermilion is lifted so that it
// still carries text. One hue, as the contract's first principle asks.
const NIGHT = here("remix/001-farm-home/directions/ledger/night.css");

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
