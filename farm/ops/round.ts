import { resolve } from "node:path";
import * as z from "../lib/schema.ts";
import { defineOp, FarmError, type Op } from "../ops.ts";
import { houseOf, slugOf } from "../lib/house.ts";
import { projects, remember } from "../lib/projects.ts";
import { approvalByWords, checkRound, decide, losersOf, NOBODY, openRound, pieceOf, samePictures, tryCandidate, type Round } from "../lib/round.ts";
import { inWords } from "../lib/sheet.ts";
import { config, facts, project } from "./house.ts";
import type { Placed } from "../../houses/react-vite/house/maker/config.ts";
import { historyOf, piecesOf } from "../../houses/react-vite/house/maker/versions.ts";

const piece = z.string().min(1).describe("A part of the house (button), or a style: style-<token sheet>, e.g. style-look, for a colour, a scale or a corner");
const shownIn = (root: string, files: readonly string[]): string[] => { const base = `${resolve(root).replaceAll("\\", "/")}/`; return [...new Set(files.map((file) => { const at = file.replaceAll("\\", "/"); return at.startsWith(base) ? at.slice(base.length) : at; }))]; };
const STUDIO = "http://127.0.0.1:5178/#/rounds";

const LAST_LONG_AGO = 60;
export function picks(root: string, placed: Placed, { parts, alike }: Pick<ReturnType<typeof facts>, "parts" | "alike"> = facts(root, placed)) {
  return parts.map((part) => {
    const days = part.changed ? Math.floor((Date.now() - Date.parse(part.changed)) / 864e5) : null;
    const versions = historyOf(placed, part.name).versions;
    const human = versions.some(({ approval }) => approval.how === "key" || approval.how === "quoted");
    const round = openRound(placed, part.name);
    const sores = Object.values(round?.now?.numbers ?? {}).reduce((sum, count) => sum + count, 0);
    const pairs = alike.filter(({ one, two }) => one.part === part.name || two.part === part.name);
    const why = [
      ...(part.naked.length || !part.states ? [`naked (${part.states ? part.naked.length : "no drawn state"})`] : []),
      ...(pairs.length ? [`${pairs.length} look-alike(s), the nearest in ${pairs[0].one.part === part.name ? pairs[0].two.part : pairs[0].one.part}`] : []),
      ...(part.faults.length ? [`${part.faults.length} thing(s) the gate refuses`] : []),
      ...(sores ? [`${sores} finding(s) in the browser`] : []),
      `stands on ${part.on.length} page(s)`,
      human ? `last elevated ${days} day(s) ago` : "never elevated by a round",
    ];
    const need = (part.naked.length + (part.states ? 0 : 1)) * 5 + pairs.length * 3 + part.faults.length * 2 + sores + (human ? Math.min(3, (days ?? 0) / LAST_LONG_AGO) : 2);
    return { piece: part.name, score: Math.round(need * (1 + Math.log2(1 + part.on.length)) * 10) / 10, why, open_round: round?.n ?? null };
  }).sort((a, b) => b.score - a.score || (a.piece < b.piece ? -1 : 1));
}

export const roundPick = defineOp({
  name: "round_pick",
  title: "Which part deserves a round first",
  description:
    "The parts of a house in the order in which a round pays most, each with its reasons by number: naked, look-alikes, what the gate refuses, findings in the browser from its last round, how many pages it stands on, when a human last elevated it. A person can always name another. Writes nothing. Next: farm_round_try makes a candidate.",
  kind: "read",
  jobs: [8],
  input: z.strictObject({ project, config, limit: z.number().int().min(1).max(200).default(10).describe("How many parts") }),
  example: { project: "houses/example" },
  run({ project: at, config: file, limit }, { root }) {
    const placed = houseOf(root, at, file);
    const all = picks(root, placed);
    const [first] = all;
    return { summary: first ? `First ${first.piece}: ${first.why.join(", ")}.` : "The house has no part yet.", data: { picks: all.slice(0, limit), total: all.length }, next: first ? [`farm_round_history: what was tried on ${first.piece} before, and what he said`, `farm_round_try: a candidate for ${first.piece}`] : [] };
  },
});

