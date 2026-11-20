/**
 * The signs of AI slop as data, and the function that applies them to a file's text.
 *
 * The signs come from "unslop" by Damir Sokolovsky (@heydamir, heydamir.design/unslop), CC BY 4.0 (keep this
 * credit in copies and adaptations), through two lists: the owner's condensed signs.md in hl-design and the full
 * upstream list in .claude/skills/unslop/references/signs.md. A rule reports a sign; it never judges taste.
 */

export const SIGNS = ["colour", "icons", "copy", "type", "spacing", "layout", "details", "visuals", "motion"] as const;
export type Sign = (typeof SIGNS)[number];

export type SlopRule = {
  id: string;
  sign: Sign;
  /** What this rule looks for, in a few words (shown with the fix). */
  fix: string;
  /** Applied to each line: a RegExp, or a function that returns true / the matched text when the line shows the sign. */
  test?: RegExp | ((line: string) => boolean | string | null);
  /** For signs that need the whole file (a count, or a CSS block): returns the 1-based lines to report. */
  scan?: (text: string, lines: string[]) => number[];
};

export type SlopFinding = { rule: string; sign: Sign; file: string; line: number; found: string; fix: string };

// ---- helpers ---------------------------------------------------------------------------------------------------

type RGB = [number, number, number];

/** The first strongly coloured value in a text (hex, rgb(), hsl()), as written; neutrals and near-black do not count. */
export function saturatedColour(text: string): string | null {
  for (const m of text.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3})\b|rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)|hsla?\(\s*[\d.]+(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/gi)) {
    if (m[1]) {
      const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1].slice(0, 6);
      if (strong([0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB)) return m[0];
    } else if (m[2]) {
      if (strong([Number(m[2]), Number(m[3]), Number(m[4])])) return m[0];
    } else if (Number(m[5]) > 35 && Number(m[6]) > 10 && Number(m[6]) < 90) return m[0];
  }
  return null;
}
const strong = ([r, g, b]: RGB): boolean => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max > 60 && (max - min) / max > 0.35;
};

/** CSS rule blocks of a text: selector, body, and the line the block opens on. */
function blocks(text: string): { selector: string; body: string; line: number }[] {
  const out: { selector: string; body: string; line: number }[] = [];
  for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const at = (m.index ?? 0) + m[1].length - m[1].trimStart().length;
    out.push({ selector: m[1].trim(), body: m[2], line: text.slice(0, at).split("\n").length });
  }
  return out;
}

const lineOfMatch = (text: string, re: RegExp): number[] => [...text.matchAll(re)].map((m) => text.slice(0, m.index ?? 0).split("\n").length);
const nth = (lines: number[], n: number): number[] => (lines.length > n ? [lines[0]] : []);

