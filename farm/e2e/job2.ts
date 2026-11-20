/**
 * Job 2: a new component from scratch on the farm's tokens, following guides/component.md step by step.
 * The need: the farm shows figures (Readout, StatCard, KeyValueList) but nothing shows how a figure moved over
 * time. Sparkline is that: a series drawn as one stroke, with a dot on the latest value.
 *
 * Repeatable: when Sparkline is already registered the scaffold call is skipped and said so; the three files are
 * written again and every check runs again. The first run (with the scaffold call) is kept as
 * docs/proof/e2e/job2/run-1.md.
 */
import { spawnSync } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

/**
 * The design work this run wrote is in the farm now, and the run reads it from there, so there is one copy. The
 * record beside it (docs/proof/e2e) is the run as it happened; on a farm without these files the run cannot
 * make them again.
 */
const here = (path: string): string => readFileSync(join(repo, path), "utf8");

const NAME = "Sparkline";
const DIR = "ui/components/primitives";
const FILES = [`${DIR}/${NAME}.tsx`, `${DIR}/${NAME}.css`, `${DIR}/${NAME}.example.tsx`];
const PROOF = "docs/proof/e2e/job2";

// ---- Design work between the tools -------------------------------------------------------------------------
// One stroke in a role colour, nothing else: no axes, no grid, no gradient, no glow. The SVG stretches to any
// width (preserveAspectRatio none) and the stroke keeps its pixel width (non-scaling-stroke). The dot and the
// reference rule are HTML, placed in percent, so they stay round and one pixel thick however the plot is stretched.
// The curve is a monotone cubic: it never rises above or dips below a value that was measured.
//
// Changed after looking at the first renders (run 2, viewports of 900 px):
// 1. The area's fill pinched out to nothing at the lowest value (the left end in the card): an area now keeps
//    a fifth of its range as body under the lowest value.
// 2. The upload series was whole numbers; smoothed, its repeats drew shelves that no reading had. The example
//    now carries the decimals a speed test gives, and whole-number counts stay on curve "straight".
// 3. One reading drew the same dashed rule as none. One reading is now the rule and a dot: what is known.
// 4. The 900 px viewport cut the last examples off in three looks: the renders are full_page now.
const TSX = here(FILES[0]);

const CSS = here(FILES[1]);

const EXAMPLE = here(FILES[2]);

await run("job 2, a new component from scratch on the farm's tokens (Sparkline)", async (tool, note) => {
  await tool("farm_status");
  const guide = await tool("farm_guide", { job: "component" });
  console.log("   guide steps: " + (guide.data.guide.match(/^\d+\. \*\*[^*]+\*\*/gm) ?? []).join(" "));

  note("Step 1, variant before new: does anything already draw a series over time?");
  for (const query of ["trend sparkline chart series over time", "line graph history of a value"]) {
    const found = await tool("farm_search", { query, kinds: ["component"] });
    console.log("   hits: " + (found.data.hits.map((h: { id: string }) => h.id).join(", ") || "none"));
  }
  const layer = await tool("farm_list", { kind: "component", layer: "primitive" });
  const exists = layer.data.items.some((c: { id: string }) => c.id === NAME);
  console.log("   primitives: " + layer.data.items.map((c: { id: string }) => c.id).join(", "));
  const nearest = await tool("farm_component_code", { name: "Waveform", parts: ["css"] });
  console.log("   read: " + JSON.stringify(nearest.data.files).slice(0, 160));
  console.log("   Decision: new. The nearest forms do another job: Waveform is bars for how much of a recording has played,\n   ProgressRing and ProgressBar show one value against a whole, VerticalMeter one level. None takes a series.");

  note("Step 2, scaffold");
  if (exists) console.log("   Sparkline is already registered (an earlier run of this script): farm_component_new would refuse, so the scaffold call is skipped. The first run is docs/proof/e2e/job2/run-1.md.");
  else await tool("farm_component_new", { name: NAME, layer: "primitive", purpose: "A series over time as one stroke with a dot on the latest value: the trend beside a figure, in a row of facts or alone in a card." });

  note("Step 3, write it (the script overwrites the scaffold's three files with the real component)");
  writeFileSync(join(repo, FILES[0]), TSX);
  writeFileSync(join(repo, FILES[1]), CSS);
  writeFileSync(join(repo, FILES[2]), EXAMPLE);
  console.log("   wrote " + FILES.join(", "));
  const roles = await tool("farm_tokens", { recipe: "schematic-night" });
  const used = [...new Set(CSS.match(/var\((--ds-[a-z0-9-]+)/g)!.map((m) => m.slice(4)))].filter((r) => !r.startsWith("--ds-sparkline-"));
  const missing = used.filter((r) => !(r in roles.data.roles));
  console.log("   roles read by the CSS: " + used.join(", ") + "\n   not set in schematic-night: " + (missing.join(", ") || "none"));
  if (missing.length) throw new Error("the CSS reads a role the look does not set: " + missing.join(", "));

  note("Step 4, check: farm_lint on the three files, then tsc");
  // Run 1 failed here: farm_lint refused a modifier class built as "ds-sparkline--" + variant (rule ds-classes, found
  // "ds-spark--"), and its fix text does not say which form passes. The template form the other components use does.
  const lint = await tool("farm_lint", { files: FILES });
  if (lint.data.total) throw new Error("lint findings: " + JSON.stringify(lint.data.findings));
  const tsc = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit"], { cwd: repo, encoding: "utf8", timeout: 240_000 });
  console.log("\n$ node node_modules/typescript/bin/tsc --noEmit\n" + (tsc.stdout + tsc.stderr).trim() + "\nexit " + tsc.status);
  if (tsc.status !== 0) throw new Error("tsc exit " + tsc.status);

  note("Step 5, see it in several looks");
  try {
    const bare = await tool("farm_render", { show: NAME, recipe: "ledger", widths: [1280], out_dir: `${PROOF}/bare-name` });
    console.log("   The guide writes show: \"<Name>\". The bare name was not refused; what it drew: " + JSON.stringify(bare.data.files ?? bare.data).slice(0, 300));
  } catch (e) {
    console.log("   The guide writes show: \"<Name>\"; the bare name is refused (see the line above). component:<Name> is the form that works.");
  }
  for (const [recipe, widths] of [["quiet-porcelain", [1280]], ["schematic-night", [1280, 390]], ["soft-cobalt", [1280]], ["ledger", [1280]], ["planify-light", [390]]] as const) {
    const shot = await tool("farm_render", { show: `component:${NAME}`, recipe, widths, full_page: true, out_dir: `${PROOF}/${recipe}` });
    console.log("   clipped: " + JSON.stringify(shot.data.files.map((f: { clipped?: unknown }) => f.clipped ?? "none")));
  }

  note("Step 6, done: registry and files agree");
  const entry = await tool("farm_get", { kind: "component", id: NAME });
  console.log("   registry entry: " + JSON.stringify(entry.data.entry ?? entry.data).slice(0, 500));
  const status = await tool("farm_status");
  if (status.data.drift.length) throw new Error("drift after the run: " + status.data.drift.join("; "));
});