export const roundTry = defineOp({
  name: "round_try",
  title: "Make a candidate",
  description:
    "Opens a round of a part or a style (or joins the open one) and puts a candidate into house/rounds/<piece>/<round>/<id>/: the real files of the piece, first as they are today, for you to change there; or a folder of yours with from; or, for the look the house takes from the farm, a recipe with recipe. The app can never take from there (the gate refuses it). Two or three that differ really are enough. Answers with the folder and with every earlier loser and his reason: read them, the same is refused. Same states, same properties: a page must not notice. Next: change the files, then farm_round_check.",
  kind: "write",
  jobs: [8],
  input: z.strictObject({
    project, piece,
    id: z.string().regex(/^[a-z][a-z0-9-]*$/).describe("A short name: a, b, calm"),
    by: z.string().min(1).describe("Who makes it"),
    says: z.string().min(1).describe("One plain sentence: what is better about it; he reads this"),
    why: z.string().optional().describe("Why this piece has a round, when it is opened"),
    from: z.string().optional().describe("A folder with the candidate's files"),
    recipe: z.string().optional().describe("Only for the look from the farm: the recipe to try"),
    dark: z.string().optional().describe("With recipe: the recipe of the dark theme"),
  }),
  example: { project: "houses/example", piece: "button", id: "a", by: "the example", says: "Keys a finger can hit." },
  run({ project: at, piece: id, ...asked }, { root }) {
    const placed = houseOf(root, at);
    remember(placed);
    const { round, dir, written, isNew } = tryCandidate(root, placed, id, asked);
    const losers = losersOf(placed, round.piece).map(({ id: one, says, why }) => ({ id: one, says, why }));
    return {
      summary: `${isNew ? "Candidate" : "Candidate again"} ${asked.id} of ${round.piece}, round ${round.n}, in ${dir.replaceAll("\\", "/")}.`,
      data: { piece: round.piece, round: round.n, dir: dir.replaceAll("\\", "/"), candidates: round.candidates.map(({ id: one, says }) => ({ id: one, says })), he_said_no_to: losers, he_said_not_yet: round.waits.map(({ words }) => words) },
      changed: shownIn(root, written),
      next: ["Change the files in that folder; keep the states and the properties", "farm_round_check: measure every candidate and make the pictures"],
    };
  },
});

const brief = ({ id, by, says, shown }: Round["candidates"][number]) => ({ id, by, says, ok: shown?.ok ?? null, why: shown?.why ?? [], numbers: shown?.numbers ?? {}, ...(shown?.unchecked ? { unchecked: shown.unchecked } : {}) });

export const roundCheck = defineOp({
  name: "round_check",
  title: "Measure a round",
  description:
    "Builds the version of today and every candidate beside it in a copy (the project is not touched but for the round's own record), and measures each in a real browser: every state, every language, light and dark, at 390 and 1440, and the real pages of house.json's views the piece stands on. Red, and never shown to a human: a type that would break a page, a state that is gone, a class the stage cannot draw, what the gate refuses and does not refuse today already, text that is hard to read, too small or cut off, keys too small for a finger, corners that do not fit, more of the other findings than today, or exactly what he said no to before. Writes the pictures and one sheet that can be sent to him. Takes about ten seconds per version.",
  kind: "write",
  overwrites: true,
  jobs: [8],
  input: z.strictObject({ project, piece }),
  example: { project: "houses/example", piece: "button" },
  async run({ project: at, piece: id }, { root }) {
    const placed = houseOf(root, at);
    remember(placed);
    const { round, written } = await checkRound(root, placed, id);
    const through = round.candidates.filter(({ shown }) => shown?.ok);
    return {
      summary: `${round.piece}, round ${round.n}: ${through.length} of ${round.candidates.length} candidate(s) can be shown${through.length ? ` (${through.map(({ id: one }) => one).join(", ")})` : ""}. Today: ${inWords(round.now!)}. ${round.candidates.filter(({ shown }) => !shown?.ok).map(({ id: one, shown }) => `${one} is red: ${shown!.why.slice(0, 2).join("; ")}.`).join(" ")}`.trim(),
      data: { piece: round.piece, round: round.n, today: round.now!.numbers, candidates: round.candidates.map(brief), sheet: round.sheet, studio: `${STUDIO}/${slugOf(placed)}/${round.piece}` },
      changed: shownIn(root, written),
      next: through.length ? [`Show him ${round.sheet}, or the Studio page (farm serve)`, NOBODY] : ["Mend the red ones in their folder, then farm_round_check again"],
    };
  },
});

export const roundDecide = defineOp({
  name: "round_decide",
  title: "Carry out what he decided",
  description:
    `Carries out a human's decision on a round: take a candidate (it becomes the next version in the part's one place, the others go into the history with his reason), keep today's, wait (his words stay in the round), or back (an old version returns as a new one, its files from git). ${NOBODY} The words must be an answer: found in the record of what he typed after he was shown the round (back: after the newest version), naming this choice by its number on the picture, or the part with keep or back and the version. His whole message goes into the history. An agent's judgement, a peer's message and a brief are no approval; words that name nothing: ask him.`,
  kind: "write",
  overwrites: true,
  jobs: [8],
  input: z.strictObject({
    project, piece,
    does: z.enum(["take", "keep", "wait", "back"]),
    what: z.string().default("").describe("take: the candidate, by its number on the picture or its id; back: the version number"),
    words: z.string().default("").describe("His own words, exactly as he typed them"),
    session: z.string().optional().describe("The session he typed them in; needed for an answer of one or two words"),
  }),
  example: { project: "houses/example", piece: "button", does: "keep", words: "keep the one we have today" },
  run({ project: at, piece: id, does, what, words, session }, { root }) {
    const placed = houseOf(root, at);
    const wish = { piece: id, does, what, words };
    const { says, written, version } = decide(root, placed, wish, approvalByWords(placed, wish, session));
    return { summary: says, data: { piece: id, version }, changed: shownIn(root, written), next: does === "take" || does === "back" ? ["Build the project once: the app and the stage show it", "Commit the part and its history together"] : ["farm_round_history: what he said, for the next try"] };
  },
});

