import { createPublicKey, randomInt, verify } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { FarmError } from "../ops.ts";
import { whereHeSaid } from "./owner.ts";
import { hasPin, mustKnowPin, setPin } from "./pin.ts";
import { projectOf } from "./projects.ts";
import { approvalByKey, askedOf, decide, NOBODY, type Wish } from "./round.ts";
import { addDevice, idOf, noStandIn, now, pairedDevices } from "./witness.ts";
import type { Placed } from "../../houses/react-vite/house/maker/config.ts";
import { isGenuine, textOf, type Asked, type Key } from "../../houses/react-vite/house/maker/versions.ts";

interface Waiting { name: string; spki: string; says: string; at: string }
const waiting = new Map<string, Waiting>();
const KEEP = 15 * 60000;

const need = (id: unknown): Placed => {
  const placed = typeof id === "string" ? projectOf(id) : null;
  if (!placed) throw new FarmError("This farm does not know that house.", "farm round_try or round_check for the project makes it known.");
  return placed;
};
const text = (value: unknown, longest = 2000): string => (typeof value === "string" ? value.slice(0, longest) : "");
const wishIn = (raw: Record<string, unknown>): Wish => {
  const does = text(raw.does);
  if (!["take", "keep", "wait", "back"].includes(does)) throw new FarmError(`"${does}" is no decision.`, "take, keep, wait or back.");
  return { piece: text(raw.piece, 100), does: does as Wish["does"], what: text(raw.what, 100), words: text(raw.words) };
};

function isHis(id: string): boolean {
  const one = waiting.get(id);
  if (one && whereHeSaid(one.says, one.at)) { waiting.delete(id); addDevice(one.name, one.spki); }
  return pairedDevices().some((key) => key.id === id);
}

const FRESH = 15 * 60000;
const device = (id: string): Key => {
  const found = pairedDevices().find((key) => key.id === id);
  if (!found) throw new FarmError("This device is not his.", NOBODY);
  return found;
};
const isSigned = (says: string, key: Key, sig: string): boolean => verify("sha256", Buffer.from(says), { key: createPublicKey({ key: Buffer.from(key.spki, "base64"), format: "der", type: "spki" }), dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64"));
export const pinText = (id: string, pin: string): string => JSON.stringify(["pin", id, pin]);

type Desk = (raw: Record<string, unknown>, root: string) => unknown;
export const DESK: Readonly<Record<string, Desk>> = {
  "device": ({ id }) => {
    const paired = isHis(text(id, 40));
    return { paired, pin: hasPin(), may_set: paired && !hasPin() && Date.now() - Date.parse(device(text(id, 40)).at) < FRESH };
  },
  "pin": ({ id, pin, sig }) => {
    const key = device(text(id, 40));
    if (!isSigned(pinText(key.id, text(pin, 64)), key, text(sig, 200))) throw new FarmError("This device is not his.", NOBODY);
    if (Date.now() - Date.parse(key.at) > FRESH) throw new FarmError("The PIN is set right after a device was made his.", "Make the device his again: he types its line in a chat.");
    setPin(text(pin, 64));
    return { pin: true };
  },
  "pair": ({ name, spki }) => {
    const key = text(spki, 400);
    const id = idOf(key);
    for (const [one, { at }] of waiting) if (Date.now() - Date.parse(at) > KEEP) waiting.delete(one);
    const says = `this device is mine ${randomInt(1000, 9999)}`;
    waiting.set(id, { name: text(name, 60) || "a device", spki: key, says, at: now() });
    return { id, says };
  },
  "decide/ask": (raw) => { const asked = askedOf(need(raw.house), wishIn(raw)); return { asked, text: textOf(asked) }; },
  "decide": (raw, root) => {
    const placed = need(raw.house);
    const wish = wishIn(raw);
    const key = device(text(raw.key, 40));
    const approval = approvalByKey(placed, wish, { asked: raw.asked as Asked, key: key.id, sig: text(raw.sig, 200) });
    if (!isGenuine(approval, [key])) throw new FarmError("This device is not his.", NOBODY);
    noStandIn(placed);
    mustKnowPin(text(raw.pin, 64));
    const { says, version } = decide(root, placed, wish, approval);
    return { says, version };
  },
};

export function pictureAt(url: string): string | null {
  const [, id, piece, name] = /^\/house\/([a-z0-9-]+)\/([a-z0-9-]+)\/([a-z0-9-]+\.png)$/.exec(url) ?? [];
  const placed = id ? projectOf(id) : null;
  if (!placed) return null;
  const file = join(placed.root, placed.house.house, "history", piece, name);
  return existsSync(file) && statSync(file).isFile() ? file : null;
}
