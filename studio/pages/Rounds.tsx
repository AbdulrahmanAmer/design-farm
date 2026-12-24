import { useEffect, useState } from "react";
import { farmFile, useOp } from "../api";
import { decide, myKey, pair, setPin, type Mine as Owned, type Wish } from "../key";
import { Problem, Section } from "../parts";

interface Shown { ok: boolean; why: string[]; numbers: Record<string, number>; pictures: Record<string, string>; pages: Record<string, string>; unchecked?: string[] }
interface Candidate { id: string; by: string; says: string; shown?: Shown }
interface Open { n: number; why: string; checked?: string; now?: Shown; candidates: Candidate[]; waits: { words: string; at: string }[] }
interface Lost { id: string; number?: number; by: string; says: string; why: string; picture: string | null }
interface Told { house: string; root: string; piece: string; open: Open | null; versions: { n: number; by: string; says: string; at: string; picture: string | null; approved: string; he_said: string; he_typed: string | null; losers: Lost[] }[]; kept: { round: number; at: string; he_said: string; losers: Lost[] }[] }
interface House { id: string; name: string; root: string; pieces: { piece: string; version: number; open: number | null; ready: boolean }[] }

const WORDS: Record<string, string> = {
  contrast: "hard to read", "small-target": "keys too small for a finger", "small-text": "text too small", overflow: "text cut off", "nested-radius": "corners that do not fit",
  "optical-centre": "signs off centre", "slop-stack": "cards with too many edges", slop: "habits of machine design", pages: "faults on the pages",
};
const inWords = ({ numbers, unchecked = [] }: Shown): string => `${Object.entries(numbers).filter(([check, count]) => count && WORDS[check]).map(([check, count]) => `${count} ${WORDS[check]}`).join(", ") || "Nothing to complain about"}${unchecked.length ? `; not checked, ${unchecked.join("; ")}` : ""}`;
interface Seen { parts: { name: string; states: boolean; pages: number; naked: number; faults: number; alike: number; version: number }[]; counts: { sort: string; parts: number; looks: number; alike: number }[]; alike: { one: string; two: string; differs: string }[]; pages: { file: string; look: number }[]; red: { at: string; says: string }[]; drift: { file: string; says: string }[] }
const day = (at: string): string => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const nameOf = (piece: string): string => piece.replace(/^style-/, "the style ");

type Key = Owned | null;
type Ask = (does: Wish["does"], what: string, words: string, says: string) => void;


function Mine({ onPaired }: { onPaired(): void }) {
  const [says, setSays] = useState<string>();
  const [problem, setProblem] = useState<string>();
  const start = () => pair().then(({ says: line, see }) => {
    setSays(line);
    const again = () => void see().then((isMine) => (isMine ? onPaired() : setTimeout(again, 3000)), (error: Error) => setProblem(error.message));
    again();
  }, (error: Error) => setProblem(error.message));
  return (
    <div className="ds-round__mine">
      {says ? <p>Type this in any of your Claude chats, once: <strong className="ds-round__say">{says}</strong></p> : <><p>You can decide here once this device is yours.</p><button type="button" className="ds-round__key" onClick={() => void start()}>This device is mine</button></>}
      <Problem text={problem} />
    </div>
  );
}