export const roundSame = defineOp({
  name: "round_same",
  title: "Record a repair that changes no picture",
  description:
    "For a repair in a part or a token sheet that is no change of look (a name, a label for screen readers, tidier code): every value of its sheets must still work out to the same, also the ones only a finger or the focus brings up, and the pictures of the last version and of the files as they are now, in every state, language, theme and width, must be equal to the last pixel. Then the repair becomes the next version without an approval. Otherwise it is a look and needs a round.",
  kind: "write",
  jobs: [8],
  input: z.strictObject({ project, piece }),
  example: { project: "houses/example", piece: "button" },
  async run({ project: at, piece: id }, { root }) {
    const placed = houseOf(root, at);
    const { pictures, differ, moved, written, n } = await samePictures(root, placed, id);
    if (moved) throw new FarmError(`${moved.length} value(s) in the sheet of ${id} changed: ${moved.slice(0, 5).join("; ")}.`, `A picture shows nobody's finger or focus, so a changed value is a look. Give it to him as a candidate: farm_round_try. ${NOBODY}`);
    if (differ.length) throw new FarmError(`${differ.length} of ${pictures} pictures of ${id} changed: ${differ.join(", ")}.`, `That is a new look. Take the change out of the part and give it to him as a candidate: farm_round_try. ${NOBODY}`);
    return { summary: written.length ? `${id}: ${pictures} pictures, all equal. It is version ${n} now.` : `${id} has not changed since version ${n}.`, data: { piece: id, version: n, pictures }, changed: shownIn(root, written) };
  },
});

function told(placed: Placed, id: string) {
  const { versions, kept } = historyOf(placed, id);
  const word = ({ approval }: { approval: { how: string; asked: { words: string; message?: string } } }) => ({ approved: approval.how === "key" ? "by his key" : approval.how === "quoted" ? "by his words" : approval.how === "same" ? "not needed, no picture changed" : "nobody was asked, it is the start", he_said: approval.asked.words, he_typed: approval.asked.message ?? null });
  const lost = (losers: { id: string; number?: number; by: string; says: string; why: string; picture?: string }[]) => losers.map(({ id: one, number, by, says, why, picture }) => ({ id: one, ...(number ? { number } : {}), by, says, why, picture: picture ?? null }));
  return {
    piece: id, open: openRound(placed, id),
    versions: versions.map((one) => ({ n: one.n, by: one.by, says: one.says, at: one.at, picture: one.picture ?? null, ...word(one), losers: lost(one.losers ?? []) })).reverse(),
    kept: kept.map((one) => ({ round: one.round, at: one.at, ...word(one), losers: lost(one.losers) })).reverse(),
  };
}

export const roundHistory = defineOp({
  name: "round_history",
  title: "Rounds and versions",
  description:
    "Every version of a part or a style: day, who made it, what he said, its picture; the losers with his reason; and the round that is open. Without a piece: the pieces of the project that have one. Without a project: the houses this farm has seen, with their open rounds. Read it before you make a candidate. Writes nothing.",
  kind: "read",
  jobs: [8],
  input: z.strictObject({ project: project.optional(), piece: piece.optional() }),
  example: { project: "houses/example" },
  run({ project: at, piece: id }, { root }) {
    const rowOf = (placed: Placed) => ({
      id: slugOf(placed), name: placed.house.name, root: placed.root.replaceAll("\\", "/"),
      pieces: piecesOf(placed).map(({ id: one }) => ({ piece: one, version: historyOf(placed, one).versions.at(-1)?.n ?? 0, open: openRound(placed, one)?.n ?? null, ready: Boolean(openRound(placed, one)?.checked) })),
    });
    if (!at) {
      const houses = projects().map(rowOf);
      return { summary: `${houses.length} house(s), ${houses.flatMap(({ pieces }) => pieces).filter(({ open }) => open).length} open round(s).`, data: { houses } };
    }
    const placed = houseOf(root, at);
    if (!id) { const row = rowOf(placed); return { summary: `${row.name}: ${row.pieces.length} pieces, ${row.pieces.filter(({ open }) => open).length} open round(s).`, data: row }; }
    const all = told(placed, pieceOf(placed, id).id);
    return { summary: `${all.piece}: ${all.versions.length} version(s), ${all.versions.flatMap(({ losers }) => losers).length + all.kept.flatMap(({ losers }) => losers).length} loser(s)${all.open ? `, round ${all.open.n} is open` : ""}.`, data: { house: slugOf(placed), root: placed.root.replaceAll("\\", "/"), ...all } };
  },
});

export const roundOps: Op[] = [roundPick, roundTry, roundCheck, roundDecide, roundSame, roundHistory];
