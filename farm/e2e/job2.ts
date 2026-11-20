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
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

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
const TSX = `import { cx } from "../../lib/cx";
import "./Sparkline.css";

export interface SparklineProps {
  /** The series, oldest first. With fewer than two finite values there is no stroke: a dashed rule, and a dot when one value is known. */
  values: readonly number[];
  /** What the series is, e.g. "Download speed, last 12 hours". Read out with the first, last, low and high value. */
  label: string;
  /** line: the stroke alone. area: the stroke over a faint fill, for a series that is a quantity. */
  variant?: "line" | "area";
  /** The stroke's role: accent for the one series a screen is about, neutral beside other colour. */
  tone?: "accent" | "neutral" | "success" | "danger";
  /** sm sits in a row of text, md under a figure, lg alone in a card. */
  size?: "sm" | "md" | "lg";
  /** smooth never overshoots a value; straight is for counts that jump. */
  curve?: "smooth" | "straight";
  /** A reference level in the units of values (a target, a limit): a dashed rule across the plot. */
  baseline?: number;
  /** Formats the numbers in the spoken summary, e.g. (v) => v + " MB/s". */
  format?: (value: number) => string;
  className?: string;
}

const round = (n: number) => Math.round(n * 100) / 100;
const at = (x: number, y: number) => round(x) + " " + round(y);

/** The path through evenly spaced points: straight segments, or a monotone cubic (Fritsch-Butland tangents). */
function trace(ys: readonly number[], smooth: boolean): string {
  const step = 100 / (ys.length - 1);
  let d = "M" + at(0, ys[0]);
  if (!smooth) {
    for (let i = 1; i < ys.length; i++) d += "L" + at(i * step, ys[i]);
    return d;
  }
  const slope = ys.slice(1).map((y, i) => (y - ys[i]) / step);
  const tangent = ys.map((_, i) => {
    if (i === 0) return slope[0];
    if (i === ys.length - 1) return slope[i - 1];
    return slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i]);
  });
  for (let i = 0; i < ys.length - 1; i++) {
    const third = step / 3;
    d += "C" + at(i * step + third, ys[i] + tangent[i] * third) + " " + at((i + 1) * step - third, ys[i + 1] - tangent[i + 1] * third) + " " + at((i + 1) * step, ys[i + 1]);
  }
  return d;
}

/** A series over time as one stroke with a dot on the latest value. No axes: the figure beside it gives the scale. */
export function Sparkline({ values, label, variant = "line", tone = "accent", size = "md", curve = "smooth", baseline, format = String, className }: SparklineProps) {
  const points = values.filter((v) => Number.isFinite(v));
  const empty = points.length < 2;
  const low = Math.min(...points);
  const high = Math.max(...points);
  const lowest = baseline === undefined ? low : Math.min(low, baseline);
  const highest = baseline === undefined ? high : Math.max(high, baseline);
  /* An area keeps some body under its lowest value, so the fill never pinches out to nothing. */
  const floor = variant === "area" ? lowest - (highest - lowest) * 0.2 : lowest;
  const span = highest - floor;
  const y = (v: number) => (span === 0 ? 50 : 100 - ((v - floor) / span) * 100);
  const ys = points.map(y);
  const line = empty ? "" : trace(ys, curve === "smooth");
  const spoken = empty
    ? label + (points.length ? ": one reading, " + format(points[0]) : ": no data yet")
    : label + ": " + points.length + " points, from " + format(points[0]) + " to " + format(points[points.length - 1]) + ", low " + format(low) + ", high " + format(high) + (baseline === undefined ? "" : ", reference " + format(baseline));
  return (
    <div className={cx("ds-sparkline", \`ds-sparkline--\${variant}\`, \`ds-sparkline--\${tone}\`, \`ds-sparkline--\${size}\`, empty && "is-empty", className)} role="img" aria-label={spoken}>
      <div className="ds-sparkline__plot">
        {empty && <span className="ds-sparkline__rule" style={{ top: "50%" }} />}
        {!empty && baseline !== undefined && <span className="ds-sparkline__rule" style={{ top: y(baseline) + "%" }} />}
        {!empty && (
          <svg className="ds-sparkline__svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
            {variant === "area" && <path className="ds-sparkline__area" d={line + "L100 100L0 100Z"} />}
            <path className="ds-sparkline__line" d={line} />
          </svg>
        )}
        {points.length > 0 && <span className="ds-sparkline__dot" style={{ top: (empty ? 50 : ys[ys.length - 1]) + "%" }} />}
      </div>
    </div>
  );
}
`;

