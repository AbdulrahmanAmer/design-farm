/**
 * Cubic-Bézier geometry for hand-written SVG silhouettes: where a path reaches a coordinate, and how far down a
 * wave cap content must start so a centred item clears the curve. Same numbers as the script it replaced (tools/curve.mjs, gone).
 * Paths are absolute M / L / C commands.
 */
export type Pt = [number, number];
export type Seg = [Pt, Pt, Pt, Pt];

/** The wave cap the rail uses, drawn in a 100 x 150 box. */
export const DEFAULT_CAP = "M0 0 C0 50 26 62 56 74 C88 88 100 108 100 150";

/** Parse M/L/C into cubic segments; a line becomes a degenerate cubic. */
export function parsePath(d: string): Seg[] {
  const tokens = d.match(/[MLC]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  const segs: Seg[] = [];
  let i = 0;
  let cur: Pt = [0, 0];
  let cmd = "M";
  const num = () => Number(tokens[i++]);
  const pt = (): Pt => [num(), num()];
  while (i < tokens.length) {
    if (/[MLC]/i.test(tokens[i])) cmd = tokens[i++].toUpperCase();
    if (cmd === "M") {
      cur = pt();
      cmd = "L"; // an implicit lineto follows a moveto
    } else if (cmd === "L") {
      const p = pt();
      segs.push([cur, cur, p, p]);
      cur = p;
    } else if (cmd === "C") {
      const p1 = pt();
      const p2 = pt();
      const p3 = pt();
      segs.push([cur, p1, p2, p3]);
      cur = p3;
    }
  }
  return segs;
}

const bez = (a: number, b: number, c: number, d: number, t: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};
export const pointAt = ([p0, p1, p2, p3]: Seg, t: number): Pt => [bez(p0[0], p1[0], p2[0], p3[0], t), bez(p0[1], p1[1], p2[1], p3[1], t)];

/** The t on a segment where coordinate `axis` (0 = x, 1 = y) equals `value`: sampling, then bisection. */
function solve(seg: Seg, axis: 0 | 1, value: number): number | null {
  const N = 200;
  let prevT = 0;
  let prev = pointAt(seg, 0)[axis] - value;
  for (let k = 1; k <= N; k++) {
    const t = k / N;
    const cur = pointAt(seg, t)[axis] - value;
    if (prev === 0) return prevT;
    if (Math.sign(cur) !== Math.sign(prev)) {
      let lo = prevT;
      let hi = t;
      for (let j = 0; j < 50; j++) {
        const mid = (lo + hi) / 2;
        const m = pointAt(seg, mid)[axis] - value;
        if (Math.sign(m) === Math.sign(prev)) lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }
    prevT = t;
    prev = cur;
  }
  return null;
}

/** The first point along the path where coordinate `axis` reaches `value`, or null. */
export function firstAt(d: string, axis: 0 | 1, value: number): Pt | null {
  for (const seg of parsePath(d)) {
    const t = solve(seg, axis, value);
    if (t !== null) return pointAt(seg, t);
  }
  return null;
}

export type RailOptions = { width?: number; item?: number; clearance?: number; path?: string; box?: [number, number] };
export type RailInset = { needXUnits: number; yUnits: number; fraction: number; insetPx: number; capPx: number };

/** How far down a wave cap content must start so a centred item of width `item` clears the curve by `clearance` px. */
export function railInset({ width = 104, item = 44, clearance = 6, path = DEFAULT_CAP, box = [100, 150] }: RailOptions = {}): RailInset {
  const scale = width / box[0];
  const needX = ((width + item) / 2 + clearance) / scale; // in path units
  const hit = firstAt(path, 0, needX);
  if (!hit) return fail(needX);
  const fraction = hit[1] / box[1];
  return { needXUnits: needX, yUnits: hit[1], fraction, insetPx: fraction * box[1] * scale, capPx: box[1] * scale };
}

function fail(needX: number): never {
  throw new RangeError(`curve never reaches x=${needX.toFixed(1)} units; the item is wider than the rail`);
}

export const round2 = (n: number): number => Number(n.toFixed(2));
