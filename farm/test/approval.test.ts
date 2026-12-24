import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { webcrypto } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { namesChoice } from "../lib/answer.ts";
import { DESK, pinText } from "../lib/desk.ts";
import { whereHeSaid } from "../lib/owner.ts";
import { mustKnowPin } from "../lib/pin.ts";
import { filesIn, openRound, saveRound } from "../lib/round.ts";
import { call, type Op } from "../ops.ts";
import { houseNew } from "../ops/house.ts";
import { roundOps } from "../ops/round.ts";
import { readHouse, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { gate } from "../../houses/react-vite/house/maker/gate.ts";
import { historyFile, historyOf } from "../../houses/react-vite/house/maker/versions.ts";
import { slugOf } from "../lib/house.ts";
import { makeSandbox } from "./sandbox.ts";

const sandbox = makeSandbox("approval");
const { root } = sandbox;
const CHATS = join(root, ".chats");
process.env.FARM_PRIVATE = join(root, ".private");
process.env.FARM_TRANSCRIPTS = CHATS;
const DIR = "houses/try";
const at = (file: string) => join(root, DIR, file);
const START = `${at(".")}-start`;
const SESSION = "chat";
let placed: Placed;

const HUMAN = { type: "user", entrypoint: "cli", origin: { kind: "human" } };
function typed(text: string, when = Date.now(), more: object = HUMAN): void {
  mkdirSync(join(CHATS, "one"), { recursive: true });
  writeFileSync(join(CHATS, "one", `${SESSION}.jsonl`), `${JSON.stringify({ ...more, sessionId: SESSION, timestamp: new Date(when).toISOString(), message: { role: "user", content: text } })}\n`, { flag: "a" });
}
const farm = (name: string, input: object) => call(roundOps.find((one: Op) => one.name === name)!, { project: DIR, piece: "button", ...input }, { root });
const git = (...args: string[]) => execFileSync("git", ["-C", at("."), "-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.safecrlf=false", ...args], { stdio: "ignore", timeout: 30000 });

async function shownRound(ids: readonly string[]): Promise<void> {
  for (const id of ids) {
    const tried = await farm("round_try", { id, by: "a test", says: `Idea ${id}.` });
    assert.ok(tried.ok, JSON.stringify(tried));
  }
  const round = openRound(placed, "button")!;
  const folder = at(`house/rounds/button/${round.n}`);
  const shown = (files: Record<string, string>) => ({ ok: true, why: [], numbers: {}, pictures: {}, pages: {}, files });
  for (const one of round.candidates) {
    writeFileSync(join(folder, one.id, "button.css"), `${readFileSync(join(folder, one.id, "button.css"), "utf8")}.ds-btn--${one.id} { gap: 0; }\n`);
    one.shown = shown(filesIn(join(folder, one.id)));
  }
  saveRound(placed, { ...round, now: shown(round.today), checked: new Date(Date.now() - 1000).toISOString() });
}

before(async () => {
  const made = await call(houseNew, { dir: DIR, name: "Try", recipe: "quiet-ink" }, { root });
  assert.ok(made.ok, JSON.stringify(made));
  git("init", "-q"); git("add", "-A"); git("commit", "-qm", "start");
  cpSync(at("."), START, { recursive: true });
  placed = readHouse(at("house.json"));
});
beforeEach(() => {
  rmSync(CHATS, { recursive: true, force: true });
  rmSync(at("."), { recursive: true });
  cpSync(START, at("."), { recursive: true });
});
after(() => sandbox.dispose());
const versions = () => historyOf(placed, "button").versions;
const red = () => gate(placed).red.map(({ says }) => says).join("\n");

async function secondVersion(): Promise<void> {
  await shownRound(["a"]);
  typed("take a, it is calmer");
  const taken = await farm("round_decide", { does: "take", what: "a", words: "take a, it is calmer", session: SESSION });
  assert.ok(taken.ok, JSON.stringify(taken));
  git("add", "-A"); git("commit", "-qm", "version 2");
}

test("words about something else bring nothing back", async () => {
  await secondVersion();
  const words = "when we are done with that, I want you to go properly clean up";
  typed(words, Date.now() - 36e5);
  typed(words);
  const answer = await farm("round_decide", { does: "back", what: "1", words });
  assert.ok(!answer.ok, "an unrelated sentence brought version 1 back");
  assert.equal(versions().length, 2);
});

test("he answers by number, also in a longer answer; talk about something else names nothing", () => {
  const take = (text: string, what = "b", number = "2", only = false) => namesChoice(text, { does: "take", what, piece: "button", labels: [what, number], only });
  for (const text of ["2", "take 2", "Take number 2, the first is too loud", "I take 1 and 2", "I'll take 1, 2 and 4 please", "1 and 2", "ok yes 2", "Looks good. Take b.", "take the 2 for the key", "go with 2!"]) assert.ok(take(text), text);
  for (const text of ["yes", "ok go on", "don't take 2", "I would not take 2", "never use 2", "take 1, not 2", "should I take 2?", "take 2 days off", "take 1, 2 looks like sweets", "1. fix the login\n2. clean up", "2 is ugly", "the 2 of them", "when we are done with that, I want you to go properly clean up", "take 20", "take the button"]) assert.ok(!take(text), text);
  assert.ok(!take("take a look at the phone", "a", "1"), "a word is no letter");
  assert.ok(!take("I want a button", "a", "1"));
  assert.ok(take("take the new button", "a", "1", true), "one candidate: the part's name is enough");
  const keep = (text: string) => namesChoice(text, { does: "keep", what: "", piece: "button", labels: [], only: false });
  for (const text of ["keep today's", "keep the button as it is", "Keep today, the green is too pale"]) assert.ok(keep(text), text);
  for (const text of ["keep going", "keep it", "don't keep the button", "keep today?"]) assert.ok(!keep(text), text);
  const back = (text: string) => namesChoice(text, { does: "back", what: "1", piece: "button", labels: [], only: false });
  for (const text of ["bring the button back to version 1", "button 1 back please", "Put back version 1 of the button."]) assert.ok(back(text), text);
  for (const text of ["bring it back", "go back to the button page", "bring the button back to version 12", "do not bring the button back to version 1", "back to version 1 of the card"]) assert.ok(!back(text), text);
});

const say = (does: string, what: string, words: string, session: string | undefined = SESSION) => farm("round_decide", { does, what, words, session });
const no = async (answer: Promise<Awaited<ReturnType<typeof farm>>>, says: RegExp) => { const got = await answer; assert.ok(!got.ok, "let through"); assert.match(`${got.error} ${got.hint}`, says); };

test("words count only as an answer: after it was shown, naming the choice, unshortened, and never the farm's own", async () => {
  await shownRound(["a", "b"]);
  typed("take 2", Date.now() - 6e4);
  await no(say("take", "b", "take 2"), /has not typed "take 2" since the round was shown/);
  typed("take 2", Date.now() + 36e5);
  await no(say("take", "b", "take 2"), /has not typed/);
  typed("looks good, go on with everything");
  await no(say("take", "b", "looks good, go on with everything"), /does not name this choice: take 2\. .*Ask him/s);
  typed("please don't take 2");
  await no(say("take", "b", "take 2"), /does not name this choice/);
  typed("Thanks. I take 1 and 3 and the rest later");
  await no(say("take", "b", "I take 1 and 3"), /does not name this choice/);
  await no(say("keep", "", "I take 1 and 3"), /does not name this choice/);
  await no(farm("round_decide", { does: "take", what: "a", words: "1" }), /only with the session/);
  assert.equal(versions().length, 1);
  const taken = await say("take", "1", "I take 1 and 3");
  assert.ok(taken.ok, JSON.stringify(taken));
  const [, second] = versions();
  assert.equal(second.approval.asked.message, "Thanks. I take 1 and 3 and the rest later", "the whole message stands in the history");
  assert.ok(Math.abs(Date.parse(second.approval.asked.said!) - Date.now()) < 6e4);
  assert.equal(second.approval.asked.words, "I take 1 and 3");
  assert.deepEqual(second.losers!.map(({ id, number }) => [id, number]), [["b", 2]], "the loser keeps the number he saw");
  assert.equal(red(), "");
  const file = historyFile(placed, "button");
  const old = readFileSync(file, "utf8");
  writeFileSync(file, old.replace("the rest later", "all the rest"));
  assert.match(red(), /version 2 carries no true approval/, "the message is under the signature");
  writeFileSync(file, old);
});

test("back: only words that name the part and the version, typed after the version it replaces", async () => {
  typed("bring the button back to version 1", Date.now() - 6e4);
  await secondVersion();
  await no(say("back", "1", "bring the button back to version 1"), /has not typed/);
  typed("bring the button back to version 1");
  await no(say("back", "2", "bring the button back to version 1"), /does not name this choice/);
  const answer = await say("back", "1", "bring the button back to version 1");
  assert.ok(answer.ok, JSON.stringify(answer));
  assert.equal(versions().length, 3);
  assert.equal(red(), "");
});

type Pair = webcrypto.CryptoKeyPair;
const PRIVATE = join(root, ".private");
test("a chat file the system stamped a moment before the question still counts", () => {
  const asked = Date.now();
  typed("take a, it is calmer", asked + 1);
  const stamp = new Date(asked - 20);
  utimesSync(join(CHATS, "one", `${SESSION}.jsonl`), stamp, stamp);
  assert.ok(whereHeSaid("take a, it is calmer", new Date(asked).toISOString()));
});

const PIN = "a7-trial";
async function ownDevice(): Promise<{ id: string; sign(text: string): Promise<string> }> {
  const { privateKey, publicKey } = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]) as Pair;
  const spki = Buffer.from(await webcrypto.subtle.exportKey("spki", publicKey)).toString("base64");
  const { id, says } = DESK.pair({ name: "a trial", spki }, root) as { id: string; says: string };
  assert.deepEqual(DESK.device({ id }, root), { paired: false, pin: existsSync(join(PRIVATE, "pin.json")), may_set: false });
  typed(says);
  DESK.device({ id }, root);
  return { id, sign: async (text) => Buffer.from(await webcrypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(text))).toString("base64") };
}
const press = async (mine: Awaited<ReturnType<typeof ownDevice>>, pin: string) => {
  const wish = { house: slugOf(placed), piece: "button", does: "take", what: "b", words: "" };
  const { asked, text } = DESK["decide/ask"](wish, root) as { asked: object; text: string };
  return DESK.decide({ ...wish, asked, key: mine.id, sig: await mine.sign(text), pin }, root) as { version: number };
};

