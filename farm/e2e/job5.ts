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
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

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
const TSX = `import { useId, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { Icon } from "../primitives/Icon";
import "./Rundown.css";

export interface RundownEntry {
  id: string;
  /** When it happens, as the screen should say it: "09:30", "Step 3", "Tue 14". */
  when: string;
  title: string;
  /** One more line under the title. */
  detail?: ReactNode;
  /** A short fact at the end of the row, e.g. how long it takes or took. Keep it short: the widest one sets the column. */
  trailing?: ReactNode;
}

export interface RundownProps {
  /** In order, earliest first. */
  entries: readonly RundownEntry[];
  /** The entry happening now: it alone leaves the plane. Entries before it read as done, entries after it as to come. Left out: nothing lifts. */
  nowId?: string;
  /** Everything is over: every entry reads as done and nothing lifts. */
  finished?: boolean;
  /** Names the list, e.g. the date. Drawn as a head over one strong rule. */
  title?: string;
  /** A short count beside the title, e.g. "2 of 6 done". */
  summary?: ReactNode;
  /** Accessible name when there is no title. */
  label?: string;
  /** The words on the current entry's mark, a line over its title, e.g. "Now, until 11:15" or "Running". */
  nowLabel?: string;
  className?: string;
}

/** A day's plan or a run's steps in order on a ruled list. The entry happening now is the only thing that leaves the plane. */
export function Rundown({ entries, nowId, finished, title, summary, label, nowLabel = "Now", className }: RundownProps) {
  const headId = useId();
  const nowAt = finished ? -1 : entries.findIndex((entry) => entry.id === nowId);
  return (
    <section className={cx("ds-rundown", className)} aria-labelledby={title ? headId : undefined} aria-label={title ? undefined : label}>
      {title && (
        <header className="ds-rundown__head">
          <h3 className="ds-rundown__heading" id={headId}>{title}</h3>
          {summary && <p className="ds-rundown__summary">{summary}</p>}
        </header>
      )}
      <ol className="ds-rundown__list">
        {entries.map((entry, i) => {
          const done = finished || i < nowAt;
          const now = i === nowAt;
          return (
            <li key={entry.id} className={cx("ds-rundown__entry", done && "is-done", now && "is-now")} aria-current={now ? "step" : undefined}>
              <span className="ds-rundown__when">{entry.when}</span>
              <div className="ds-rundown__body">
                {now && <p className="ds-rundown__now">{nowLabel}</p>}
                <p className="ds-rundown__title">{entry.title}</p>
                {entry.detail && <p className="ds-rundown__detail">{entry.detail}</p>}
              </div>
              <span className="ds-rundown__end">
                {entry.trailing}
                {done && <Icon name="check" size={16} strokeWidth={2} label="Done" className="ds-rundown__tick" />}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
`;

