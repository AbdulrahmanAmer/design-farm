import { cx } from "../../lib/cx";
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
    <div className={cx("ds-sparkline", `ds-sparkline--${variant}`, `ds-sparkline--${tone}`, `ds-sparkline--${size}`, empty && "is-empty", className)} role="img" aria-label={spoken}>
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