const onGrid = (px: number) => px === 0 || px % 4 === 0 || Math.abs(px) === 2;
const SPACING_DECL = /(?:^|[;{\s"'])(?:margin|padding|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?\s*:\s*([^;}"']+)/gi;
const TW_SPACING = "-?(?:m[trblxyse]?|p[trblxyse]?|gap(?:-[xy])?|space-[xy])";

const PILL = /\brounded-full\b|border-radius\s*:\s*(?:9{3,}|[5-9]\d{2}|\d{4,})px|rounded-\[9{3,}px\]/g;
const CENTRED = /text-align\s*:\s*center|\btext-center\b/g;

// ---- the rules -------------------------------------------------------------------------------------------------

export const RULES: SlopRule[] = [
  // colour
  {
    id: "gradient-hue", sign: "colour",
    fix: "Replace the hue gradient with one flat surface from the neutral ramp; put colour in one small accent.",
    test: (l) => {
      if (/\bbg-gradient-to-|\bbg-linear-to-|\b(?:from|via|to)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+/.test(l)) return true;
      const g = /(?:linear|radial|conic)-gradient\(([^;]*)/.exec(l);
      return g ? saturatedColour(g[1]) !== null : false;
    },
  },
  { id: "gradient-text", sign: "colour", fix: "Set the text in a solid text role; emphasis comes from size and weight 500 to 600, not a gradient.", test: /background-clip\s*:\s*text|\bbg-clip-text\b/ },
  {
    id: "coloured-glow", sign: "colour",
    fix: "Drop the coloured glow; use a hairline border (text colour at 6 to 10 % opacity) or a small neutral shadow.",
    test: (l) => {
      if (/\bshadow-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d+/.test(l)) return true;
      // only the shadow's own value counts: a coloured border on the same line is not a glow
      const values = [...l.matchAll(/(?:box|text)-shadow\s*:\s*([^;}]*)|drop-shadow\(((?:[^()]|\([^)]*\))*)\)|\bshadow-\[([^\]]*)\]/g)];
      return values.some((m) => saturatedColour(m[1] ?? m[2] ?? m[3] ?? "") !== null);
    },
  },
  // icons
  {
    id: "emoji", sign: "icons",
    fix: "Remove the emoji; use one line-icon set at one size (16 or 18 px, 1.5 stroke) or no icon.",
    test: /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2B55}]|&#x1f[0-9a-f]{3};|&#x2[67][0-9a-f]{2};|&#12\d{4};/iu,
  },
  {
    id: "mixed-icon-sets", sign: "icons",
    fix: "Use one icon set across the screen.",
    scan: (text) => {
      const sets = new Set([...text.matchAll(/lucide|heroicons|fontawesome|font-awesome|react-icons|material-icons|material-symbols|bootstrap-icons|feather-icons|phosphor|tabler/gi)].map((m) => m[0].toLowerCase().replace(/[- ]/g, "")));
      return sets.size > 1 ? lineOfMatch(text, /lucide|heroicons|fontawesome|font-awesome|react-icons|material-icons|material-symbols|bootstrap-icons|feather-icons|phosphor|tabler/gi).slice(0, 1) : [];
    },
  },
  // copy
  {
    id: "hype-words", sign: "copy",
    fix: "Say what it does for whom, in plain words; no supercharge, seamless, unlock, magic, revolutionize, game-changing or AI-powered.",
    test: /\b(?:supercharge[sd]?|seamless(?:ly)?|unlock(?:s|ed|ing)?|magic(?:al)?|revolutioni[sz](?:e[sd]?|ing)|game-?chang(?:er|ing)|ai-powered|next-gen(?:eration)?)\b/i,
  },
  {
    id: "exclamation", sign: "copy",
    fix: "End the sentence with a full stop or none; the interface does not shout.",
    test: (l) => !/^\s*(?:\/\/|\/\*|\*|<!--)/.test(l) && /[\p{L}\p{N}]!(?=\s|<|["'`]|$)/u.test(l.replace(/!important/gi, "")),
  },
  { id: "greeting-headline", sign: "copy", fix: "Open on the work, not a greeting: name the screen (Today, Projects) and show the state.", test: /\b(?:welcome back|good (?:morning|afternoon|evening)|hello,? [A-Z]\w+|hey there|hi there|hi,? [A-Z]\w+)\b/i },
  {
    id: "new-badge", sign: "copy",
    fix: "Remove the New, PRO or Beta badge and the sparkle; a badge appears only when it carries real state.",
    test: />\s*(?:New|NEW|PRO|Beta|BETA)\s*<|["'`]\s*(?:New|PRO|Beta)\s*["'`]|sparkle/i,
  },
  {
    id: "fake-claims", sign: "copy",
    fix: "Use real, checked numbers and names; no 'loved by 10,000+', '10x faster', [X], 123,456 or lorem ipsum.",
    test: /\b(?:loved|trusted) by [\d,]+\+?|\b\d+x faster\b|\[X\]|\b123,456\b|lorem ipsum|\b(?:John|Jane) Doe\b/i,
  },
  { id: "placeholder-search", sign: "copy", fix: "Name what the field searches (Search projects) instead of 'Search anything...'.", test: /search anything|search for anything/i },
  // type
  {
    id: "heavy-weight", sign: "type",
    fix: "Use weights 400 and 500 (600 at most) and let size and colour carry the hierarchy.",
    test: /font-weight\s*:\s*(?:[789]00|bold|bolder)\b|\bfont-(?:bold|extrabold|black)\b|\bfontWeight\s*:\s*["']?[789]00/i,
  },
  {
    id: "tracked-uppercase", sign: "type",
    fix: "Set labels in sentence case with no extra tracking.",
    scan: (text, lines) => [
      ...blocks(text).filter((b) => /text-transform\s*:\s*uppercase/.test(b.body) && /letter-spacing\s*:\s*(?:0?\.\d*[1-9]|[1-9])/.test(b.body)).map((b) => b.line),
      ...lines.flatMap((l, i) => (/\buppercase\b/.test(l) && /\btracking-(?:wide|wider|widest|\[)/.test(l) ? [i + 1] : [])),
    ],
  },
  { id: "negative-tracking", sign: "type", fix: "Leave letter-spacing at normal on small text; tighten only large display sizes, and only a little.", test: /letter-spacing\s*:\s*-|\btracking-(?:tight|tighter)\b|\btracking-\[-/ },
  { id: "italic-emphasis", sign: "type", fix: "Emphasise with weight 500 or a text role, not italics.", test: /font-style\s*:\s*italic|class="[^"]*\bitalic\b/ },
  // spacing
  {
    id: "off-grid-spacing", sign: "spacing",
    fix: "Use multiples of 4 px (2 only for a nudge inside a small control): 4, 8, 12, 16, 20, 24, 32.",
    test: (l) => {
      for (const d of l.matchAll(SPACING_DECL))
        for (const px of d[1].matchAll(/(-?\d*\.?\d+)px/g)) if (!onGrid(Number(px[1]))) return `${d[0].trim()}`;
      return false;
    },
  },
  {
    id: "off-grid-tailwind", sign: "spacing",
    fix: "Use a step of the 4 px scale (p-2, p-3, gap-4) instead of an arbitrary value or a half step.",
    test: (l) => {
      for (const m of l.matchAll(new RegExp(`(?<![\\w-])${TW_SPACING}-\\[(-?\\d*\\.?\\d+)px\\]`, "g"))) if (!onGrid(Number(m[1]))) return m[0];
      for (const m of l.matchAll(new RegExp(`(?<![\\w-])${TW_SPACING}-(\\d*\\.5)(?![\\w.-])`, "g"))) if (Number(m[1]) !== 0.5) return m[0];
      return false;
    },
  },
  // layout
  { id: "equal-card-row", sign: "layout", fix: "Give the cards unequal weight: one primary panel wider than the rest, sized to its content.", test: /grid-template-columns\s*:\s*repeat\(\s*[34]\s*,\s*(?:1fr|minmax\([^)]*\))\s*\)|\bgrid-cols-[34]\b/ },
  {
    id: "centred-everything", sign: "layout",
    fix: "Align text to the start; centre only a lone empty state or a single message.",
    scan: (text) => nth(lineOfMatch(text, CENTRED), 3),
  },
  {
    id: "narrow-centred-column", sign: "layout",
    fix: "An app screen uses the width: a sidebar plus a fluid content area, not one narrow centred column.",
    scan: (text, lines) => [
      ...blocks(text).filter((b) => /max-width\s*:\s*[4-7]\d\dpx/.test(b.body) && /margin[^;]*\bauto\b/.test(b.body)).map((b) => b.line),
      ...lines.flatMap((l, i) => (/\bmax-w-(?:xs|sm|md|lg|xl|2xl)\b/.test(l) && /\bmx-auto\b/.test(l) ? [i + 1] : [])),
    ],
  },
  // details
  {
    id: "pill-everything", sign: "details",
    fix: "Round controls and cards to the radius scale (8 to 16 px); keep a full pill for one or two chips.",
    scan: (text) => nth(lineOfMatch(text, PILL), 4),
  },
  // visuals
  {
    id: "glass", sign: "visuals",
    fix: "Use an opaque surface step instead of backdrop blur (unless the owner approved glass for this screen: allow it).",
    test: /backdrop-filter|\bbackdrop-blur/,
  },
  {
    id: "blob", sign: "visuals",
    fix: "Remove the blurred blob or orb behind content; a hero shows something true (a product preview).",
    test: /\bblur-(?:2xl|3xl)\b|filter\s*:\s*blur\(\s*(?:[4-9]\d|\d{3,})px|\b(?:blob|orb|nebula|aurora)\b/i,
  },
  // motion
  { id: "pulse", sign: "motion", fix: "Remove the pulse unless it marks something that is live right now.", test: /\banimate-pulse\b|animation(?:-name)?\s*:[^;]*\bpulse\b/ },
  { id: "ping", sign: "motion", fix: "Remove the ping ring; a static dot says live well enough.", test: /\banimate-ping\b|animation(?:-name)?\s*:[^;]*\bping\b/ },
  { id: "bounce", sign: "motion", fix: "Remove the bounce; motion is one fade-and-rise on load.", test: /\banimate-bounce\b|animation(?:-name)?\s*:[^;]*\bbounce\b/ },
  { id: "shimmer", sign: "motion", fix: "Replace the shimmer with a still placeholder.", test: /shimmer|skeleton-shine/i },
  { id: "transition-all", sign: "motion", fix: "Name the properties: transition: background-color 120ms ease, border-color 120ms ease.", test: /transition\s*:\s*all\b|transition-property\s*:\s*all\b|\btransition-all\b/ },
  {
    id: "hover-scale", sign: "motion",
    fix: "Show hover with a colour or border change, not a scale.",
    scan: (text, lines) => [
      ...blocks(text).filter((b) => /:hover/.test(b.selector) && /transform\s*:[^;]*scale/.test(b.body)).map((b) => b.line),
      ...lines.flatMap((l, i) => (/\bhover:(?:-?scale|-translate-y)/.test(l) ? [i + 1] : [])),
    ],
  },
  {
    id: "layout-animation", sign: "motion",
    fix: "Animate opacity and transform only; width, height, top, left and margin trigger layout.",
    test: /transition\s*:[^;{]*\b(?:width|height|top|left|right|bottom|margin|padding|inset)\b|\btransition-\[(?:width|height|top|left)|@keyframes\s+\w*(?:width|height|slide-in-left)/,
  },
  { id: "infinite-animation", sign: "motion", fix: "Loop only a real loading state; decoration does not repeat.", test: /animation(?:-iteration-count)?\s*:[^;]*\binfinite\b|\banimate-\[[^\]]*infinite/ },
  {
    id: "bouncy-easing", sign: "motion",
    fix: "Use one ease-out curve with no overshoot, e.g. cubic-bezier(0.2, 0, 0, 1).",
    test: (l) => {
      const m = /cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)/.exec(l);
      return m ? [Number(m[2]), Number(m[4])].some((y) => y < 0 || y > 1) : false;
    },
  },
  { id: "parallax", sign: "motion", fix: "Remove the parallax; the page scrolls as one surface.", test: /parallax/i },
];

// ---- applying them ---------------------------------------------------------------------------------------------

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/** Every finding of the given rules in one file's text, in line order. */
export function auditText(text: string, file: string, rules: SlopRule[] = RULES): SlopFinding[] {
  const lines = text.split(/\r?\n/);
  const out: SlopFinding[] = [];
  for (const rule of rules) {
    const at = new Set<number>();
    if (rule.test) {
      const t = rule.test;
      lines.forEach((l, i) => { if (typeof t === "function" ? t(l) : t.test(l)) at.add(i + 1); });
    }
    for (const n of rule.scan?.(text, lines) ?? []) at.add(n);
    for (const n of at) out.push({ rule: rule.id, sign: rule.sign, file, line: n, found: clip((lines[n - 1] ?? "").trim(), 120), fix: rule.fix });
  }
  return out.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
}

/** none: nothing found. light: 1 to 8 findings (keep the brand, fix what was found). heavy: more than 8 (all nine passes). */
export const LIGHT_MAX = 8;
export const verdictOf = (total: number): "none" | "light" | "heavy" => (total === 0 ? "none" : total <= LIGHT_MAX ? "light" : "heavy");
