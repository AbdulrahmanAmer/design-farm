import postcss from "postcss";
import { shoot } from "./browser.ts";
import { analyse, SOFT, type PageMap } from "./details-checks.ts";
import { detailsProbe } from "./details-probe.ts";
import { PLAIN } from "./round.ts";
import { auditText } from "./slop.ts";
import { onStage } from "./stage.ts";
import { habitsWorn, type Habit } from "./worn.ts";
import type { facts } from "../ops/house.ts";
import type { Placed } from "../../houses/react-vite/house/maker/config.ts";
import { blockOf, classesIn, wears } from "../../houses/react-vite/house/maker/rules.ts";
import type { Tree } from "../../houses/react-vite/house/maker/tree.ts";
import { colourOf, isColour } from "../../houses/react-vite/house/maker/colour.ts";
import { differenceOf, isTwin, type Alike } from "../../houses/react-vite/house/maker/alike.ts";
import { themesOf, usedIn } from "../../houses/react-vite/house/maker/seen.ts";
import { workedOut } from "../../houses/react-vite/house/maker/values.ts";

type Facts = ReturnType<typeof facts>;
export interface InUse { what: string; places: number; values: number; bare: number; unread: number }
const KINDS: readonly [string, RegExp][] = [["text sizes", /^font-size$/], ["weights", /^font-weight$/], ["corners", /^border(?:-\w+)*-radius$/], ["colours", /^(?:color|background(?:-color)?|border(?:-\w+)*-color|fill|stroke)$/], ["shadows", /^box-shadow$/], ["times", /^(?:transition|animation)(?:-duration)?$/]];

export function valuesInUse(tree: Tree, theme: string): InUse[] {
  const values = themesOf(tree, [theme])[theme];
  const lines: { prop: string; value: string; isBare: boolean }[] = [];
  const put = (prop: string, value: string, isBare: boolean) => { if (!prop.startsWith("--") && !/^(?:inherit|none|0|transparent|currentcolor|unset|initial)$/i.test(value)) lines.push({ prop, value, isBare }); };
  const names = new Set(tree.tokens.map(({ file }) => file));
  for (const { text } of [...tree.parts.flatMap(({ sheets }) => sheets), ...tree.loose.filter(({ file }) => !names.has(file))]) postcss.parse(text).walkDecls(({ prop, value }) => put(prop, value, !value.includes("var(")));
  for (const { prop, value, isBare } of usedIn(tree, values)) put(prop, colourOf(value)?.alpha === 0 ? "transparent" : value, isBare);
  return KINDS.map(([what, fits]) => {
    const mine = lines.filter(({ prop }) => fits.test(prop));
    const seen = new Set(mine.map(({ value }) => workedOut(value, values)));
    return { what, places: mine.length, values: seen.size, bare: new Set(mine.filter(({ isBare }) => isBare).map(({ value }) => value)).size, unread: what === "colours" ? [...seen].filter((value) => isColour(value) && colourOf(value) === null).length : 0 };
  });
}

export interface Sore { part: string; check: string; count: number }
export async function soresOn(root: string, placed: Placed, tree: Tree, widths: readonly number[]): Promise<Sore[]> {
  const looks = placed.house.themes.flatMap((theme) => placed.house.langs.flatMap((lang) => widths.map((width) => ({ theme, lang, width }))));
  const done = await onStage(root, placed, {}, (address) => shoot(looks.map(({ theme, lang, width }) => ({ url: address({ theme, lang }), width, height: 844, out: "", noImage: true, probe: detailsProbe() })), { root }));
  const seen = new Map<string, Set<string>>();
  done.forEach(({ probe }, at) => {
    for (const finding of analyse(looks[at].width, probe as PageMap)) {
      if (finding.severity === "unknown" || SOFT.has(finding.check) || ["row-lock", "rhythm", "near-miss"].includes(finding.check)) continue;
      const names = classesIn(finding.selector.split(" / ")[0]).reverse();
      const part = names.map((name) => tree.parts.find(({ worn }) => wears(worn, name) || [...worn.exact].some((one) => blockOf(one) === blockOf(name)))?.name).find(Boolean) ?? "the stage";
      const key = `${part}|${finding.check}`;
      seen.set(key, (seen.get(key) ?? new Set()).add(`${finding.selector} ${String(finding.text ?? "")}`));
    }
  });
  return [...seen].map(([key, all]) => { const [part, check] = key.split("|"); return { part, check, count: all.size }; }).filter(({ part }) => part !== "the stage").sort((a, b) => b.count - a.count);
}

