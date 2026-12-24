import { createHash, createPublicKey, verify } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { under, type Placed } from "./config.ts";
import { partsOf } from "./tree.ts";

export type Files = Readonly<Record<string, string>>;
export type How = "start" | "same" | "quoted" | "key";
export interface Asked { piece: string; round: number | null; does: "start" | "same" | "take" | "keep" | "wait" | "back"; what: string; files: Files; words: string; at: string; message?: string; said?: string }
export interface Approval { how: How; asked: Asked; key: string; sig: string; session?: string }
export interface Loser { id: string; number?: number; by: string; says: string; why: string; picture?: string; files: Files }
export interface Version { n: number; by: string; says: string; at: string; files: Files; picture?: string; round?: number; losers?: Loser[]; approval: Approval }
export interface Kept { round: number; at: string; losers: Loser[]; approval: Approval }
export interface History { piece: string; versions: Version[]; kept: Kept[] }
export interface Key { id: string; kind: "device" | "farm"; name: string; at: string; spki: string }
export interface Piece { id: string; folder: string; files: string[] }

export const HISTORY = "history";
export const ROUNDS = "rounds";
const TESTED = /\.(?:test|spec)\.\w+$/;

export const blobOf = (file: string): string => {
  const raw = fs.readFileSync(file);
  const bytes = raw.includes(0) ? raw : Buffer.from(raw.toString("utf8").replaceAll("\r\n", "\n"));
  return createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
};

export function piecesOf(placed: Placed): Piece[] {
  const { root, house } = placed;
  const parts = partsOf(placed).map(({ name, folder, files }) => ({ id: name, folder, files: files.filter((file) => !TESTED.test(file)) }));
  const styles = house.tokens.flatMap((folder) => under(path.join(root, folder), (file) => file.endsWith(".css")).map((file) => (file ? `${folder}/${file}` : folder)))
    .map((file) => ({ id: `style-${path.posix.basename(file, ".css")}`, folder: path.posix.dirname(file), files: [file] }));
  return [...parts, ...styles];
}

export const filesOf = (placed: Placed, { folder, files }: Piece): Files => Object.fromEntries(files.map((file) => [path.posix.relative(folder, file), blobOf(path.join(placed.root, file))]).sort(([a], [b]) => (a < b ? -1 : 1)));
export const sameFiles = (a: Files, b: Files): boolean => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
export const historyFile = ({ root, house }: Placed, id: string): string => path.join(root, house.house, HISTORY, id, "history.json");
export const keysFile = ({ root, house }: Placed): string => path.join(root, house.house, HISTORY, "keys.json");

const json = <T>(file: string, none: T): T => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) as T : none);
export const historyOf = (placed: Placed, id: string): History => json(historyFile(placed, id), { piece: id, versions: [], kept: [] });
export const keysOf = (placed: Placed): Key[] => json<Key[]>(keysFile(placed), []);

export const textOf = ({ piece, round, does, what, files, words, at, message, said }: Asked): string => JSON.stringify([piece, round, does, what, Object.entries(files).sort(), words, at, ...(message === undefined ? [] : [message, said])]);

export function isGenuine({ how, asked, key, sig }: Approval, keys: readonly Key[]): boolean {
  const known = keys.find((one) => one.id === key);
  if (!known || (how === "key") !== (known.kind === "device")) return false;
  try {
    return verify("sha256", Buffer.from(textOf(asked)), { key: createPublicKey({ key: Buffer.from(known.spki, "base64"), format: "der", type: "spki" }), dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64"));
  } catch { return false; }
}

export function historyFaults(history: History, keys: readonly Key[]): string[] {
  return history.versions.flatMap((version, at) => {
    const { approval, n } = version;
    const free = at === 0 ? ["start", "same"] : ["same"];
    const isHuman = approval.how === "key" || approval.how === "quoted";
    return [
      ...(isGenuine(approval, keys) && approval.asked.piece === history.piece && sameFiles(approval.asked.files, version.files) ? [] : [`version ${n} carries no true approval`]),
      ...(isHuman ? (["take", "back"].includes(approval.asked.does) && approval.asked.words !== undefined ? [] : [`version ${n}: the approval says something else`]) : free.includes(approval.how) && approval.asked.does === approval.how ? [] : [`version ${n} was approved by nobody`]),
      ...(approval.how !== "quoted" || (approval.asked.message && approval.asked.said) ? [] : [`version ${n} does not show the whole message its words stand in`]),
      ...(n === at + 1 ? [] : [`version ${n} stands in the place of version ${at + 1}`]),
    ];
  });
}

export function versionFaults(placed: Placed): { faults: string[]; unseen: string[] } {
  const keys = keysOf(placed);
  const faults: string[] = [];
  const unseen: string[] = [];
  for (const piece of piecesOf(placed)) {
    const history = historyOf(placed, piece.id);
    const last = history.versions.at(-1);
    if (!last) { unseen.push(piece.id); continue; }
    faults.push(...historyFaults(history, keys).map((says) => `${piece.id}: ${says}`));
    if (!sameFiles(last.files, filesOf(placed, piece))) faults.push(`${piece.id}: changed since version ${last.n} and no human has approved it: a round (farm round_try), or farm round_same when every picture stays the same`);
  }
  return { faults, unseen };
}