test("the key in the Studio needs his PIN: none set, a wrong one, five wrong ones", async () => {
  await shownRound(["a", "b"]);
  const mine = await ownDevice();
  await assert.rejects(press(mine, ""), /No PIN is set, so no key counts yet/);
  const set = async (pin: string, by = mine) => DESK.pin({ id: mine.id, pin, sig: await by.sign(pinText(mine.id, pin)) }, root);
  await assert.rejects(set("12345"), /6 to 32/);
  await assert.rejects(set("123456"), /too easy/);
  await assert.rejects(set("111111"), /too easy/);
  const stranger = await ownDevice();
  await assert.rejects(set(PIN, stranger), /not his/);
  await set(PIN);
  await assert.rejects(set("another-one"), /set already/);
  const kept = readdirSync(PRIVATE).map((file) => readFileSync(join(PRIVATE, file), "utf8")).join("\n");
  assert.ok(!kept.includes(PIN) && !kept.includes(Buffer.from(PIN).toString("base64")), "only a hash is kept");
  await assert.rejects(press(mine, ""), /not the PIN\. *$/);
  for (let left = 3; left > 0; left--) await assert.rejects(press(mine, "wrong-one"), (error: { hint: string }) => error.hint === `${left} tries left.`);
  await assert.rejects(press(mine, "wrong-one"), (error: { hint: string }) => error.hint === "Locked for an hour.");
  await assert.rejects(press(mine, PIN), /Locked: five wrong PINs/);
  assert.equal(versions().length, 1);
  assert.throws(() => mustKnowPin("wrong-one", Date.now() + 61 * 60000), (error: { hint: string }) => error.hint === "4 tries left.");
  mustKnowPin(PIN, Date.now() + 61 * 60000);
  const { version } = await press(mine, PIN);
  assert.equal(version, 2);
  assert.equal(versions()[1].approval.how, "key");
  assert.equal(red(), "");
  const everything = [at("house/history/button/history.json"), at("house/history/keys.json")].map((file) => readFileSync(file, "utf8")).join("\n");
  assert.ok(!everything.includes(PIN));
});