export const slopOf = (tree: Tree): Habit[] => [...tree.parts.flatMap(({ sheets }) => sheets), ...tree.loose].flatMap(({ file, text }) => auditText(text, file).map(({ line, found, rule }) => ({ file, line, found, rule }))).concat(habitsWorn(tree, tree.parts.map(({ name }) => name)));

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? "" : "s"}`;
const SORTS: Readonly<Record<string, string>> = { key: "keys", field: "fields", title: "titles", sheet: "sheets", chip: "chips" };
const ROWS = 20;

export function reportText(placed: Placed, all: Facts, more: { uses: InUse[]; slop: ReturnType<typeof slopOf>; sores: Sore[] | null; first: { piece: string; why: string[] }[] }): string {
  const bare = all.parts.filter(({ naked }) => naked.some((says) => /no style|no rule/.test(says))).length;
  const undrawn = all.parts.filter(({ states, naked }) => !states || naked.some((says) => says.includes("no drawn state"))).length;
  const twins = all.alike.filter(isTwin);
  const { blind } = all;
  const listed = all.looks.filter(({ isListed }) => isListed);
  const placeOf = ({ of, part, line }: Alike["one"]) => `\`${of}\` (${part}${of.startsWith(".") ? "" : `:${line}`})`;
  const pairLine = (pair: Alike) => `- ${placeOf(pair.one)} and ${placeOf(pair.two)}: ${differenceOf(pair)}${pair.places > 2 ? `, ${pair.places} places` : ""}`;
  const red = all.red.reduce((sum, { kind }) => sum.set(kind, (sum.get(kind) ?? 0) + 1), new Map<string, number>());
  const sore = (name: string) => more.sores?.filter(({ part }) => part === name).map(({ check, count }) => `${count} ${PLAIN[check] ?? check}`).join(", ") || "";
  const rows = [...all.parts].sort((a, b) => b.naked.length + b.alike * 2 + b.faults.length - (a.naked.length + a.alike * 2 + a.faults.length));
  return [
    `# ${placed.house.name}: the house in one minute`, "",
    `Read ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC from ${placed.root.replaceAll("\\", "/")}, nothing there was written.`, "",
    `**${plural(all.parts.length, "part")}, ${bare} without style, ${undrawn} without a drawn state, ${plural(all.alike.length, "look-alike pair")} (${twins.length} without any difference), ${all.own.filter(({ look }) => look).length} of ${plural(all.tree.pages.length, "page file")} with a look of their own${blind.unexplained ? `, ${plural(blind.unexplained, "class list")} that no named sheet explains` : ""}${blind.unread.length ? `, ${plural(blind.unread.length, "class list")} not readable` : ""}.** Gate by the farm's rules: ${all.red.length ? [...red].map(([kind, count]) => `${count} ${kind}`).join(", ") : "green"}.`, "",
    ...(blind.says.length ? ["## What this report could not see", "", ...blind.says.map((says) => `- ${says}`), ""] : []),
    "| Sort | Parts that draw one | Different looks | Nearly the same |", "|---|---|---|---|",
    ...all.counts.map(({ sort, parts, looks, alike }) => `| ${SORTS[sort]} | ${parts} | ${looks} | ${alike} |`), "",
    ...(listed.length ? [`Read from ${plural(blind.lists, "class list")}: ${plural(listed.length, "look")} in ${plural(listed.reduce((sum, { places }) => sum + places.length, 0), "place")}${blind.handed ? `; ${blind.handed} of the lists also take a class from whoever uses the part` : ""}.`, ""] : []),
    "| Value | Places | Different values | Of them bare, no token |", "|---|---|---|---|",
    ...more.uses.map(({ what, places, values, bare }) => `| ${what} | ${places} | ${values} | ${bare} |`), "",
    ...more.uses.filter(({ unread }) => unread).map(({ what, unread }) => `Of the ${what}, ${unread} not readable.`), "",
    ...(all.alike.length ? ["## Nearly the same", "", ...all.alike.slice(0, 8).map(pairLine), ...(all.alike.length > 8 ? [`- and ${all.alike.length - 8} more`] : []), ""] : []),
    ...(all.within.length ? ["## Nearly the same inside one part", "", "A finding, no fault: the gate does not refuse it.", "", ...all.within.slice(0, 8).map(pairLine), ...(all.within.length > 8 ? [`- and ${all.within.length - 8} more`] : []), ""] : []),
    ...(all.red.some(({ kind }) => kind === "alike") ? ["## Values too near each other", "", ...all.red.filter(({ kind, line }) => kind === "alike" && line === undefined).slice(0, 8).map(({ says }) => `- ${says}`), ""] : []),
    "## A round pays first here", "", ...more.first.slice(0, 3).map(({ piece, why }, at) => `${at + 1}. ${piece}: ${why.join(", ")}`), "",
    `## Parts${all.parts.length > ROWS ? `, the ${ROWS} with most to do` : ""}`, "",
    `| Part | Version | States | Pages | Naked | Look-alikes | Refused | ${more.sores ? "In the browser" : "In the browser (not measured)"} |`, "|---|---|---|---|---|---|---|---|",
    ...rows.slice(0, ROWS).map((part) => `| ${part.name} | ${part.version || "none"} | ${part.states ? "yes" : "no"} | ${part.on.length} | ${part.naked.length} | ${part.alike} | ${part.faults.length} | ${sore(part.name)} |`), "",
    ...(all.own.some(({ look }) => look) ? ["## Pages with a look of their own", "", ...all.own.filter(({ look }) => look).sort((a, b) => b.look - a.look).slice(0, 8).map(({ file, look }) => `- ${file}: ${look}`), ""] : []),
    `Habits of machine design in its sheets${listed.length ? " and class lists" : ""}: ${more.slop.length}${more.slop.length ? ` (${[...new Set(more.slop.map(({ rule }) => rule))].slice(0, 6).join(", ")})` : ""}${blind.unexplained ? ", the unexplained class lists not looked at" : ""}.${all.drift.length ? ` Apart from the farm: ${all.drift.map(({ file }) => file).join(", ")}.` : ""}`, "",
  ].filter((line, at, lines) => !(line === "" && lines[at - 1] === "")).join("\n");
}