const CSS = `/* Sparkline: one stroke in a role colour. The plot stretches; stroke, dot and rule keep their pixel size. */
.ds-sparkline {
  --ds-sparkline-ink: var(--ds-text-accent);
  --ds-sparkline-stroke: 2px;
  --ds-sparkline-dot: 7px;
  display: block;
  width: 100%;
  min-width: 0;
  /* room for half the dot at the latest value, and for the stroke at the high and the low */
  padding: 4px 4px 4px 1px;
}
.ds-sparkline--neutral { --ds-sparkline-ink: var(--ds-text-primary); }
.ds-sparkline--success { --ds-sparkline-ink: var(--ds-text-success); }
.ds-sparkline--danger { --ds-sparkline-ink: var(--ds-text-danger); }
.ds-sparkline--sm { --ds-sparkline-stroke: 1.5px; --ds-sparkline-dot: 5px; }

.ds-sparkline__plot {
  position: relative;
  height: var(--ds-space-10);
}
.ds-sparkline--sm .ds-sparkline__plot { height: var(--ds-space-5); }
.ds-sparkline--lg .ds-sparkline__plot { height: var(--ds-space-16); }

.ds-sparkline__svg {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.ds-sparkline__line {
  fill: none;
  stroke: var(--ds-sparkline-ink);
  stroke-width: var(--ds-sparkline-stroke);
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}
.ds-sparkline__area {
  fill: var(--ds-sparkline-ink);
  fill-opacity: 0.12;
  stroke: none;
}
.ds-sparkline__dot {
  position: absolute;
  inset-inline-end: 0;
  width: var(--ds-sparkline-dot);
  height: var(--ds-sparkline-dot);
  margin: calc(var(--ds-sparkline-dot) / -2);
  border-radius: 50%;
  background: var(--ds-sparkline-ink);
}
/* The reference level, and the whole drawing when there is nothing to draw yet. */
.ds-sparkline__rule {
  position: absolute;
  inset-inline: 0;
  border-top: 1px dashed var(--ds-text-muted);
}
`;

const EXAMPLE = `import { Card } from "../primitives/Card";
import { KeyValueList, Readout, ReadoutGroup } from "../widgets/Status";
import { Sparkline } from "./Sparkline";

/* One home line over twelve hours, read once an hour. */
const download = [38, 41, 40, 44, 39, 42, 47, 45, 48, 46, 51, 52];
const upload = [11.2, 11.9, 12.4, 11.6, 12.8, 12.1, 12.6, 13.9, 13.2, 13.5, 14.3, 14.1];
const ping = [21, 19, 22, 20, 24, 23, 31, 38, 35, 42, 40, 47];
const devices = [4, 4, 5, 5, 3, 3, 4, 6, 6, 5, 4, 4];
const signal = [52, 55, 61, 60, 66, 70, 69, 74, 78, 77, 81, 84];
const speed = (v: number) => v + " MB/s";

export const examples: Record<string, () => JSX.Element> = {
  "Tones: accent, neutral, success, danger": () => (
    <>
      <div style={{ width: 160 }}><Sparkline values={download} label="Download speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline tone="neutral" values={upload} label="Upload speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline tone="success" values={signal} label="Wi-Fi signal in percent, last 12 hours" /></div>
      <div style={{ width: 160 }}><Sparkline tone="danger" values={ping} label="Ping in milliseconds, last 12 hours" /></div>
    </>
  ),
  "Area with a reference level (the 40 MB/s the plan promises)": () => (
    <div style={{ width: 320 }}>
      <Sparkline variant="area" size="lg" values={download} baseline={40} label="Download speed, last 12 hours" format={speed} />
    </div>
  ),
  "Sizes: sm, md, lg": () => (
    <>
      <div style={{ width: 96 }}><Sparkline size="sm" values={download} label="Download speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline values={download} label="Download speed, last 12 hours" format={speed} /></div>
      <div style={{ width: 240 }}><Sparkline size="lg" values={download} label="Download speed, last 12 hours" format={speed} /></div>
    </>
  ),
  "Straight segments, for a count that jumps": () => (
    <div style={{ width: 240 }}><Sparkline curve="straight" tone="neutral" values={devices} label="Devices online, last 12 hours" /></div>
  ),
  "Under a figure, in a card": () => (
    <div style={{ width: 360 }}>
      <Card>
        <ReadoutGroup title="Line speed, last 12 hours">
          <Readout label="Download" icon="arrowDown" value="52" unit="MB/s" />
          <Readout label="Upload" icon="arrowUp" value="14" unit="MB/s" />
        </ReadoutGroup>
        <div style={{ marginTop: 12 }}>
          <Sparkline variant="area" values={download} baseline={40} label="Download speed, last 12 hours" format={speed} />
        </div>
      </Card>
    </div>
  ),
  "In a row of facts": () => (
    <div style={{ width: 360 }}>
      <Card padding="none">
        <KeyValueList
          label="Router, last 12 hours"
          rows={[
            { label: "Download", value: <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 72 }}><Sparkline size="sm" values={download} label="Download speed" format={speed} /></div>52 MB/s</div> },
            { label: "Ping", value: <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 72 }}><Sparkline size="sm" tone="danger" values={ping} label="Ping in milliseconds" /></div>47 ms</div> },
            { label: "Devices", value: <div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ width: 72 }}><Sparkline size="sm" tone="neutral" curve="straight" values={devices} label="Devices online" /></div>4</div> },
          ]}
        />
      </Card>
    </div>
  ),
  "No data yet: nothing read, and one reading since the restart": () => (
    <>
      <div style={{ width: 160 }}><Sparkline values={[]} label="Download speed since the restart" format={speed} /></div>
      <div style={{ width: 160 }}><Sparkline values={[52]} label="Download speed since the restart" format={speed} /></div>
    </>
  ),
};
`;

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
