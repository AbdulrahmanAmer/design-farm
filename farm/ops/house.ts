import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, join, resolve, sep } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { configInput, driftOf, farmFiles, houseOf, lookText, partsWith, projectInput, recordFile, recordOf, slugOf, TEMPLATE, versionOf, writeAt, type Record } from "../lib/house.ts";
import { loadRegistry } from "../lib/registry.ts";
import { startVersions } from "../lib/witness.ts";
import { comparedIn, countsOf, differenceOf, isTwin } from "../../houses/react-vite/house/maker/alike.ts";
import { readHouse, under, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { gate } from "../../houses/react-vite/house/maker/gate.ts";
import { make } from "../../houses/react-vite/house/maker/make.ts";
import { treeOf } from "../../houses/react-vite/house/maker/tree.ts";
import { seenIn, themesOf } from "../../houses/react-vite/house/maker/seen.ts";
import { unreadColours } from "../../houses/react-vite/house/maker/values.ts";
import { blobOf, historyOf } from "../../houses/react-vite/house/maker/versions.ts";

const FIRST = ["Page", "Card", "Button", "Badge", "Icon"];
const shownIn = (root: string, file: string): string => { const at = file.replaceAll("\\", "/"); const from = `${resolve(root).replaceAll("\\", "/")}/`; return at.startsWith(from) ? at.slice(from.length) : at; };

export const project = z.string().min(1).describe(projectInput);
export const config = z.string().min(1).optional().describe(configInput);

function wrap<T>(work: () => T): T {
  try { return work(); } catch (error) {
    if (error instanceof FarmError) throw error;
    throw new FarmError(`The house cannot be read: ${(error as Error).message}`, "Mend the file it names, then call again.");
  }
}

export function facts(root: string, placed: Placed) {
  const tree = treeOf(placed);
  const all = gate(placed, tree);
  const isOurs = recordOf(placed) !== null;
  const red = all.red.filter(({ kind }) => isOurs || kind !== "made");
  const { unseen } = all;
  const themes = themesOf(tree, placed.house.themes);
  const { looks, pairs } = comparedIn(tree);
  const alike = pairs.filter(({ isWithin }) => !isWithin);
  const colours = unreadColours(themes);
  const blind = { ...seenIn(tree).blind, colours, says: [...all.blind, ...(colours.length ? [`${colours.length} colour token(s) not readable, so not compared: ${colours.slice(0, 6).join(", ")}${colours.length > 6 ? ` and ${colours.length - 6} more` : ""}`] : [])] };
  const parts = tree.parts.map((part) => {
    const mine = red.filter(({ at }) => part.files.includes(at));
    const versions = historyOf(placed, part.name).versions;
    return {
      name: part.name, exports: part.exports, files: part.files, states: part.states !== null, inside: part.inside, on: part.on,
      naked: mine.filter(({ kind }) => kind === "naked").map(({ says }) => says),
      faults: mine.filter(({ kind }) => kind !== "naked").map(({ at, line, says }) => `${at}${line ? `:${line}` : ""} ${says}`),
      alike: alike.filter(({ one, two }) => one.part === part.name || two.part === part.name).length,
      version: versions.at(-1)?.n ?? 0, changed: versions.at(-1)?.at ?? null,
    };
  });
  const own = tree.pages.map(({ file }) => ({ file, look: red.filter(({ at, kind }) => at === file && (kind === "look" || kind === "copy")).length, naked: red.filter(({ at, kind }) => at === file && kind === "naked").length })).filter(({ look, naked }) => look + naked > 0);
  return { tree, red, unseen, looks, alike, within: pairs.filter(({ isWithin }) => isWithin), blind, counts: countsOf(looks, alike), parts, own, drift: placed.house.look || recordOf(placed) ? driftOf(root, placed) : [] };
}

const notSeen = ({ says }: { says: readonly string[] }): string => (says.length ? ` Not seen: ${says.join("; ")}.` : "");

export const house = defineOp({
  name: "house",
  title: "A project's house",
  description:
    "Reads the house of a project (house.json, docs/house.md): every part with its states, the pages it stands on, its version, what is naked (no style, no drawn state) and what its gate refuses; the look-alikes by number (how many looks its keys, fields, titles, sheets and chips have, and which are nearly the same, with the states in which they differ); what it could not see; the pages that style by themselves; and where the house and the farm have drifted. With part: that one in full. Writes nothing. Use farm_round_pick for which part to elevate first, farm_house_new when the project has no house.",
  kind: "read",
  jobs: [2, 8],
  input: z.strictObject({ project, config, part: z.string().min(1).optional().describe("One part in full"), limit: z.number().int().min(1).max(200).default(40).describe("Rows of each list"), offset: z.number().int().min(0).default(0).describe("Rows to skip") }),
  example: { project: "houses/example" },
  run({ project: at, config: file, part, limit, offset }, { root }) {
    return wrap(() => {
      const placed = houseOf(root, at, file);
      const all = facts(root, placed);
      if (part) {
        const one = all.parts.find(({ name, exports }) => name === part || exports.includes(part));
        if (!one) throw new FarmError(`${placed.house.name} has no part "${part}".`, `Parts: ${all.parts.map(({ name }) => name).join(", ")}.`);
        const alike = [...all.alike, ...all.within].filter(({ one: a, two: b }) => a.part === one.name || b.part === one.name).map(({ sort, one: a, two: b, share, differ, states, places }) => ({ sort, one: `${a.of} (${a.part})`, two: `${b.of} (${b.part})`, differs: `${Math.round(share * 100)} %`, differ, states, places }));
        return { summary: `${one.name}, version ${one.version}: ${one.states ? "has states" : "no states"}, stands on ${one.on.length} page(s), ${one.naked.length + one.faults.length} fault(s), ${alike.length} look-alike(s).${notSeen(all.blind)}`, data: { ...one, look_alikes: alike.slice(0, limit), not_seen: all.blind.says }, next: [`farm_round_try: a candidate for ${one.name}`] };
      }
      const naked = all.parts.filter((one) => one.naked.length || !one.states).length;
      const rows = all.parts.slice(offset, offset + limit).map(({ name, states, on, naked: bare, faults, alike, version }) => ({ name, states, pages: on.length, naked: bare.length, faults: faults.length, alike, version }));
      return {
        summary: `${placed.house.name}: ${all.parts.length} parts, ${naked} naked, ${all.alike.length} look-alike pair(s), ${all.own.length} of ${all.tree.pages.length} page file(s) style by themselves, gate ${all.red.length ? `${all.red.length} red` : "green"}${all.drift.length ? `, ${all.drift.length} file(s) apart from the farm` : ""}.${notSeen(all.blind)}`,
        data: {
          root: placed.root.replaceAll("\\", "/"), parts: rows, total: all.parts.length, has_more: offset + rows.length < all.parts.length, counts: all.counts,
          alike: all.alike.slice(0, limit).map((pair) => ({ sort: pair.sort, one: `${pair.one.of} (${pair.one.part})`, two: `${pair.two.of} (${pair.two.part})`, differs: isTwin(pair) ? "0 %" : `${Math.round(pair.share * 100)} %${pair.states.length ? ` at rest; ${pair.states.map(({ state }) => state || "beside the look").join(", ")} too` : ""}`, difference: differenceOf(pair) })),
          alike_inside_a_part: all.within.length, not_seen: all.blind.says,
          pages: all.own.sort((a, b) => b.look - a.look).slice(0, limit), red: all.red.slice(0, limit), drift: all.drift, never_seen: all.unseen,
        },
        next: ["farm_round_pick: which part deserves a round first", ...(all.drift.length ? ["farm_house_sync: take what the farm has newer"] : [])],
      };
    });
  },
});

export const houseNew = defineOp({
  name: "house_new",
  title: "Give a new project its house",
  description:
    "Makes a new project with its house in an empty or new folder: house.json, the maker and its gate, the stage, words, the look of a farm recipe as house/tokens/look.css, the first parts from the farm's components (Page, Card, Button, Badge, Icon and what they hold; more with parts), and two pages that only take from the house. React and Vite. From then on the parts belong to the house: the farm keeps no second version. A folder that holds anything is refused; an app that already stands gets its house by writing house.json (docs/house.md).",
  kind: "write",
  jobs: [2, 6, 8],
  input: z.strictObject({
    dir: z.string().min(1).describe("The new project's folder, absolute or relative to the farm"),
    name: z.string().min(1).describe("The project, in words"),
    recipe: z.string().min(1).describe("The farm recipe whose look the house takes"),
    dark: z.string().min(1).optional().describe("The recipe for the dark theme"),
    parts: z.array(z.string().min(1)).optional().describe("More components of the farm to start with"),
    langs: z.array(z.string().regex(/^[a-z]{2}$/)).min(1).default(["en"]).describe("Languages, the first is the one words start in"),
  }),
  example: { dir: "houses/example-new", name: "Example app", recipe: "quiet-ink" },
  run({ dir, name, recipe, dark, parts, langs }, { root }) {
    const at = resolve(root, dir);
    if (existsSync(at) && readdirSync(at).some((one) => one !== ".git" && one !== "node_modules")) throw new FarmError(`${dir} is not empty.`, "Give a new folder. For an app that already stands, write house.json beside its package.json (docs/house.md).");
    const { recipes } = loadRegistry(root);
    for (const one of [recipe, dark]) if (one && !recipes[one]) throw new FarmError(`No recipe "${one}".`, `Recipes: ${Object.keys(recipes).join(", ")}.`);
    const taken = partsWith(root, [...FIRST, ...(parts ?? [])]);
    const written: string[] = [];
    const put = (file: string, text: string) => written.push(writeAt(at, file, text));
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "app";
    const look = { recipe, ...(dark ? { dark } : {}), file: "house/tokens/look.css" };
    for (const file of [...readdirSync(TEMPLATE).filter((one) => one.includes(".")), ...under(join(TEMPLATE, "house"), () => true).map((one) => `house/${one}`), ...under(join(TEMPLATE, "src"), () => true).map((one) => `src/${one}`)]) {
      const text = readFileSync(join(TEMPLATE, file), "utf8").replaceAll("\r\n", "\n");
      if (file === "house.json") put(file, `${JSON.stringify({ ...JSON.parse(text) as object, name, themes: dark ? ["light", "dark"] : ["light"], langs, look }, null, 2)}\n`);
      else if (file === "package.json") put(file, text.replace('"new-project"', JSON.stringify(slug)));
      else if (file.startsWith("house/words/")) put(file, `${JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(text) as { [key: string]: { en: string } }).map(([key, { en }]) => [key, Object.fromEntries(langs.map((lang) => [lang, en]))])), null, 2)}\n`);
      else put(file, file === "index.html" ? text.replace("New project", name) : text);
    }
    put(look.file, lookText(root, look));
    for (const part of taken) for (const [file, text] of part.files) put(`house/parts/${part.name}/${file}`, text);
    const placed = readHouse(join(at, "house.json"));
    const record: Record = { farm: versionOf(), look: { recipe, ...(dark ? { dark } : {}) }, files: Object.fromEntries(farmFiles(placed).map(([, to]) => [to, blobOf(join(at, to))])), parts: Object.fromEntries(taken.map((part) => [part.name, part.component])) };
    put("house/farm.json", `${JSON.stringify(record, null, 2)}\n`);
    written.push(...startVersions(placed, `the farm ${versionOf()}`, "as it came from the farm"));
    written.push(...make(placed).map((file) => join(at, file)));
    const { red } = gate(placed);
    const isOutside = isAbsolute(dir) && !shownIn(root, at).startsWith(dir);
    return {
      summary: `${name} stands in ${dir}: ${taken.length} parts (${taken.map((part) => part.name).join(", ")}), look ${recipe}${dark ? ` with ${dark}` : ""}, gate ${red.length ? `${red.length} red` : "green"}.`,
      data: { dir: at.replaceAll("\\", "/"), parts: taken.map((part) => part.name), red, outside_farm: isOutside, langs_to_translate: langs.slice(1) },
      changed: written.map((file) => shownIn(root, file)),
      next: [`npm install in ${basename(at)}, then npm run build and npm run stage`, "Words of a page go into house/words, a look into a part; farm_house_part brings another component"],
    };
  },
});

export const housePart = defineOp({
  name: "house_part",
  title: "Bring a component into a house",
  description:
    "Brings one component of the farm (and the ones it holds) into a project's house as the first draft of a part: its code, its sheet and its states, in the house's form. From then on it belongs to the house; the farm never compares or renews it. Refused when the house has a part of that name or one that gives the same export. The answer lists what the gate still refuses in it; it is a part nobody has seen until a round. Use farm_round_try to change a part that is there.",
  kind: "write",
  jobs: [2, 8],
  input: z.strictObject({ project, component: z.string().min(1).describe("The farm's component, e.g. TextField") }),
  example: { project: "houses/example", component: "TextField" },
  run({ project: at, component }, { root }) {
    return wrap(() => {
      const placed = houseOf(root, at);
      const folder = placed.house.parts[0];
      const have = treeOf(placed).parts;
      const taken = partsWith(root, [component]);
      const main = taken.find((part) => part.component.toLowerCase() === component.toLowerCase()) ?? taken.at(-1)!;
      const there = have.find(({ name, exports }) => name === main.name || exports.some((one) => one.toLowerCase() === component.toLowerCase()));
      if (there) throw new FarmError(`The house has ${there.name} already (${there.files[0]}).`, `One part, one place: farm_round_try with piece ${there.name} makes a candidate for it.`);
      const fresh = taken.filter((part) => !have.some(({ name }) => name === part.name));
      const written = fresh.flatMap((part) => part.files.map(([file, text]) => writeAt(placed.root, `${folder}/${part.name}/${file}`, text)));
      const record = recordOf(placed);
      if (record) {
        for (const part of fresh) record.parts[part.name] = part.component;
        writeFileSync(recordFile(placed), `${JSON.stringify(record, null, 2)}\n`);
        written.push(recordFile(placed).replaceAll("\\", "/"));
      }
      written.push(...make(placed).map((file) => join(placed.root, file)));
      const red = gate(placed).red.filter(({ at: file }) => fresh.some((part) => file.startsWith(`${folder}/${part.name}/`)));
      return { summary: `${fresh.map(({ name }) => name).join(", ")} now belong(s) to ${placed.house.name}${red.length ? `; its gate still refuses ${red.length} thing(s) in it` : ""}.`, data: { parts: fresh.map(({ name }) => name), red }, changed: written.map((file) => shownIn(root, file)), next: [...(red.length ? ["Settle what the gate refuses, in the part itself"] : []), "farm_round_check: look at it in every state before a page takes it"] };
    });
  },
});

export const houseSync = defineOp({
  name: "house_sync",
  title: "What the farm has newer for a house",
  description:
    "Compares what a house took from the farm (the look file, the maker with its gate, the stage) with the farm of today and says for each file which side moved. With check only that. Without: it renews the maker, the stage and the helpers the house has not changed. A look is never overwritten: a new look is a style, so it goes through a round (farm_round_try with piece style-look and recipe), and a human picks it. Parts are the house's own and are never compared.",
  kind: "write",
  overwrites: true,
  jobs: [6, 8],
  input: z.strictObject({ project, check: z.boolean().default(false).describe("Only say what has drifted") }),
  example: { project: "houses/example", check: true },
  run({ project: at, check }, { root }) {
    return wrap(() => {
      const placed = houseOf(root, at);
      const drift = driftOf(root, placed);
      const looks = drift.filter(({ file }) => file === placed.house.look?.file);
      const renew = drift.filter(({ by, file }) => by === "farm" && !looks.some((one) => one.file === file));
      const kept = drift.filter((one) => !renew.includes(one) && !looks.includes(one));
      const next = looks.length ? [`farm_round_try: piece style-look, recipe ${placed.house.look!.recipe}: the look goes to a human as a candidate`] : [];
      const says = drift.map(({ file, says: what }) => `${file} ${what}`).join("; ");
      if (check || !renew.length) return { summary: drift.length ? `${drift.length} file(s) have drifted: ${says}.` : `${placed.house.name} and the farm agree.`, data: { drift }, changed: [], next };
      const record = recordOf(placed)!;
      const from = new Map(farmFiles(placed).map(([source, to]) => [to, source]));
      const written = renew.map(({ file }) => {
        const to = writeAt(placed.root, file, readFileSync(join(TEMPLATE, from.get(file)!), "utf8").replaceAll("\r\n", "\n"));
        (record.files as { [file: string]: string })[file] = blobOf(to);
        return to;
      });
      writeFileSync(recordFile(placed), `${JSON.stringify({ ...record, farm: versionOf() }, null, 2)}\n`);
      return { summary: `Renewed ${renew.length} file(s) from the farm ${versionOf()}${kept.length ? `; ${kept.length} changed in the house stay as they are` : ""}.`, data: { renewed: renew.map(({ file }) => file), kept }, changed: [...written, recordFile(placed)].map((file) => shownIn(root, file)), next: ["npm run gate in the project", ...next] };
    });
  },
});

export const houseReport = defineOp({
  name: "house_report",
  title: "The house in one minute",
  description:
    "One report a person reads in a minute: parts, naked ones, look-alikes by number (how many looks the keys, fields, titles, sheets and chips have), how many different sizes, weights, corners, colours and shadows are in use and how many are no token, the pages with a look of their own, where a round pays first, what it could not see (class lists no named sheet explains, lists put together at run time, unreadable colours), and, measured on the real parts in a real browser in every theme and language at 390 and 1440, contrast, touch size, cut-off text and corners. Reads the project only; it builds a copy. measure false leaves the browser out. Writes report.md where out says.",
  kind: "write",
  overwrites: true,
  jobs: [7, 8],
  input: z.strictObject({ project, config, measure: z.boolean().default(true).describe("Measure the parts in a browser"), out: z.string().min(1).optional().describe("The .md file to write; shots/house/<project>.md in the farm when left out") }),
  example: { project: "houses/example", measure: false },
  async run({ project: at, config: file, measure, out }, { root }) {
    const placed = houseOf(root, at, file);
    const { reportText, slopOf, soresOn, valuesInUse } = await import("../lib/report.ts");
    const { picks } = await import("./round.ts");
    const all = facts(root, placed);
    const canMeasure = measure && placed.house.stage !== undefined && all.parts.some(({ states }) => states);
    const sores = canMeasure ? await soresOn(root, placed, all.tree, [390, 1440]) : null;
    const text = reportText(placed, all, { uses: valuesInUse(all.tree, placed.house.themes[0]), slop: slopOf(all.tree), sores, first: picks(root, placed, all) });
    const to = resolve(root, out ?? `shots/house/${slugOf(placed)}.md`);
    if (!to.endsWith(".md")) throw new FarmError(`${out} is no .md file.`, "The report is a text a person reads: end the name in .md.");
    if (to.toLowerCase().startsWith(`${placed.root}${sep}`.toLowerCase())) throw new FarmError("The report does not belong into the project.", "Give a place beside it, or leave out away.");
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, text);
    return { summary: `${text.split("\n").find((line) => line.startsWith("**"))!.replaceAll("**", "")} ${sores ? `${sores.reduce((sum, { count }) => sum + count, 0)} finding(s) in the browser.` : "Not measured in a browser."}${notSeen(all.blind)}`, data: { report: shownIn(root, to), counts: all.counts, not_seen: all.blind.says, sores: sores?.slice(0, 40) ?? null, measured: sores !== null }, changed: [shownIn(root, to)], next: [...(all.blind.unexplained ? ["Build the project once and name its finished style sheet as classes in house.json (docs/house.md), then farm_house_report again"] : []), "farm_round_try: a candidate for the first part it names"] };
  },
});

export const houseOps: Op[] = [house, houseNew, housePart, houseSync, houseReport];
