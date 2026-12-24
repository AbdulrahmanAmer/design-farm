import { getJson } from "./api";

interface Pair { id: string; privateKey: CryptoKey }
interface Device { paired: boolean; pin: boolean; may_set: boolean }
export interface Mine extends Pair { pin: boolean }
const STORE = "keys";
const open = () => new Promise<IDBDatabase>((done, fail) => {
  const asked = indexedDB.open("design-farm", 1);
  asked.onupgradeneeded = () => asked.result.createObjectStore(STORE);
  asked.onsuccess = () => done(asked.result);
  asked.onerror = () => fail(asked.error);
});
const wait = <T>(asked: IDBRequest<T>) => new Promise<T>((done, fail) => { asked.onsuccess = () => done(asked.result); asked.onerror = () => fail(asked.error); });
const base64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

export async function ask<T>(way: string, body: object): Promise<T> {
  const response = await fetch(`/api/${way}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const answer = await response.json() as { ok: true; data: T } | { ok: false; error: string; hint: string };
  if (!answer.ok) throw new Error(`${answer.error} ${answer.hint}`);
  return answer.data;
}

export async function myKey(): Promise<Mine | null> {
  const found = await wait<Pair | undefined>((await open()).transaction(STORE).objectStore(STORE).get("mine"));
  if (!found) return null;
  const { paired, pin, may_set } = await ask<Device>("device", { id: found.id });
  return paired && (pin || may_set) ? { ...found, pin } : null;
}

const HASH = "SHA-256";
export async function pair(): Promise<{ says: string; see(): Promise<boolean> }> {
  const { root } = await getJson<{ root: string }>("/api/studio");
  const { privateKey, publicKey } = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
  const spki = base64(await crypto.subtle.exportKey("spki", publicKey));
  const { id, says } = await ask<{ id: string; says: string }>("pair", { name: `${/Mobile/.test(navigator.userAgent) ? "phone" : "computer"}, ${root}`, spki });
  await wait((await open()).transaction(STORE, "readwrite").objectStore(STORE).put({ id, privateKey }, "mine"));
  return { says, see: async () => (await ask<Device>("device", { id })).paired };
}

export interface Wish { house: string; piece: string; does: "take" | "keep" | "wait" | "back"; what: string; words: string }
const signed = async (key: Pair, text: string) => base64(await crypto.subtle.sign({ name: "ECDSA", hash: HASH }, key.privateKey, new TextEncoder().encode(text)));
export const setPin = async (key: Pair, pin: string): Promise<unknown> => ask("pin", { id: key.id, pin, sig: await signed(key, JSON.stringify(["pin", key.id, pin])) });

export async function decide(key: Pair, wish: Wish, pin: string): Promise<string> {
  const { asked, text } = await ask<{ asked: object; text: string }>("decide/ask", wish);
  return (await ask<{ says: string }>("decide", { ...wish, asked, key: key.id, sig: await signed(key, text), pin })).says;
}
