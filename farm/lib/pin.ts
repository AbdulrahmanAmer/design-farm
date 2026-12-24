import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { FarmError } from "../ops.ts";
import { privateDir, writeJson } from "./witness.ts";

interface Kept { salt: string; hash: string; wrong: number; until: number }
const SHORTEST = 6;
const LONGEST = 32;
const TRIES = 5;
const LOCKED_MS = 36e5;
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 2 ** 27 };
const STEPS = "01234567890987654321";

const file = (): string => join(privateDir(), "pin.json");
const read = (): Kept | null => (existsSync(file()) ? JSON.parse(readFileSync(file(), "utf8")) as Kept : null);
const hashOf = (pin: string, salt: string): Buffer => scryptSync(pin.normalize("NFKC"), Buffer.from(salt, "base64"), 32, COST);

export const hasPin = (): boolean => read() !== null;

export function setPin(pin: string): void {
  if (hasPin()) throw new FarmError("A PIN is set already.", "Only the one who knows it can go on.");
  if (pin.length < SHORTEST || pin.length > LONGEST) throw new FarmError(`A PIN has ${SHORTEST} to ${LONGEST} signs.`, "Choose another one.");
  if (new Set(pin).size < 3 || STEPS.includes(pin)) throw new FarmError("That PIN is too easy to guess.", "Choose another one.");
  const salt = randomBytes(16).toString("base64");
  writeJson(file(), { salt, hash: hashOf(pin, salt).toString("base64"), wrong: 0, until: 0 } satisfies Kept);
}

export function mustKnowPin(pin: string, now = Date.now()): void {
  const kept = read();
  if (!kept) throw new FarmError("No PIN is set, so no key counts yet.", "He sets it in the Studio, right after he made the device his. Until then only words he typed count.");
  if (now < kept.until) throw new FarmError("Locked: five wrong PINs.", `It opens again at ${new Date(kept.until).toISOString().slice(11, 16)} UTC. Words he typed still count.`);
  const wrong = kept.until ? 1 : kept.wrong + 1;
  writeJson(file(), { ...kept, wrong, until: wrong >= TRIES ? now + LOCKED_MS : 0 });
  if (!pin || pin.length > LONGEST || !timingSafeEqual(hashOf(pin, kept.salt), Buffer.from(kept.hash, "base64"))) throw new FarmError("That is not the PIN.", wrong >= TRIES ? "Locked for an hour." : `${TRIES - wrong} tries left.`);
  writeJson(file(), { ...kept, wrong: 0, until: 0 });
}
