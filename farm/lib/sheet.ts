import { basename, posix } from "node:path";
import type { Placed } from "../../houses/react-vite/house/maker/config.ts";
import { numbersOf, PLAIN, type Round, type Shown } from "./round.ts";

const esc = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const urlOf = (root: string, file: string): string => `file:///${posix.join(root.replaceAll("\\", "/"), file)}`;

export function inWords({ numbers, unchecked = [] }: Shown): string {
  const found = Object.entries(numbers).filter(([check, count]) => count > 0 && PLAIN[check]).map(([check, count]) => `${count} ${PLAIN[check]}`);
  return `${found.length ? found.join(", ") : "nothing to complain about"}${unchecked.length ? `; not checked, ${unchecked.join("; ")}` : ""}`;
}

const STYLE = `
* { box-sizing: border-box; margin: 0; }
body { width: 1080px; padding: 40px; background: #f3f4f2; color: #1d2421; font: 24px/1.4 "Segoe UI", system-ui, sans-serif; }
h1 { font-size: 44px; font-weight: 600; line-height: 1.2; }
h2 { font-size: 56px; font-weight: 600; line-height: 1.1; }
.ask { margin-top: 8px; color: #56615c; }
.one { margin-top: 32px; padding: 24px; border-radius: 20px; background: #ffffff; }
.one > p { margin-top: 4px; color: #56615c; }
.pair { display: flex; gap: 16px; align-items: flex-start; margin-top: 16px; }
.pair > * { flex: 1 1 0; min-width: 0; }
.pair img, .wide { display: block; width: 100%; border-radius: 12px; }
.wide { margin-top: 16px; }
.pair .page { aspect-ratio: 390 / 560; object-fit: cover; object-position: top; }
.small { margin-top: 16px; font-size: 20px; color: #56615c; }
`;

export function sheetPage(root: string, placed: Placed, round: Round): string {
  const [theme, dark] = placed.house.themes;
  const [lang] = placed.house.langs;
  const numbers = numbersOf(round);
  const seen = [{ name: "Today", says: "", shown: round.now! }, ...round.candidates.filter(({ shown }) => shown?.ok).map(({ id, says, shown }) => ({ name: String(numbers.get(id)), says, shown: shown! }))];
  const image = (file: string | undefined, kind = "") => (file ? `<img${kind ? ` class="${kind}"` : ""} src="${esc(urlOf(root, file))}" alt="">` : "");
  const block = ({ name, says, shown }: (typeof seen)[number]) => {
    const page = Object.entries(shown.pages).find(([key]) => key.endsWith(`|${theme}|390`))?.[1];
    return `<section class="one"><h2>${esc(name)}</h2>${says ? `<p>${esc(says)}</p>` : ""}
<div class="pair">${image(shown.pictures[`${theme}-${lang}-390`])}${image(dark ? shown.pictures[`${dark}-${lang}-390`] : undefined)}${image(page, "page")}</div>
<p class="small">${esc(inWords(shown))}</p></section>`;
  };
  const red = round.candidates.filter(({ shown }) => shown && !shown.ok).map(({ id }) => id.toUpperCase());
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(basename(round.piece))}</title><style>${STYLE}</style></head><body>
<h1>${esc(round.piece.replace(/^style-/, "the style "))}, round ${round.n}</h1>
<p class="ask">${esc(placed.house.name)}. Say which: ${seen.slice(1).map(({ name }) => name).join(", ") || "none got through"}, keep today's, or not yet?</p>
${seen.map(block).join("\n")}
${red.length ? `<p class="small">Sorted out by the numbers, not shown: ${esc(red.join(", "))}.</p>` : ""}
</body></html>`;
}
