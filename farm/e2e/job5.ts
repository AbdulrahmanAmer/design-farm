/**
 * Job 5: a new component made from what the farm knows, following guides/knowledge.md step by step.
 * The problem, in plain words: a day's plan or a night's run is a list in order, and the screen must say which
 * entry is happening now without colouring or lifting everything. The farm already answered that once, on a page
 * (remix 001-farm-home: "depth is spent only on what is current"). Rundown is that answer as a component.
 *
 * Repeatable: when Rundown is already registered the scaffold call is skipped and said so; the three files are
 * written again and every check runs again. The first run (with the scaffold call) is kept as
 * docs/proof/e2e/job5/run-1.md.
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

const NAME = "Rundown";
const DIR = "ui/components/widgets";
const FILES = [`${DIR}/${NAME}.tsx`, `${DIR}/${NAME}.css`, `${DIR}/${NAME}.example.tsx`];
const PROOF = "docs/proof/e2e/job5";

// ---- Step 3 of the guide: what is taken, one line each (the provenance) ------------------------------------
const TAKEN: { from: string; took: string; why: string }[] = [
  {
    from: "001-farm-home/depth-is-now",
    took: "Only the current entry gets a surface and --ds-shadow-now. Nothing else in the list has a shadow, and no row lifts on hover.",
    why: "Elevation then means \"now\" and nothing else; a second lifted thing would take that meaning away.",
  },
  {
    from: "001-farm-home/scarce-colour",
    took: "The accent appears once per list: the mark on the current entry. Done entries get an ink tick, not a green one.",
    why: "The eye lands where the colour is, so the colour has to be where \"you are here\" is.",
  },
  {
    from: "TaskList",
    took: "Structure: a list whose one current row carries aria-current and bleeds past the list's edge by its own padding, so its text stays in the same columns as the rows around it.",
    why: "The lifted row reads as the same kind of row, moved, not as a different block. Left behind: the fixed task columns, the hover background, and --ds-shadow-2 for the lift (in a flat look that is the hairline every card has).",
  },
  {
    from: "KeyValueList",
    took: "Structure: hairlines only between rows, on --ds-border-subtle, never a box round each row.",
    why: "Rules carry the order; boxes would make every entry an object and the current one could not stand out.",
  },
  {
    from: "ledger",
    took: "Two values. The role --ds-rule-strong for the one ruling under the head (banked from this language's remix run). And the measured contrast of --ds-text-muted in this look, 3.33:1: so times and details read --ds-text-secondary, and muted is not used for text.",
    why: "A component that is quiet by using the muted role would fail AA in the very look the idea came from.",
  },
];

// ---- Design work between the tools -------------------------------------------------------------------------
// Changed after looking at the first renders (run 1, docs/proof/e2e/job5/run-1.md):
// 1. The mark "Now, until 11:15" sat in the end column, and the widest end sets that column for every row: at
//    390 wide the titles had about 100 px and one wrapped to four lines. The mark is now a line over the current
//    entry's title, and the end column holds only the short fact.
// 2. A done entry without a fact showed its tick 4 px higher than the ticks beside a fact (baseline alignment
//    of an icon alone). Time, title and end now share one line box (--ds-rundown-line) and align at the top.
// 3. The current entry lost its duration to the mark; it keeps it now, like every other row.
const TSX = here(FILES[0]);

const CSS = here(FILES[1]);

const EXAMPLE = here(FILES[2]);

await run("job 5, a new component from what the farm knows (Rundown)", async (tool, note) => {
  await tool("farm_status");
  const guide = await tool("farm_guide", { job: "knowledge" });
  console.log("   guide steps: " + (guide.data.guide.match(/^\d+\. \*\*[^*]+\*\*/gm) ?? []).join(" "));

  note("Step 1, ask the farm in plain words, no kind filter");
  for (const query of ["which entry in a list is happening now", "current entry list plane depth", "schedule agenda of the day in order"]) {
    const found = await tool("farm_search", { query, limit: 8 });
    for (const h of found.data.hits as { kind: string; id: string; title: string }[]) console.log(`   ${h.kind} ${h.id}: ${h.title}`);
  }

  note("Step 2, read the best hits");
  for (const id of ["001-farm-home/depth-is-now", "001-farm-home/scarce-colour"]) {
    const p = await tool("farm_get", { kind: "principle", id });
    console.log("   " + JSON.stringify(p.data).slice(0, 420));
  }
  const remix = await tool("farm_get", { kind: "remix", id: "001-farm-home" });
  console.log("   chosen direction: " + remix.data.chosen + "; kept: " + remix.data.keep.map((k: { id: string }) => k.id).join(", "));
  for (const name of ["TaskList", "KeyValueList"]) {
    const code = await tool("farm_component_code", { name, parts: ["css"] });
    console.log("   read: " + JSON.stringify(code.data.files).slice(0, 160));
  }
  const language = await tool("farm_get", { kind: "language", id: "ledger" });
  console.log("   " + JSON.stringify(language.data).slice(0, 300));
  await tool("farm_contrast", { recipe: "ledger" });

  note("Step 3, what is taken (the provenance)");
  for (const t of TAKEN) console.log(`- from ${t.from}\n  took: ${t.took}\n  why: ${t.why}`);
  console.log("- left on purpose: 001-farm-home/one-irregular (one irregular shape per screen is the page's to spend, not every list's);\n  the ledger slip's vermilion stub (a coloured edge on a card reads as a template, and it would spend the accent twice).");

  note("Step 4, scaffold with provenance");
  const from = TAKEN.map((t) => t.from);
  const widgets = await tool("farm_list", { kind: "component", layer: "widget", limit: 100 });
  if (widgets.data.items.some((c: { id: string }) => c.id === NAME)) {
    console.log("   Rundown is already registered (an earlier run of this script): farm_component_new would refuse, so the scaffold call is skipped. The first run is docs/proof/e2e/job5/run-1.md.");
  } else {
    await tool("farm_component_new", { name: NAME, layer: "widget", purpose: "A day's plan, an agenda or a run's steps in order on a ruled list; the entry happening now is the only thing that leaves the plane.", from });
  }

  note("Step 5, build and check as in job 2 (steps 3 to 6 of the component guide)");
  writeFileSync(join(repo, FILES[0]), TSX);
  writeFileSync(join(repo, FILES[1]), CSS);
  writeFileSync(join(repo, FILES[2]), EXAMPLE);
  console.log("   wrote " + FILES.join(", "));
  const roles = await tool("farm_tokens", { recipe: "schematic-night" });
  const used = [...new Set(CSS.match(/var\((--ds-[a-z0-9-]+)/g)!.map((m) => m.slice(4)))].filter((r) => !r.startsWith("--ds-rundown-"));
  const missing = used.filter((r) => !(r in roles.data.roles));
  console.log("   roles read by the CSS: " + used.join(", ") + "\n   not set in schematic-night: " + (missing.join(", ") || "none"));
  if (missing.length) throw new Error("the CSS reads a role the look does not set: " + missing.join(", "));

  const lint = await tool("farm_lint", { files: FILES });
  if (lint.data.total) throw new Error("lint findings: " + JSON.stringify(lint.data.findings));
  const tsc = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit"], { cwd: repo, encoding: "utf8", timeout: 240_000 });
  console.log("\n$ node node_modules/typescript/bin/tsc --noEmit\n" + (tsc.stdout + tsc.stderr).trim() + "\nexit " + tsc.status);
  if (tsc.status !== 0) throw new Error("tsc exit " + tsc.status);

  for (const [recipe, widths] of [["ledger", [1280, 390]], ["schematic-night", [1280]], ["soft-cobalt", [1280]], ["quiet-porcelain", [1280]], ["planify-light", [1280]]] as const) {
    const shot = await tool("farm_render", { show: `component:${NAME}`, recipe, widths, full_page: true, out_dir: `${PROOF}/${recipe}` });
    console.log("   clipped: " + JSON.stringify(shot.data.files.map((f: { clipped?: unknown }) => f.clipped ?? "none")));
  }

  note("Step 6, report: what the farm knew, in the registry");
  try {
    const seen = await tool("farm_measure_image", { image: `${PROOF}/ledger/shot-1280.png` });
    console.log("   scarce-colour asks for an accent share between 0.01 and 0.2 of a screen. This sheet of four lists: " + JSON.stringify(seen.data.character?.accent_share ?? seen.data.accent_share ?? Object.keys(seen.data)));
  } catch (e) {
    console.log("   farm_measure_image did not answer: " + (e as Error).message);
  }
  const entry = await tool("farm_get", { kind: "component", id: NAME });
  console.log("   registry entry: " + JSON.stringify(entry.data.entry ?? entry.data).slice(0, 700));
  const kept = JSON.stringify(entry.data);
  const lost = from.filter((id) => !kept.includes(id));
  if (lost.length) throw new Error("the registry entry does not keep these from ids: " + lost.join(", "));
  const status = await tool("farm_status");
  if (status.data.drift.length) throw new Error("drift after the run: " + status.data.drift.join("; "));
});
