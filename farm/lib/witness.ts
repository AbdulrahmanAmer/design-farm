import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { dirname, join } from "node:path";
import { FarmError } from "../ops.ts";
import type { Placed } from "../../houses/react-vite/house/maker/config.ts";
import { filesOf, historyFile, historyOf, keysFile, keysOf, piecesOf, textOf, type Approval, type Asked, type History, type How, type Key, type Piece, type Version } from "../../houses/react-vite/house/maker/versions.ts";

export const privateDir = (): string => process.env.FARM_PRIVATE || join(userInfo().homedir, ...(process.platform === "win32" ? ["AppData", "Local"] : [".local", "share"]), "design-farm");
const farmKey = (): string => join(privateDir(), "farm-key.json");
const devices = (): string => join(privateDir(), "devices.json");
const json = <T>(file: string, none: T): T => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) as T : none);
export function writeJson(file: string, value: unknown): string { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); return file.replaceAll("\\", "/"); }

export const now = (): string => new Date().toISOString();
export const idOf = (spki: string): string => createHash("sha256").update(spki).digest("hex").slice(0, 16);

function ownKey(): { key: Key; pkcs8: string } {
  const found = json<{ key: Key; pkcs8: string } | null>(farmKey(), null);
  if (found) return found;
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const spki = publicKey.export({ format: "der", type: "spki" }).toString("base64");
  const made = { key: { id: idOf(spki), kind: "farm" as const, name: "the farm on this machine", at: now(), spki }, pkcs8: privateKey.export({ format: "der", type: "pkcs8" }).toString("base64") };
  writeJson(farmKey(), made);
  return made;
}

export const pairedDevices = (): Key[] => json<Key[]>(devices(), []);
export function addDevice(name: string, spki: string): Key {
  createPublicKey({ key: Buffer.from(spki, "base64"), format: "der", type: "spki" });
  const key: Key = { id: idOf(spki), kind: "device", name, at: now(), spki };
  writeJson(devices(), [...pairedDevices().filter(({ id }) => id !== key.id), key]);
  return key;
}

export function witnessed(how: Exclude<How, "key">, asked: Asked, more: Partial<Approval> = {}): Approval {
  const { key, pkcs8 } = ownKey();
  const sig = sign("sha256", Buffer.from(textOf(asked)), { key: createPrivateKey({ key: Buffer.from(pkcs8, "base64"), format: "der", type: "pkcs8" }), dsaEncoding: "ieee-p1363" }).toString("base64");
  return { how, asked, key: key.id, sig, ...more };
}

const TRIAL = /[\\/](?:\.farm-test|temp|tmp)[\\/]/i;
export function noStandIn({ root }: Pick<Placed, "root">): void {
  if ((process.env.FARM_PRIVATE || process.env.FARM_TRANSCRIPTS) && !TRIAL.test(realpathSync(root))) throw new FarmError("A stand-in for the owner counts only for a trial project in a temp folder.", "Unset FARM_PRIVATE and FARM_TRANSCRIPTS: for a real project only he approves.");
}

export function knowKeys(placed: Placed, id: string): string[] {
  noStandIn(placed);
  const have = keysOf(placed);
  if (have.some((one) => one.id === id)) return [];
  const key = [ownKey().key, ...pairedDevices()].find((one) => one.id === id);
  if (!key) throw new FarmError("This approval is signed by a key nobody knows.", "Only a device the owner has paired, or this farm with his quoted words, can approve.");
  return [writeJson(keysFile(placed), [...have, key])];
}

export function saveHistory(placed: Placed, history: History): string { return writeJson(historyFile(placed, history.piece), history); }

export function startVersion(placed: Placed, piece: Piece, by: string, says: string): string[] {
  const history = historyOf(placed, piece.id);
  if (history.versions.length) return [];
  const files = filesOf(placed, piece);
  const at = now();
  const approval = witnessed("start", { piece: piece.id, round: null, does: "start", what: "version 1", files, words: "", at });
  const version: Version = { n: 1, by, says, at, files, approval };
  return [...knowKeys(placed, approval.key), saveHistory(placed, { ...history, versions: [version] })];
}
export const startVersions = (placed: Placed, by: string, says: string): string[] => piecesOf(placed).flatMap((piece) => startVersion(placed, piece, by, says));
