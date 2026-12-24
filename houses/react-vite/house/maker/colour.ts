export type Rgb = [number, number, number];
export type Lab = [number, number, number];

export const lin = (channel: number): number => { const share = channel / 255; return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4; };

export function lab([r, g, b]: Rgb): Lab {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = [f(X), f(Y), f(Z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function deltaE2000(l1: Lab, l2: Lab): number {
  const rad = Math.PI / 180, deg = 180 / Math.PI;
  const [L1, a1, b1] = l1, [L2, a2, b2] = l2;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2);
  const Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const ap1 = (1 + G) * a1, ap2 = (1 + G) * a2;
  const Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
  const hp = (b: number, ap: number) => (b === 0 && ap === 0 ? 0 : (Math.atan2(b, ap) * deg + 360) % 360);
  const hp1 = hp(b1, ap1), hp2 = hp(b2, ap2);
  const dLp = L2 - L1, dCp = Cp2 - Cp1;
  let dhp = 0;
  if (Cp1 * Cp2 !== 0) { dhp = hp2 - hp1; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin((dhp * rad) / 2);
  const Lbp = (L1 + L2) / 2, Cbp = (Cp1 + Cp2) / 2;
  let hbp = hp1 + hp2;
  if (Cp1 * Cp2 !== 0) hbp = Math.abs(hp1 - hp2) <= 180 ? (hp1 + hp2) / 2 : hp1 + hp2 < 360 ? (hp1 + hp2 + 360) / 2 : (hp1 + hp2 - 360) / 2;
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

export interface Colour { rgb: Rgb; alpha: number }

const NAMED: Readonly<Record<string, Rgb>> = {
  white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], gray: [128, 128, 128], grey: [128, 128, 128],
  orange: [255, 165, 0], yellow: [255, 255, 0], purple: [128, 0, 128], pink: [255, 192, 203],
};
const FUNCTION = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark)\(/;

export function cutAt(text: string, isCut: (sign: string) => boolean): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = "";
  let piece = "";
  for (let at = 0; at < text.length; at += 1) {
    const sign = text[at];
    if (sign === "\\") { piece += sign + (text[at += 1] ?? ""); continue; }
    if (quote) { if (sign === quote) quote = ""; } else if (sign === '"' || sign === "'") quote = sign;
    else if (sign === "(" || sign === "[") depth += 1;
    else if (sign === ")" || sign === "]") depth -= 1;
    else if (depth === 0 && isCut(sign)) { out.push(piece); piece = ""; continue; }
    piece += sign;
  }
  return [...out, piece].map((one) => one.trim()).filter(Boolean);
}

const encoded = (share: number): number => 255 * (share <= 0.0031308 ? 12.92 * share : 1.055 * share ** (1 / 2.4) - 0.055);

function fromOklab([L, a, b]: Lab): Rgb {
  const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map((one) => one ** 3);
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(encoded) as Rgb;
}

function toOklab(rgb: Rgb): Lab {
  const [r, g, b] = rgb.map(lin);
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/;
function amount(text: string | undefined, whole: number): number {
  if (text === undefined) return NaN;
  if (text === "none") return 0;
  const figure = NUMBER.exec(text)?.[0];
  if (figure === undefined) return NaN;
  const unit = text.slice(figure.length);
  return unit === "" ? Number(figure) : unit === "%" ? (Number(figure) / 100) * whole : NaN;
}
const TURN: Readonly<Record<string, number>> = { "": 1, deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
function turned(text: string | undefined): number {
  if (text === "none") return 0;
  const figure = NUMBER.exec(text ?? "")?.[0];
  return figure === undefined ? NaN : Number(figure) * (TURN[text!.slice(figure.length)] ?? NaN);
}

function fromHsl(hue: number, full: number, light: number): Rgb {
  const part = (shift: number) => { const at = (shift + (((hue % 360) + 360) % 360) / 30) % 12; return 255 * (light - full * Math.min(light, 1 - light) * Math.max(-1, Math.min(at - 3, 9 - at, 1))); };
  return [part(0), part(8), part(4)];
}

function mixed(inside: string): Colour | null {
  const [way, ...sides] = cutAt(inside, (sign) => sign === ",");
  if (!/^in (?:srgb|oklab)$/.test(way ?? "") || sides.length !== 2) return null;
  const read = sides.map((side) => {
    const words = cutAt(side, (sign) => /\s/.test(sign));
    const share = words.find((word) => /^[\d.]+%$/.test(word));
    return { colour: colourOf(words.filter((word) => word !== share).join(" ")), share: share === undefined ? null : Number(share.slice(0, -1)) / 100 };
  });
  const [one, two] = read.map(({ colour }) => colour);
  if (!one || !two) return null;
  const first = read[0].share ?? (read[1].share === null ? 0.5 : 1 - read[1].share);
  const second = read[1].share ?? 1 - first;
  const sum = first + second;
  if (!(sum > 0)) return null;
  const [p, q] = [(first / sum) * one.alpha, (second / sum) * two.alpha];
  const alpha = p + q;
  if (alpha === 0) return { rgb: [0, 0, 0], alpha: 0 };
  const inLab = way.endsWith("oklab");
  const [a, b] = [one, two].map(({ rgb }) => (inLab ? toOklab(rgb) : rgb));
  const between = [0, 1, 2].map((at) => (a[at] * p + b[at] * q) / alpha) as Rgb;
  return { rgb: inLab ? fromOklab(between) : between, alpha: alpha * Math.min(1, sum) };
}

const REMEMBERED = new Map<string, Colour | null>();
export function colourOf(value: string): Colour | null {
  const text = value.trim().toLowerCase();
  const known = REMEMBERED.get(text);
  if (known !== undefined) return known;
  const read = readColour(text);
  if (REMEMBERED.size > 20000) REMEMBERED.clear();
  REMEMBERED.set(text, read);
  return read;
}

function readColour(text: string): Colour | null {
  if (text === "transparent") return { rgb: [0, 0, 0], alpha: 0 };
  if (NAMED[text]) return { rgb: NAMED[text], alpha: 1 };
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text)?.[1];
  if (hex) {
    const [r, g, b, a = 255] = (hex.length < 5 ? [...hex].map((one) => one + one) : hex.match(/../g)!).map((one) => parseInt(one, 16));
    return { rgb: [r, g, b], alpha: a / 255 };
  }
  const call = /^([a-z-]+)\((.*)\)$/.exec(text);
  if (call?.[1] === "color-mix") return mixed(call[2]);
  const isBare = /^[\d.]+(?:deg)?[\s,]+[\d.]+%[\s,]+[\d.]+%$/.test(text);
  if (!call && !isBare) return null;
  const way = call?.[1] ?? "hsl";
  const [main, after] = (call?.[2] ?? text).split("/");
  const words = main.trim().split(/[\s,]+/);
  if (words.length !== 3 && !(words.length === 4 && after === undefined && main.includes(","))) return null;
  const alpha = Math.max(0, Math.min(1, amount((after ?? words[3] ?? "1").trim(), 1)));
  const rgb = ((): Rgb | null => {
    const [x, y, z] = words;
    if (way === "rgb" || way === "rgba") return [amount(x, 255), amount(y, 255), amount(z, 255)];
    if (way === "hsl" || way === "hsla") return fromHsl(turned(x), amount(y.replace(/^[\d.]+$/, "$&%"), 1), amount(z.replace(/^[\d.]+$/, "$&%"), 1));
    if (way === "oklab") return fromOklab([amount(x, 1), amount(y, 0.4), amount(z, 0.4)]);
    if (way !== "oklch") return null;
    const [full, hue] = [amount(y, 0.4), (turned(z) * Math.PI) / 180];
    return fromOklab([amount(x, 1), full * Math.cos(hue), full * Math.sin(hue)]);
  })();
  return rgb && [...rgb, alpha].every(Number.isFinite) ? { rgb, alpha } : null;
}

export const isColour = (value: string): boolean => { const text = value.trim().toLowerCase(); return text === "transparent" || text in NAMED || /^#[0-9a-f]{3,8}$/.test(text) || (FUNCTION.test(text) && cutAt(text, (sign) => sign === "," || /\s/.test(sign)).length === 1); };

const CLEAR = 1 / 255;
const CLEAR_SHARE = 0.1;
const isAsClear = (one: number, two: number): boolean => one === two || Math.abs(one - two) < Math.min(CLEAR, CLEAR_SHARE * Math.max(one, two)) - 1e-9;
export function apartIn(one: Colour, two: Colour): number {
  if (one.alpha === 0 && two.alpha === 0) return 0;
  return isAsClear(one.alpha, two.alpha) ? deltaE2000(lab(one.rgb), lab(two.rgb)) : Infinity;
}