function PinForm({ says, keyName, isNew, onPin, onLeave }: { says: string; keyName: string; isNew?: boolean; onPin(pin: string): Promise<unknown>; onLeave?(): void }) {
  const [pin, setValue] = useState("");
  const [isBusy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const send = () => { setBusy(true); setProblem(undefined); onPin(pin).catch((error: Error) => setProblem(error.message)).finally(() => { setBusy(false); setValue(""); }); };
  return (
    <form className="ds-round__pin" onSubmit={(event) => { event.preventDefault(); send(); }}>
      <label htmlFor="round-pin">{says}</label>
      <input id="round-pin" type="password" autoComplete={isNew ? "new-password" : "off"} autoFocus value={pin} onChange={(event) => setValue(event.target.value)} />
      <button type="submit" className="ds-round__key" disabled={isBusy || !pin}>{keyName}</button>
      {onLeave && <button type="button" className="ds-round__key ds-round__key--quiet" onClick={onLeave}>Leave it</button>}
      <Problem text={problem} />
    </form>
  );
}

function Picks({ label, value, all, onPick }: { label: string; value: string; all: [string, string][]; onPick(value: string): void }) {
  if (all.length < 2) return null;
  return <div className="ds-round__picks" role="group" aria-label={label}>{all.map(([id, name]) => <button key={id} type="button" className={`ds-round__pick${id === value ? " is-on" : ""}`} aria-pressed={id === value} onClick={() => onPick(id)}>{name}</button>)}</div>;
}

const SAID: Record<string, string> = { light: "Light", dark: "Dark", en: "English", ar: "Arabic", "390": "Phone", "1440": "Computer" };
const each = (keys: string[], at: number, by: string): [string, string][] => [...new Set(keys.map((key) => key.split(by)[at]))].map((one) => [one, SAID[one] ?? one]);

function Decide({ told, open, canPress, onAsk }: { told: Told; open: Open; canPress: boolean; onAsk: Ask }) {
  const [words, setWords] = useState("");
  const looks = Object.keys(open.now?.pictures ?? {});
  const pages = Object.keys(open.now?.pages ?? {});
  const [theme, setTheme] = useState(looks[0]?.split("-")[0] ?? "light");
  const [lang, setLang] = useState(looks[0]?.split("-")[1] ?? "en");
  const [width, setWidth] = useState("390");
  const [place, setPlace] = useState("part");
  const seen = [{ id: "", name: `Today, version ${told.versions[0]?.n ?? 1}`, says: "", shown: open.now }, ...open.candidates.filter(({ shown }) => shown?.ok).map(({ id, says, shown }, at) => ({ id, name: String(at + 1), says, shown }))];
  const red = open.candidates.filter(({ shown }) => shown && !shown.ok);
  const picture = (shown?: Shown) => (place === "part" ? shown?.pictures[`${theme}-${lang}-${width}`] : shown?.pages[`${place}|${theme}|${width}`]);
  return (
    <div className="ds-round">
      <div className="ds-round__bar">
        <Picks label="Where" value={place} all={[["part", "Alone"], ...each(pages, 0, "|").map(([file]): [string, string] => [file, `On ${file.split("/").pop()!.replace(/\.\w+$/, "")}`])]} onPick={setPlace} />
        <Picks label="Size" value={width} all={each(looks, 2, "-")} onPick={setWidth} />
        <Picks label="Theme" value={theme} all={each(looks, 0, "-")} onPick={setTheme} />
        {place === "part" && <Picks label="Language" value={lang} all={each(looks, 1, "-")} onPick={setLang} />}
      </div>
      <div className={`ds-round__row ds-round__row--${width === "390" ? "phone" : "wide"}`}>
        {seen.map(({ id, name, says, shown }) => (
          <article className="ds-round__one" key={id || "today"}>
            <header><h3 className={id ? "ds-round__number" : undefined}>{name}</h3>{says && <p>{says}</p>}</header>
            {picture(shown) && <a href={farmFile(picture(shown)!)} target="_blank" rel="noreferrer"><img src={`${farmFile(picture(shown)!)}?${open.checked}`} alt={`${name}, ${theme}`} /></a>}
            {id && canPress && <button type="button" className="ds-round__key" onClick={() => onAsk("take", id, words, `Take ${name}`)}>Take {name}</button>}
            {!id && canPress && <button type="button" className="ds-round__key ds-round__key--quiet" onClick={() => onAsk("keep", "", words, "Keep today's")}>Keep today's</button>}
            {shown && <p className="ds-round__small">{inWords(shown)}</p>}
          </article>
        ))}
      </div>
      {canPress && (
        <form className="ds-round__wait" onSubmit={(event) => { event.preventDefault(); onAsk("wait", "", words, "Not yet"); }}>
          <label htmlFor="round-words">Your words</label>
          <textarea id="round-words" rows={2} value={words} onChange={(event) => setWords(event.target.value)} />
          <button type="submit" className="ds-round__key ds-round__key--quiet" disabled={!words.trim()}>Not yet</button>
        </form>
      )}
      {open.waits.map(({ words: line, at }) => <p className="ds-round__small" key={at}>You said not yet: “{line}”</p>)}
      {red.length > 0 && <details className="ds-round__small"><summary>{red.length} sorted out by the numbers</summary>{red.map(({ id, shown }) => <p key={id}>{id.toUpperCase()}: {shown!.why.join("; ")}</p>)}</details>}
    </div>
  );
}

const picOf = ({ house, piece }: Told, name: string): string => `/house/${house}/${piece}/${name}`;
function Losers({ told, losers }: { told: Told; losers: Lost[] }) {
  return <ul className="ds-round__lost">{losers.map((one) => <li key={one.id}>{one.picture && <img src={picOf(told, one.picture)} alt="" loading="lazy" />}<p><b>{one.number ?? one.id.toUpperCase()}</b> {one.says} Not taken: {one.why}</p></li>)}</ul>;
}

function Past({ told, canPress, onAsk }: { told: Told; canPress: boolean; onAsk: Ask }) {
  return (
    <>
      <ol className="ds-round__past">
        {told.versions.map((one, at) => (
          <li key={one.n}>
            {one.picture && <img src={picOf(told, one.picture)} alt={`Version ${one.n}`} loading="lazy" />}
            <div>
              <h3>Version {one.n}{at === 0 ? ", today" : ""}</h3>
              <p>{day(one.at)}, made by {one.by}: {one.says}</p>
              <p>{one.he_said ? `You said: “${one.he_said}”` : `Approved: ${one.approved}`}</p>
              {one.he_typed && one.he_typed !== one.he_said && <details className="ds-round__small"><summary>His whole message</summary><p>{one.he_typed}</p></details>}
              {at > 0 && canPress && <button type="button" className="ds-round__key ds-round__key--quiet" onClick={() => onAsk("back", String(one.n), "", `Bring version ${one.n} back`)}>Bring this one back</button>}
              {one.losers.length > 0 && <Losers told={told} losers={one.losers} />}
            </div>
          </li>
        ))}
      </ol>
      {told.kept.map((one) => <div key={one.round}><p>{day(one.at)}, round {one.round}: today's stayed.{one.he_said ? ` You said: “${one.he_said}”` : ""}</p><Losers told={told} losers={one.losers} /></div>)}
    </>
  );
}

function Piece({ house, piece }: { house: House; piece: string }) {
  const [turn, setTurn] = useState(0);
  const [done, setDone] = useState<string>();
  const [mine, setMine] = useState<Key>();
  const see = () => void myKey().then(setMine, () => setMine(null));
  useEffect(see, []);
  const told = useOp<Told>("round_history", { project: house.root, piece }, turn);
  const onDone = (says: string) => { setDone(says); setTurn((at) => at + 1); };
  const [wish, setWish] = useState<{ wish: Omit<Wish, "house" | "piece">; says: string }>();
  const onAsk: Ask = (does, what, words, says) => setWish({ wish: { does, what, words }, says });
  const all = told.data;
  const canPress = Boolean(mine?.pin);
  return (
    <>
      <Section open>
        <p className="ds-muted"><a className="ds-action" href="#/rounds">Rounds</a> · {house.name}</p>
        <h1 className="ds-title">{nameOf(piece)}</h1>
        {done && <p className="ds-lede" role="status">{done}</p>}
        <Problem text={told.error} />
      </Section>
      {all?.open?.checked && <Decide key={all.open.checked} told={all} open={all.open} canPress={canPress} onAsk={onAsk} />}
      {mine && !mine.pin && <div className="ds-round__mine"><PinForm says="This device is yours. Choose a PIN of 6 signs or more. Only you know it, no chat ever asks for it." keyName="Set my PIN" isNew onPin={(pin) => setPin(mine, pin).then(see)} /></div>}
      {mine === null && all && (all.open?.checked || all.versions.length > 1) && <Mine onPaired={see} />}
      {all?.open && !all.open.checked && <Section label="Round" note={`No. ${all.open.n}`}><p>The candidates are being made; there is nothing to decide yet.</p></Section>}
      {all && <Section label="Versions" note="Newest first."><Past key={turn} told={all} canPress={canPress} onAsk={onAsk} /></Section>}
      {wish && mine && all && <PinForm key={wish.says} says={`${wish.says}? Your PIN`} keyName={wish.says} onLeave={() => setWish(undefined)} onPin={(pin) => decide(mine, { ...wish.wish, house: all.house, piece: all.piece }, pin).then((says) => { setWish(undefined); onDone(says); })} />}
    </>
  );
}

function Whole({ house }: { house: House }) {
  const { data, error } = useOp<Seen>("house", { project: house.root, limit: 200 });
  const looks = data?.pages.filter(({ look }) => look) ?? [];
  return (
    <>
      <Section open>
        <p className="ds-muted"><a className="ds-action" href="#/rounds">Rounds</a></p>
        <h1 className="ds-title">{house.name}</h1>
        <Problem text={error} />
      </Section>
      {data && <Section label="Looks in use" note="Counted, not judged."><table className="ds-round__table"><thead><tr><th>Sort</th><th>Parts</th><th>Looks</th><th>Nearly the same</th></tr></thead><tbody>{data.counts.map((one) => <tr key={one.sort}><th scope="row">{one.sort}</th><td>{one.parts}</td><td>{one.looks}</td><td>{one.alike}</td></tr>)}</tbody></table>{data.alike.map((one) => <p className="ds-round__small" key={one.one + one.two}>{one.one} and {one.two}: {one.differs} apart</p>)}</Section>}
      {data && <Section label="Parts" note={`${data.parts.length} in the house`}><table className="ds-round__table"><thead><tr><th>Part</th><th>Version</th><th>Pages</th><th>To settle</th></tr></thead><tbody>{data.parts.map((one) => <tr key={one.name}><th scope="row"><a className="ds-action" href={`#/rounds/${house.id}/${one.name}`}>{one.name}</a></th><td>{one.version || "none"}</td><td>{one.pages}</td><td>{one.naked + one.faults + one.alike + (one.states ? 0 : 1)}</td></tr>)}</tbody></table></Section>}
      {data && (looks.length > 0 || data.red.length > 0 || data.drift.length > 0) && <Section label="To settle">{looks.map(({ file, look }) => <p key={file}>{file}: {look} look(s) of its own</p>)}{data.red.map(({ at, says }) => <p key={at + says}>{at}: {says}</p>)}{data.drift.map(({ file, says }) => <p key={file}>{file} {says}</p>)}</Section>}
    </>
  );
}

export function Rounds({ house: id, piece }: { house?: string; piece?: string }) {
  const all = useOp<{ houses: House[] }>("round_history", {});
  const houses = all.data?.houses ?? [];
  const house = houses.find((one) => one.id === id);
  if (house && piece) return <Piece house={house} piece={piece} />;
  if (house) return <Whole house={house} />;
  const waiting = houses.flatMap((one) => one.pieces.filter(({ ready }) => ready).map((entry) => ({ house: one, ...entry })));
  return (
    <>
      <Section open>
        <h1 className="ds-title">Rounds</h1>
        <p className="ds-lede">{waiting.length ? "Look, and press one key." : all.data ? "Nothing waits for you." : ""}</p>
        <Problem text={all.error} />
      </Section>
      {waiting.length > 0 && <Section label="Waits for you"><ul className="ds-round__list">{waiting.map((one) => <li key={one.house.id + one.piece}><a className="ds-round__key" href={`#/rounds/${one.house.id}/${one.piece}`}>{nameOf(one.piece)}, {one.house.name}</a></li>)}</ul></Section>}
      {houses.map((one) => <Section key={one.id} label={one.name} note={<a className="ds-action" href={`#/rounds/${one.id}`}>The whole house</a>}><ul className="ds-round__list">{one.pieces.map(({ piece: name, version }) => <li key={name}><a className="ds-round__pick" href={`#/rounds/${one.id}/${name}`}>{nameOf(name)} {version || "new"}</a></li>)}</ul></Section>)}
    </>
  );
}
