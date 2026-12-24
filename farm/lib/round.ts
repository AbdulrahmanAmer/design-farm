import postcss from "postcss";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { FarmError } from "../ops.ts";
import { buildApart, bytesOf, clear, copyOf, fromGit, isInGit, mustDraw, NAMES_PAGE, serveFolder, typesOf, undrawnText, wearDrawn, type Bytes } from "./bench.ts";
import { shoot, type Shot } from "./browser.ts";
import { analyse, CHECKS, SOFT, type CheckName, type PageMap } from "./details-checks.ts";
import { detailsProbe } from "./details-probe.ts";
import { lookText, recordFile, recordOf, slugOf, versionOf } from "./house.ts";
import { namesChoice } from "./answer.ts";
import { whereHeSaid } from "./owner.ts";
import { sheetPage } from "./sheet.ts";
import { auditText } from "./slop.ts";
import { blindIn, classMoves, habitsWorn } from "./worn.ts";
import { knowKeys, noStandIn, now, saveHistory, startVersion, witnessed, writeJson } from "./witness.ts";
import { under, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { alikeFaults, treeFaults } from "../../houses/react-vite/house/maker/gate.ts";
import { make } from "../../houses/react-vite/house/maker/make.ts";
import { treeOf } from "../../houses/react-vite/house/maker/tree.ts";
import { themesIn, workedOut, type Values } from "../../houses/react-vite/house/maker/values.ts";
import { blobOf, filesOf, historyOf, isGenuine, keysOf, piecesOf, ROUNDS, sameFiles, type Approval, type Asked, type Files, type Loser, type Piece, type Version } from "../../houses/react-vite/house/maker/versions.ts";

export interface Shown { ok: boolean; why: string[]; numbers: { [check: string]: number }; pictures: { [look: string]: string }; pages: { [page: string]: string }; files: Files; unchecked?: string[] }
export interface Candidate { id: string; by: string; says: string; at: string; look?: { recipe: string; dark?: string }; shown?: Shown }
export interface Round { piece: string; n: number; why: string; opened: string; today: Files; candidates: Candidate[]; now?: Shown; checked?: string; sheet?: string; waits: { words: string; at: string; approval: Approval }[] }

const isId = /^[a-z][a-z0-9-]*$/;
export const roundsDir = ({ root, house }: Placed): string => join(root, house.house, ROUNDS);
const roundFile = (placed: Placed, { piece, n }: { piece: string; n: number }): string => join(roundsDir(placed), piece, String(n), "round.json");
export const candidateDir = (placed: Placed, { piece, n }: { piece: string; n: number }, id: string): string => join(roundsDir(placed), piece, String(n), id);
export const saveRound = (placed: Placed, round: Round): string => writeJson(roundFile(placed, round), round);

export function openRound(placed: Placed, piece: string): Round | null {
  const at = join(roundsDir(placed), piece);
  if (!existsSync(at)) return null;
  const n = Math.max(0, ...readdirSync(at).map(Number).filter(Number.isInteger));
  const file = join(at, String(n), "round.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as Round : null;
}

export function pieceOf(placed: Placed, id: string): Piece {
  const all = piecesOf(placed);
  const asked = id.toLowerCase();
  const found = all.find((piece) => piece.id === asked);
  if (!found) throw new FarmError(`${placed.house.name} has no piece "${id}".`, `Pieces: ${all.map((piece) => piece.id).join(", ")}.`);
  return found;
}

const nextNumber = (placed: Placed, id: string): number => {
  const { versions, kept } = historyOf(placed, id);
  return 1 + Math.max(0, ...versions.map(({ round }) => round ?? 0), ...kept.map(({ round }) => round));
};

export const losersOf = (placed: Placed, id: string): Loser[] => { const { versions, kept } = historyOf(placed, id); return [...versions.flatMap(({ losers }) => losers ?? []), ...kept.flatMap(({ losers }) => losers)]; };
export const filesIn = (dir: string): Files => Object.fromEntries(under(dir, () => true).sort().map((file) => [file, blobOf(join(dir, file))]));

export function mustBeLast(placed: Placed, piece: Piece): void {
  const last = historyOf(placed, piece.id).versions.at(-1);
  if (last && !sameFiles(last.files, filesOf(placed, piece))) throw new FarmError(`${piece.id} was changed by hand since version ${last.n}.`, "Take the change back, or, when it alters no picture, call farm_round_same. A changed look is a candidate, not an edit of the part.");
}

export function tryCandidate(root: string, placed: Placed, id: string, asked: { id: string; by: string; says: string; from?: string; recipe?: string; dark?: string; why?: string }): { round: Round; dir: string; written: string[]; isNew: boolean } {
  const piece = pieceOf(placed, id);
  if (!isId.test(asked.id) || asked.id === "today") throw new FarmError(`"${asked.id}" is no name for a candidate.`, "Use a short word, e.g. a or calm.");
  mustBeLast(placed, piece);
  const written = startVersion(placed, piece, "whoever made it before", "as it was found");
  const round: Round = openRound(placed, piece.id) ?? { piece: piece.id, n: nextNumber(placed, piece.id), why: asked.why ?? "", opened: now(), today: filesOf(placed, piece), candidates: [], waits: [] };
  const dir = candidateDir(placed, round, asked.id);
  const isNew = !existsSync(dir);
  if (asked.recipe) {
    if (placed.house.look?.file !== piece.files[0]) throw new FarmError(`${piece.id} is not the look the house takes from the farm.`, `A recipe is a candidate for ${placed.house.look ? `style-${posix.basename(placed.house.look.file, ".css")}` : "a house whose house.json has a look"}.`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, posix.basename(piece.files[0])), lookText(root, { recipe: asked.recipe, dark: asked.dark }));
  } else if (asked.from) {
    const from = resolve(root, asked.from);
    if (!existsSync(from)) throw new FarmError(`${asked.from} does not exist.`, "Give the folder that holds the candidate's files.");
    rmSync(dir, { recursive: true, force: true });
    for (const file of under(from, () => true)) { mkdirSync(dirname(join(dir, file)), { recursive: true }); copyFileSync(join(from, file), join(dir, file)); }
  } else if (isNew) for (const file of piece.files) { const to = join(dir, posix.relative(piece.folder, file)); mkdirSync(dirname(to), { recursive: true }); copyFileSync(join(placed.root, file), to); }
  const look = asked.recipe ? { look: { recipe: asked.recipe, ...(asked.dark ? { dark: asked.dark } : {}) } } : {};
  round.candidates = [...round.candidates.filter((one) => one.id !== asked.id), { id: asked.id, by: asked.by, says: asked.says, at: now(), ...look }];
  delete round.checked;
  written.push(saveRound(placed, round), ...under(dir, () => true).map((file) => join(dir, file).replaceAll("\\", "/")));
  return { round, dir, written, isNew };
}

export const benchOf = (root: string, placed: Placed, piece: string, n: number | string): string => join(root, "shots", "rounds", slugOf(placed), piece, String(n));
const swapOf = (dir: string, piece: Piece): Bytes => new Map(under(dir, () => true).map((file) => [`${piece.folder}/${file}`, readFileSync(join(dir, file))]));

function touchedBy(placed: Placed, piece: Piece): string[] {
  const { parts } = treeOf(placed);
  return piece.id.startsWith("style-") ? parts.filter(({ states }) => states).map(({ name }) => name) : [piece.id];
}

interface Face { id: string; dir: string; out: string; parts: string[] }
const MUST: readonly CheckName[] = ["contrast", "small-target", "small-text", "overflow", "nested-radius"];
export const PLAIN: { readonly [check: string]: string } = {
  contrast: "text that is hard to read", "small-target": "keys too small for a finger", "small-text": "text that is too small", overflow: "text that is cut off", "nested-radius": "corners that do not fit into each other",
  "optical-centre": "signs that sit off centre", "slop-stack": "cards with too many edges", slop: "habits of machine design", pages: "faults on the pages it stands on",
};

const WIDTHS = [390, 1440];
interface Work { shot: Shot; face: string; set: "pictures" | "pages" | "names"; key: string }
const ON_STAGE: ReadonlySet<string> = new Set<CheckName>(["contrast", "small-target", "small-text", "overflow", "nested-radius", "optical-centre", "slop-stack"]);

function worksOf(placed: Placed, face: Face, origins: { stage: string; app?: string }, views: [string, string][]): Work[] {
  const { themes, langs } = placed.house;
  const looks = themes.flatMap((theme) => langs.flatMap((lang) => WIDTHS.map((width) => ({ theme, lang, width }))));
  const query = ({ theme, lang }: { theme: string; lang: string }) => new URLSearchParams({ part: face.parts.join(","), theme, lang });
  const fill = (address: string, theme: string, lang: string) => address.replaceAll("{theme}", theme).replaceAll("{lang}", lang);
  return [
    { face: face.id, set: "names", key: "", shot: { url: `${origins.stage}/${NAMES_PAGE}`, width: 390, height: 300, out: "", noImage: true, probe: "window.farmStates ?? null" } },
    ...looks.flatMap((look): Work[] => {
      const key = `${look.theme}-${look.lang}-${look.width}`;
      return [{ face: face.id, set: "pictures", key, shot: { width: look.width, height: 300, fullPage: true, scale: 1, url: `${origins.stage}/?${query(look)}&bare`, out: join(face.out, `${key}.png`), probe: detailsProbe() } }];
    }),
    ...(origins.app ? views.flatMap(([page, address], at) => themes.flatMap((theme) => WIDTHS.map((width): Work => ({ face: face.id, set: "pages", key: `${page}|${theme}|${width}`, shot: { url: `${origins.app}${fill(address, theme, langs[0])}`, width, height: 844, fullPage: true, scale: 1, probe: detailsProbe(), out: join(face.out, `page-${at}-${theme}-${width}.png`) } })))) : []),
  ];
}

interface Seen { width: number; map: PageMap }
async function photograph(root: string, placed: Placed, faces: readonly Face[], views: [string, string][]): Promise<Map<string, { names: { [part: string]: string[] }; pictures: { [key: string]: string }; pages: { [key: string]: string }; maps: Seen[]; onPages: Seen[] }>> {
  const servers: { close(): Promise<void> }[] = [];
  try {
    const works: Work[] = [];
    for (const face of faces) {
      const stage = await serveFolder(join(face.out, "stage"));
      servers.push(stage);
      const app = views.length ? await serveFolder(join(face.out, "app")) : undefined;
      if (app) servers.push(app);
      works.push(...worksOf(placed, face, { stage: stage.origin, app: app?.origin }, views));
    }
    const done = await shoot(works.map(({ shot }) => shot), { root });
    const got = new Map(faces.map(({ id }) => [id, { names: {} as { [part: string]: string[] }, pictures: {} as { [key: string]: string }, pages: {} as { [key: string]: string }, maps: [] as Seen[], onPages: [] as Seen[] }]));
    works.forEach(({ face, set, key, shot }, at) => {
      const into = got.get(face)!;
      if (set === "names") into.names = (done[at].probe ?? {}) as { [part: string]: string[] };
      else {
        into[set][key] = shot.out;
        into[set === "pages" ? "onPages" : "maps"].push({ width: shot.width, map: done[at].probe as PageMap });
      }
    });
    return got;
  } finally { for (const server of servers) await server.close(); }
}

function measured(maps: readonly Seen[], isAsked: (check: CheckName) => boolean): { [check: string]: number } {
  const seen = new Map<string, Set<string>>();
  for (const { width, map } of maps) for (const finding of analyse(width, map)) {
    if (finding.severity === "unknown" || !isAsked(finding.check)) continue;
    const [box] = finding.boxes;
    seen.set(finding.check, (seen.get(finding.check) ?? new Set()).add(`${finding.selector} ${finding.text ?? ""} ${box ? `${Math.round(box.w)}x${Math.round(box.h)}` : ""}`));
  }
  return Object.fromEntries(CHECKS.filter((check) => seen.has(check)).map((check) => [check, seen.get(check)!.size]));
}

const slopIn = (texts: Bytes): number => [...texts].filter(([file]) => file.endsWith(".css")).reduce((sum, [file, bytes]) => sum + auditText(bytes.toString("utf8"), file).length, 0);

function gateFaults(placed: Placed, dir: string, piece: Piece): string[] {
  const copy: Placed = { ...placed, root: dir };
  const tree = treeOf(copy);
  const isStyle = piece.id.startsWith("style-");
  const mine = (at: string, says: string) => (isStyle ? piece.files.includes(at) || placed.house.tokens.some((folder) => at === folder) : at.startsWith(`${piece.folder}/`) && (piece.files.length > 1 || piece.files.includes(at))) || says.includes(` of ${piece.id} (`);
  return [...treeFaults(copy, tree), ...alikeFaults(copy, tree)].filter(({ at, says }) => mine(at, says)).map(({ at, line, says }) => `${at}${line ? `:${line}` : ""} ${says}`);
}

const sameFault = (fault: string): string => fault.replace(/:\d+ /, " ").replace(/( is nearly .*? \(\w+\)): .*$/s, "$1");
function newIn(faults: readonly string[], today: readonly string[]): string[] {
  const old = today.map(sameFault);
  return faults.filter((fault) => { const at = old.indexOf(sameFault(fault)); if (at >= 0) old.splice(at, 1); return at < 0; });
}

const relTo = (root: string, file: string): string => posix.relative(root.replaceAll("\\", "/"), file.replaceAll("\\", "/"));

export async function checkRound(root: string, placed: Placed, id: string): Promise<{ round: Round; written: string[] }> {
  const piece = pieceOf(placed, id);
  const round = openRound(placed, piece.id);
  if (!round?.candidates.length) throw new FarmError(`${piece.id} has no open round.`, `farm_round_try makes a candidate for ${piece.id}.`);
  mustBeLast(placed, piece);
  const parts = touchedBy(placed, piece);
  const tree = treeOf(placed);
  if (!tree.parts.some(({ name, states }) => states && parts.includes(name))) throw new FarmError(`${piece.id} has no drawn states, so nothing can be shown.`, `Write ${piece.folder}/states.tsx first (docs/house.md): every look the part can have.`);
  const on = new Set(piece.id.startsWith("style-") ? tree.pages.map(({ file }) => file) : tree.parts.find(({ name }) => name === piece.id)?.on ?? []);
  const views = Object.entries(placed.house.views).filter(([page]) => on.has(page));
  const bench = benchOf(root, placed, piece.id, round.n);
  const losers = losersOf(placed, piece.id);
  const today = bytesOf(placed.root, piece.files);
  const faces: Face[] = [];
  const refused = new Map<string, string[]>();
  const work = (name: string) => join(bench, name, "work");
  try {
    let known = new Set<string>();
    let strange = new Set<string>();
    const undrawn = new Map<string, string[]>();
    let refusedToday: string[] = [];
    const worn = new Map<string, { habits: number; blind: string[] }>();
    for (const one of [null, ...round.candidates]) {
      const name = one?.id ?? "today";
      const swap = one ? swapOf(candidateDir(placed, round, one.id), piece) : null;
      copyOf(placed, work(name), piece.id.startsWith("style-") || piece.files.length < 2 ? "" : piece.folder, swap);
      const types = await typesOf(placed, work(name));
      const why: string[] = [];
      if (!one) known = new Set(types);
      else {
        const files = filesIn(candidateDir(placed, round, one.id));
        const before = losers.find((loser) => sameFiles(loser.files, files));
        if (before) why.push(`he has already said no to exactly this${before.why ? `: "${before.why}"` : ""}`);
        if (sameFiles(files, round.today)) why.push("it is the version of today, unchanged");
        const broken = types.filter((fault) => !known.has(fault));
        if (broken.length) why.push(`it would break a page: ${broken[0]}${broken.length > 1 ? ` (and ${broken.length - 1} more)` : ""}`);
      }
      if (!why.length) {
        const drawn = await buildApart(placed, work(name), parts, join(bench, name), views.length > 0);
        if (!one) { mustDraw(placed, drawn); strange = new Set(drawn.strange); }
        const unknown = drawn.strange.filter((word) => !strange.has(word));
        undrawn.set(name, [...(drawn.lost.length ? [undrawnText(drawn)] : []), ...(unknown.length ? [`it wears classes that no sheet explains: ${unknown.join(", ")}`] : [])]);
        if (drawn.isFresh) wearDrawn(placed, work(name), join(bench, name));
        const faults = gateFaults(placed, work(name), piece);
        if (one) why.push(...newIn(faults, refusedToday).map((fault) => `the house refuses it: ${fault}`));
        else refusedToday = faults;
      }
      if (why.length) refused.set(name, why);
      else {
        const now0 = treeOf({ ...placed, root: work(name) });
        const own = piece.id.startsWith("style-") ? [] : parts;
        worn.set(name, { habits: habitsWorn(now0, own).length, blind: blindIn(now0, own) });
        faces.push({ id: name, dir: work(name), out: join(bench, name), parts: parts.filter((part) => tree.parts.some(({ name: has, states }) => has === part && states)) });
      }
      clear(work(name));
    }
    const got = await photograph(root, placed, faces, views);
    const shownAs = (name: string, files: Files, sheets: Bytes): Shown => {
      const { pictures, pages, maps, onPages } = got.get(name)!;
      const local = (all: { [key: string]: string }) => Object.fromEntries(Object.entries(all).map(([key, file]) => [key, relTo(root, file)]));
      return { ok: true, why: [], numbers: { ...measured(maps, (check) => ON_STAGE.has(check)), slop: slopIn(sheets) + worn.get(name)!.habits, ...(onPages.length ? { pages: Object.values(measured(onPages, (check) => !SOFT.has(check))).reduce((sum, count) => sum + count, 0) } : {}) }, pictures: local(pictures), pages: local(pages), files, ...(worn.get(name)!.blind.length ? { unchecked: worn.get(name)!.blind.map((says) => `${PLAIN.slop}: ${says}`) } : {}) };
    };
    round.now = shownAs("today", round.today, today);
    const names = got.get("today")!.names;
    round.candidates = round.candidates.map((one) => {
      const files = filesIn(candidateDir(placed, round, one.id));
      if (refused.has(one.id)) return { ...one, shown: { ok: false, why: refused.get(one.id)!, numbers: {}, pictures: {}, pages: {}, files } };
      const shown = shownAs(one.id, files, swapOf(candidateDir(placed, round, one.id), piece));
      const mine = got.get(one.id)!.names;
      const lost = Object.entries(names).flatMap(([part, states]) => states.filter((state) => !mine[part]?.includes(state)).map((state) => `${part}: ${state}`));
      const isEmpty = got.get(one.id)!.maps.some(({ map }) => map.recs.length < 3);
      const worse = Object.entries(shown.numbers).filter(([check, count]) => MUST.includes(check as CheckName) ? count > 0 : !SOFT.has(check as CheckName) && count > (round.now!.numbers[check] ?? 0));
      const why = [...(lost.length ? [`states are gone: ${lost.join(", ")}`] : []), ...(isEmpty ? ["it draws nothing"] : []), ...(undrawn.get(one.id) ?? []), ...worse.map(([check, count]) => `${count} ${PLAIN[check] ?? check}${MUST.includes(check as CheckName) ? "" : `, today ${round.now!.numbers[check] ?? 0}`}`)];
      return { ...one, shown: { ...shown, ok: why.length === 0, why } };
    });
    round.checked = now();
    const sheet = join(bench, "sheet.html");
    writeFileSync(sheet, sheetPage(root, placed, round));
    const [picture] = await shoot([{ url: `file:///${sheet.replaceAll("\\", "/")}`, width: 1080, height: 200, fullPage: true, out: join(bench, "sheet.png") }], { root });
    round.sheet = relTo(root, picture.out);
    const pictures = [round.now, ...round.candidates.map(({ shown }) => shown!)].flatMap(({ pictures: a, pages: b }) => [...Object.values(a), ...Object.values(b)]);
    return { round, written: [saveRound(placed, round), round.sheet, ...pictures] };
  } finally {
    for (const name of ["today", ...round.candidates.map(({ id: one }) => one)]) if (existsSync(work(name))) clear(work(name));
  }
}

function looksIn(sheets: readonly string[], values: Values): Map<string, string> {
  const found = new Map<string, string>();
  for (const sheet of sheets) postcss.parse(sheet).walkRules((rule) => {
    const around = rule.parent?.type === "atrule" ? `@${rule.parent.name} ${rule.parent.params} ` : "";
    rule.each((line) => {
      if (line.type === "decl") for (const selector of rule.selectors) found.set(`${around}${selector.replace(/\s+/g, " ")} ${line.prop}`, `${workedOut(line.value, values)}${line.important ? " !important" : ""}`);
    });
  });
  return found;
}

export function unseenMoves(placed: Placed, piece: Piece, old: Bytes): string[] {
  const tree = treeOf(placed);
  const { tokens } = tree;
  const codes = (all: Iterable<[string, Buffer]>) => [...all].filter(([file]) => /\.[jt]sx?$/.test(file) && !/\/states\.[jt]sx$/.test(file)).map(([, bytes]) => bytes.toString("utf8"));
  const texts = (all: Iterable<[string, Buffer]>) => [...all].filter(([file]) => file.endsWith(".css")).map(([, bytes]) => bytes.toString("utf8"));
  const [theme] = placed.house.themes;
  const others = tokens.filter(({ file }) => !piece.files.includes(file)).map(({ text }) => text);
  const [before, after] = [texts(old), texts(bytesOf(placed.root, piece.files))];
  const isStyle = piece.id.startsWith("style-");
  const sheetsOf = (own: string[]) => (isStyle ? [...others, ...own] : others);
  const was = looksIn(before, themesIn(sheetsOf(before), [theme])[theme]);
  const is = looksIn(after, themesIn(sheetsOf(after), [theme])[theme]);
  const known = new Set([...looksIn([...others, ...before], new Map()).keys()].map((key) => key.split(" ").at(-1)));
  const isNewToken = (key: string) => isStyle && key.split(" ").at(-1)!.startsWith("--") && !known.has(key.split(" ").at(-1));
  return [...[...new Set([...was.keys(), ...is.keys()])].filter((key) => was.get(key) !== is.get(key) && !isNewToken(key)).map((key) => `${key}: ${was.get(key) ?? "nothing"} -> ${is.get(key) ?? "nothing"}`), ...(isStyle ? [] : classMoves(tree, piece.id, codes(old), codes(bytesOf(placed.root, piece.files))))];
}

export async function samePictures(root: string, placed: Placed, id: string): Promise<{ pictures: number; differ: string[]; moved?: string[]; written: string[]; n: number }> {
  const piece = pieceOf(placed, id);
  const history = historyOf(placed, piece.id);
  const last = history.versions.at(-1);
  if (!last) throw new FarmError(`${piece.id} has no version yet.`, "A round gives it one: farm_round_try.");
  const files = filesOf(placed, piece);
  if (sameFiles(last.files, files)) return { pictures: 0, differ: [], written: [], n: last.n };
  const old: Bytes = new Map(Object.entries(last.files).map(([file, blob]) => [`${piece.folder}/${file}`, fromGit(placed.root, blob)]));
  const moved = unseenMoves(placed, piece, old);
  if (moved.length) return { pictures: 0, differ: [], moved, written: [], n: last.n };
  const bench = benchOf(root, placed, piece.id, "same");
  const parts = touchedBy(placed, piece);
  const faces: Face[] = [];
  for (const [name, swap] of [["before", old], ["after", null]] as const) {
    const dir = join(bench, name, "work");
    try {
      copyOf(placed, dir, piece.id.startsWith("style-") || piece.files.length < 2 ? "" : piece.folder, swap);
      mustDraw(placed, await buildApart(placed, dir, parts, join(bench, name), false));
      faces.push({ id: name, dir, out: join(bench, name), parts });
    } finally { if (existsSync(dir)) clear(dir); }
  }
  const got = await photograph(root, placed, faces, []);
  const mark = (file: string) => createHash("sha1").update(readFileSync(file)).digest("hex");
  const before = got.get("before")!.pictures;
  const after = got.get("after")!.pictures;
  const differ = Object.keys(before).filter((key) => mark(before[key]) !== mark(after[key]));
  if (differ.length) return { pictures: Object.keys(before).length, differ, written: [], n: last.n };
  const at = now();
  const approval = witnessed("same", { piece: piece.id, round: null, does: "same", what: `version ${last.n + 1}`, files, words: "", at });
  const version: Version = { n: last.n + 1, by: "a repair", says: `${Object.keys(before).length} pictures, all equal`, at, files, ...(last.picture ? { picture: last.picture } : {}), approval };
  return { pictures: Object.keys(before).length, differ, n: version.n, written: [...knowKeys(placed, approval.key), saveHistory(placed, { ...history, versions: [...history.versions, version] })] };
}

export type Does = "take" | "keep" | "wait" | "back";
export interface Wish { piece: string; does: Does; what: string; words: string }

export function askedOf(placed: Placed, { piece: id, does, what, words }: Wish): Asked {
  const piece = pieceOf(placed, id);
  if (does === "back") {
    const version = historyOf(placed, piece.id).versions.find(({ n }) => String(n) === what);
    if (!version) throw new FarmError(`${piece.id} has no version ${what}.`, "farm_round_history lists them.");
    return { piece: piece.id, round: null, does, what, files: version.files, words, at: now() };
  }
  const round = openRound(placed, piece.id);
  if (!round) throw new FarmError(`${piece.id} has no open round.`, "farm_round_try opens one.");
  if (!round.checked) throw new FarmError(`The round of ${piece.id} is not measured yet.`, "farm_round_check first: a human sees only what the numbers let through.");
  if (does !== "take") return { piece: piece.id, round: round.n, does, what: "today", files: round.today, words, at: now() };
  const one = round.candidates.find((candidate) => candidate.id === what);
  if (!one?.shown) throw new FarmError(`The round has no candidate "${what}".`, `Candidates: ${round.candidates.map((candidate) => candidate.id).join(", ")}.`);
  if (!one.shown.ok) throw new FarmError(`Candidate ${what} is red: ${one.shown.why.join("; ")}.`, "Mend it and measure again.");
  if (!sameFiles(one.shown.files, filesIn(candidateDir(placed, round, what)))) throw new FarmError(`Candidate ${what} was changed after it was measured.`, "farm_round_check again: he approves what he has seen.");
  return { piece: piece.id, round: round.n, does, what, files: one.shown.files, words, at: now() };
}

export const NOBODY = "Only a human approves a look. Ask him: he answers with the number on the picture (\"take 2\"), \"keep today's\", or \"bring the <part> back to version 1\", typed after he was shown it; or he presses a key in the Studio (farm serve, Rounds) and types his PIN. Never set, ask for or type that PIN.";

export const numbersOf = ({ candidates }: Pick<Round, "candidates">): Map<string, number> => new Map(candidates.filter(({ shown }) => shown?.ok).map(({ id }, at) => [id, at + 1]));

export function approvalByWords(placed: Placed, wish: Wish, session?: string): Approval {
  const round = wish.does === "back" ? null : openRound(placed, pieceOf(placed, wish.piece).id);
  const numbers = round ? numbersOf(round) : new Map<string, number>();
  const what = [...numbers].find(([, number]) => String(number) === wish.what)?.[0] ?? wish.what;
  const asked = askedOf(placed, { ...wish, what });
  if (!wish.words.trim()) throw new FarmError("No approval came with this.", NOBODY);
  noStandIn(placed);
  const since = round?.checked ?? new Date(Math.max(Date.now() - 864e5, Date.parse(historyOf(placed, asked.piece).versions.at(-1)!.at))).toISOString();
  const choice = { does: wish.does, what, piece: asked.piece, labels: [what, String(numbers.get(what) ?? "")].filter(Boolean), only: numbers.size === 1 };
  const said = whereHeSaid(wish.words, since, session, (message) => namesChoice(message, choice));
  if (said && namesChoice(wish.words, choice)) return witnessed("quoted", { ...asked, message: said.text, said: said.at }, { session: said.session });
  if (said || whereHeSaid(wish.words, since, session)) throw new FarmError(`"${wish.words}" does not name this choice: ${wish.does === "back" ? `${asked.piece} back to version ${what}` : `${wish.does} ${wish.does === "take" ? numbers.get(what) ?? what : asked.piece}`}.`, NOBODY);
  throw new FarmError(`He has not typed "${wish.words}" since ${wish.does === "back" ? `version ${historyOf(placed, asked.piece).versions.at(-1)!.n} was made, within a day` : "the round was shown"}${session ? ` in session ${session}` : ""}.`, `${NOBODY} One or two words count only with the session they were typed in.`);
}

export function approvalByKey(placed: Placed, wish: Wish, signed: { asked: Asked; key: string; sig: string }): Approval {
  const asked = askedOf(placed, wish);
  const { at, ...rest } = signed.asked;
  const { at: _, ...wanted } = asked;
  if (JSON.stringify(rest) !== JSON.stringify(wanted)) throw new FarmError("What was signed is not what stands here now.", "Load the page again and decide on what it shows.");
  if (Math.abs(Date.now() - Date.parse(at)) > 6e5) throw new FarmError("This decision is older than ten minutes.", "Press the key again.");
  return { how: "key", asked: signed.asked, key: signed.key, sig: signed.sig };
}

export function decide(root: string, placed: Placed, wish: Wish, approval: Approval): { says: string; written: string[]; version: number } {
  const piece = pieceOf(placed, wish.piece);
  const written = knowKeys(placed, approval.key);
  if (!isGenuine(approval, keysOf(placed)) || approval.asked.piece !== piece.id || approval.asked.does !== wish.does) throw new FarmError("The approval is not genuine.", NOBODY);
  const history = historyOf(placed, piece.id);
  const last = history.versions.at(-1);
  const { asked } = approval;
  const words = asked.words.trim();
  const round = wish.does === "back" ? null : openRound(placed, piece.id)!;
  if (wish.does === "wait") {
    round!.waits.push({ words, at: asked.at, approval });
    return { says: `${piece.id}: not yet. His words stand in the round.`, written: [...written, saveRound(placed, round!)], version: last?.n ?? 0 };
  }
  mustBeLast(placed, piece);
  const home = join(placed.root, placed.house.house, "history", piece.id);
  mkdirSync(home, { recursive: true });
  const keep = (from: string | undefined, name: string): string | undefined => {
    const file = from ? resolve(root, from) : "";
    if (!file || !existsSync(file)) return undefined;
    copyFileSync(file, join(home, name));
    written.push(join(home, name).replaceAll("\\", "/"));
    return name;
  };
  const first = ({ pictures }: Shown): string | undefined => Object.values(pictures)[0];
  const losersFrom = (winner: string | null): Loser[] => (round?.candidates ?? []).filter((one) => one.id !== winner).map((one) => ({
    id: one.id, ...(one.shown?.ok ? { number: numbersOf(round!).get(one.id) } : {}), by: one.by, says: one.says, files: one.shown?.files ?? {},
    why: one.shown?.ok ? words || (winner ? `${winner} was taken` : "today's stays") : `never shown: ${one.shown?.why.join("; ") ?? "not measured"}`,
    ...(one.shown?.ok ? { picture: keep(first(one.shown), `round-${round!.n}-${one.id}.png`) } : {}),
  }));
  if (last && !last.picture && round?.now) last.picture = keep(first(round.now), `version-${last.n}.png`);
  const close = () => rmSync(join(roundsDir(placed), piece.id), { recursive: true, force: true });
  if (wish.does === "keep") {
    history.kept.push({ round: round!.n, at: asked.at, losers: losersFrom(null), approval });
    close();
    return { says: `${piece.id} stays as it is, version ${last?.n ?? 1}.`, written: [...written, saveHistory(placed, history)], version: last?.n ?? 1 };
  }
  const lost = last ? Object.entries(last.files).filter(([, blob]) => !isInGit(placed.root, blob)).map(([file]) => file) : [];
  if (lost.length) throw new FarmError(`Version ${last!.n} of ${piece.id} is not in git yet (${lost.join(", ")}), so it could never be brought back.`, "Commit the house as it is today, then decide again.");
  const n = (last?.n ?? 0) + 1;
  const bytes: Bytes = round ? swapOf(candidateDir(placed, round, asked.what), piece) : new Map(Object.entries(asked.files).map(([file, blob]) => [`${piece.folder}/${file}`, fromGit(placed.root, blob)]));
  const winner = round?.candidates.find(({ id }) => id === asked.what);
  const old = history.versions.find((one) => String(one.n) === wish.what);
  const version: Version = {
    n, by: winner?.by ?? old?.by ?? "", says: winner?.says ?? `version ${wish.what}, brought back`, at: asked.at, files: asked.files,
    picture: winner?.shown ? keep(first(winner.shown), `version-${n}.png`) : old?.picture, ...(round ? { round: round.n, losers: losersFrom(asked.what) } : {}), approval,
  };
  for (const file of piece.files) if (!bytes.has(file)) rmSync(join(placed.root, file), { force: true });
  for (const [file, text] of bytes) { mkdirSync(dirname(join(placed.root, file)), { recursive: true }); writeFileSync(join(placed.root, file), text); written.push(join(placed.root, file).replaceAll("\\", "/")); }
  written.push(saveHistory(placed, { ...history, versions: [...history.versions, version] }));
  if (winner?.look && placed.house.look) {
    const own = JSON.parse(readFileSync(placed.file, "utf8")) as { look: object };
    written.push(writeJson(placed.file, { ...own, look: { ...winner.look, file: placed.house.look.file } }));
    const record = recordOf(placed);
    if (record) written.push(writeJson(recordFile(placed), { ...record, look: winner.look, farm: versionOf() }));
  }
  if (round) close();
  if (recordOf(placed)) written.push(...make(placed).map((file) => join(placed.root, file).replaceAll("\\", "/")));
  return { says: `${piece.id} is now version ${n}${round ? `: candidate ${asked.what} took the win` : `: version ${wish.what} is back`}.`, written, version: n };
}