const CSS = `/* Rundown: rules carry the order, and depth is spent once, on the entry happening now. */
.ds-rundown {
  /* the first line of every row: time, title and end fact sit in one line box of this height */
  --ds-rundown-line: calc(var(--ds-text-md) * var(--ds-leading-snug));
  min-width: 0;
  color: var(--ds-text-primary);
}
.ds-rundown__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ds-space-4);
  padding-bottom: var(--ds-space-3);
  border-bottom: 1px solid var(--ds-rule-strong);
}
.ds-rundown__heading {
  min-width: 0;
  font-family: var(--ds-font-display);
  font-size: var(--ds-text-xl);
  font-weight: var(--ds-weight-semibold);
  line-height: var(--ds-leading-tight);
  letter-spacing: -0.01em;
}
.ds-rundown__summary {
  flex: none;
  font-size: var(--ds-text-sm);
  color: var(--ds-text-secondary);
  font-variant-numeric: tabular-nums;
}

/* One grid for the whole list, so the times and the end marks line up down the page. */
.ds-rundown__list {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr) max-content;
  column-gap: var(--ds-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ds-rundown__list:first-child { border-top: 1px solid var(--ds-rule-strong); }
.ds-rundown__entry {
  display: grid;
  grid-template-columns: subgrid;
  grid-column: 1 / -1;
  align-items: start;
  padding-block: var(--ds-space-3);
  border-top: 1px solid var(--ds-border-subtle);
}
.ds-rundown__entry:first-child { border-top-color: transparent; }

.ds-rundown__when {
  font-size: var(--ds-text-sm);
  line-height: var(--ds-rundown-line);
  font-variant-numeric: tabular-nums;
  color: var(--ds-text-secondary);
  white-space: nowrap;
}
.ds-rundown__body { min-width: 0; }
.ds-rundown__title {
  font-size: var(--ds-text-md);
  font-weight: var(--ds-weight-semibold);
  line-height: var(--ds-leading-snug);
  overflow-wrap: anywhere;
}
.ds-rundown__detail {
  margin-top: 2px;
  font-size: var(--ds-text-sm);
  line-height: var(--ds-leading-snug);
  color: var(--ds-text-secondary);
}
.ds-rundown__end {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ds-space-2);
  height: var(--ds-rundown-line);
  font-size: var(--ds-text-sm);
  font-variant-numeric: tabular-nums;
  color: var(--ds-text-secondary);
  white-space: nowrap;
}
.ds-rundown__tick { flex: none; }

/* Done: still readable, no longer asking for anything. */
.ds-rundown__entry.is-done .ds-rundown__title {
  font-weight: var(--ds-weight-regular);
  color: var(--ds-text-secondary);
}

/* Now: the one entry on its own surface. It bleeds by its own padding, so its text keeps the list's columns. */
.ds-rundown__entry.is-now {
  position: relative;
  z-index: var(--ds-z-raised);
  margin: var(--ds-space-1) calc(var(--ds-space-3) * -1);
  padding: var(--ds-space-4) var(--ds-space-3);
  border-top-color: transparent;
  border-radius: var(--ds-radius-lg);
  background: var(--ds-bg-surface);
  box-shadow: var(--ds-shadow-now);
}
.ds-rundown__entry.is-now + .ds-rundown__entry { border-top-color: transparent; }
.ds-rundown__entry.is-now .ds-rundown__when {
  font-weight: var(--ds-weight-semibold);
  color: var(--ds-text-primary);
}
.ds-rundown__entry.is-now .ds-rundown__title {
  font-family: var(--ds-font-display);
  font-size: var(--ds-text-lg);
}
.ds-rundown__now {
  display: flex;
  align-items: center;
  gap: var(--ds-space-2);
  min-height: var(--ds-rundown-line);
  margin-bottom: 2px;
  font-size: var(--ds-text-sm);
  font-weight: var(--ds-weight-semibold);
  color: var(--ds-text-accent);
}
.ds-rundown__now::before {
  content: "";
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ds-bg-accent);
}
`;

const EXAMPLE = `import { Card } from "../primitives/Card";
import { Rundown, type RundownEntry } from "./Rundown";

const day: RundownEntry[] = [
  { id: "standup", when: "08:30", title: "Stand-up", detail: "Three people, fifteen minutes", trailing: "15 min" },
  { id: "firmware", when: "09:00", title: "Read the router firmware notes", detail: "V100R019C105B629, released on Monday", trailing: "40 min" },
  { id: "review", when: "10:30", title: "Design review: the farm home", detail: "The ledger direction at 1280 and 390 wide", trailing: "45 min" },
  { id: "lunch", when: "12:00", title: "Lunch", trailing: "45 min" },
  { id: "harvest", when: "13:30", title: "Harvest reference 017, measure its palette and write the notes", trailing: "1 h 30" },
  { id: "handover", when: "16:00", title: "Write the hand-over", detail: "What is done, what is not, what is unproven", trailing: "30 min" },
];

const night: RundownEntry[] = [
  { id: "backup", when: "23:10", title: "Back up the photo library", detail: "214 GB to the second disk", trailing: "42 min" },
  { id: "router", when: "23:52", title: "Update the router", detail: "It restarts once; Wi-Fi drops for about 2 minutes", trailing: "6 min" },
  { id: "sheets", when: "23:58", title: "Render the proof sheets", detail: "19 recipes at 1280 and 390 wide", trailing: "22 min" },
  { id: "index", when: "00:20", title: "Rebuild the search index", trailing: "about 4 min" },
  { id: "report", when: "07:00", title: "Send the morning report", trailing: "1 min" },
];

export const examples: Record<string, () => JSX.Element> = {
  "A day in a card, the third entry happening now": () => (
    <div style={{ width: 460, maxWidth: "100%" }}>
      <Card padding="lg">
        <Rundown title="Thursday 20 November" summary="2 of 6 done" entries={day} nowId="review" nowLabel="Now, until 11:15" />
      </Card>
    </div>
  ),
  "A night run straight on the canvas, no head": () => (
    <div style={{ width: 420, maxWidth: "100%", padding: "0 12px" }}>
      <Rundown label="Tonight's run" entries={night} nowId="sheets" nowLabel="Running" />
    </div>
  ),
  "Not started: nothing is current, so nothing lifts": () => (
    <div style={{ width: 420, maxWidth: "100%" }}>
      <Rundown title="Tonight's run" summary="Starts at 23:10" entries={night.slice(0, 3)} />
    </div>
  ),
  "Finished: every entry done": () => (
    <div style={{ width: 420, maxWidth: "100%" }}>
      <Rundown title="Last night's run" summary="5 of 5 done" entries={night} finished />
    </div>
  ),
};
`;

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
