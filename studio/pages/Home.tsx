/** Farm home: what the farm holds, what came in last, what to do next. The remix direction "ledger", on live numbers. */
import { AXES, type Page, type Row, useOp } from "../api";
import { day, list, Problem, Section } from "../parts";

type Status = {
  refs: number; facets: Record<string, number>; looks: number; recipes: number; components: number; languages: number;
  last_reference: { id: string; title: string; harvested: string } | null; drift: string[];
};
type Gave = { facets: string[]; recipes: string[]; components: string[]; languages: string[] };

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const words = (n: number) => WORDS[n] ?? n.toLocaleString("en");
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
const PLURAL: Record<string, string> = { palette: "Palettes", depth: "Depths", shape: "Shapes", type: "Types", density: "Densities" };

/* The pen ring round the total: the one irregular shape on the page (drawn for the ledger direction). */
const RING = "M41.6 42.5C43.3 41.5 48 38.6 51.8 36.7C55.7 34.9 60 33.1 64.7 31.4C69.5 29.8 74.8 28.2 80.5 26.7C86.2 25.3 92.3 23.8 98.9 22.5C105.5 21.2 112.6 20 120.2 18.9C127.8 17.9 135.7 17 144.4 16.2C153.1 15.4 161.5 14.7 172.3 14.2C183 13.6 195.8 13.2 208.8 12.9C221.7 12.6 238.2 12.4 249.8 12.4C261.4 12.4 269.4 12.6 278.3 12.9C287.2 13.3 295.3 13.8 303 14.4C310.8 15 318.1 15.8 325 16.7C331.9 17.6 338.3 18.7 344.4 19.9C350.4 21.1 356.1 22.4 361.3 23.9C366.5 25.3 371.2 26.9 375.6 28.7C379.9 30.4 383.9 32.2 387.3 34.3C390.6 36.3 393.6 38.6 395.8 41.2C398.1 43.7 399.7 46.4 400.8 49.5C402 52.6 402.6 56.3 402.8 60C403 63.8 402.7 68.5 402 71.8C401.3 75 400.1 77.1 398.4 79.6C396.7 82.1 394.6 84.4 391.9 86.7C389.2 89 385.9 91.3 382.1 93.4C378.3 95.6 373.9 97.6 369 99.5C364.1 101.4 358.7 103.2 352.8 104.9C346.9 106.5 340.4 108 333.5 109.4C326.6 110.8 319.3 112 311.4 113.1C303.5 114.2 295.2 115.2 286.1 116C277 116.8 268.2 117.5 257 118C245.7 118.6 232 119.1 218.6 119.4C205.1 119.7 188.2 119.9 176.2 119.9C164.2 119.9 155.8 119.6 146.6 119.3C137.4 118.9 129 118.4 120.9 117.7C112.8 117.1 105.2 116.3 98.1 115.3C90.9 114.3 84.2 113.2 78 112C71.7 110.7 65.8 109.3 60.4 107.8C55.1 106.3 50.1 104.6 45.6 102.8C41.1 101 37 99.1 33.5 96.9C30 94.7 27 92.3 24.7 89.7C22.3 87 20.7 84.3 19.5 81C18.3 77.7 17.7 73.8 17.4 69.9C17.1 66 17.3 61.1 18 57.7C18.7 54.2 19.8 51.9 21.6 49.2C23.3 46.5 25.5 43.9 28.4 41.4C31.2 38.9 34.7 36.4 38.7 34.1C42.7 31.8 47.4 29.6 52.5 27.5C57.6 25.4 63.3 23.5 69.5 21.7C75.7 19.9 86.3 17.5 89.6 16.7L89.5 15.8C86.1 16.6 75.4 18.6 69.1 20.2C62.8 21.8 57 23.5 51.7 25.4C46.4 27.3 41.6 29.3 37.3 31.5C33 33.6 29.2 35.9 26 38.5C22.8 41 20 43.7 17.9 46.8C15.8 49.8 14.3 52.7 13.4 56.6C12.6 60.6 12.4 65.9 12.9 70.2C13.4 74.5 14.6 79 16.3 82.5C18.1 86 20.5 88.4 23.2 91.1C25.9 93.8 29 96.1 32.5 98.5C36.1 100.8 40.1 103.1 44.6 105.2C49.1 107.2 54.1 109.1 59.6 110.8C65 112.5 70.9 114 77.3 115.4C83.6 116.7 90.4 117.9 97.6 119C104.8 120 112.4 120.9 120.5 121.6C128.7 122.4 137.2 122.9 146.4 123.4C155.7 123.8 164.2 124.1 176.2 124.1C188.3 124.2 205.2 124 218.7 123.7C232.2 123.4 245.9 123 257.2 122.4C268.5 121.9 277.4 121.3 286.5 120.5C295.6 119.7 304 118.8 312 117.8C320 116.7 327.4 115.5 334.5 114.2C341.5 112.9 348 111.4 354.1 109.8C360.2 108.1 365.8 106.4 370.9 104.5C376 102.6 380.7 100.6 384.8 98.4C388.9 96.2 392.6 93.8 395.7 91.3C398.8 88.7 401.4 85.9 403.4 82.9C405.3 79.8 406.7 76.9 407.4 73C408.1 69.1 408.1 63.8 407.6 59.7C407 55.5 405.7 51.3 404 48C402.3 44.7 399.9 42.3 397.3 39.8C394.7 37.2 391.7 34.9 388.2 32.7C384.8 30.4 380.9 28.2 376.6 26.3C372.2 24.3 367.4 22.5 362.1 20.9C356.9 19.3 351.2 17.8 345.1 16.5C339 15.2 332.4 14 325.5 13C318.5 12 311.2 11.2 303.4 10.5C295.5 9.8 287.4 9.3 278.5 8.9C269.5 8.5 261.4 8.2 249.8 8.2C238.2 8.1 221.6 8.3 208.7 8.6C195.7 8.9 182.8 9.3 172.1 9.8C161.3 10.3 152.7 10.9 144 11.6C135.2 12.4 127.2 13.3 119.5 14.3C111.9 15.3 104.7 16.4 98 17.7C91.3 19 85 20.5 79.2 22.1C73.4 23.8 68.1 25.7 63.3 27.7C58.5 29.7 54.1 31.8 50.4 34.1C46.7 36.4 42.5 40.4 40.9 41.7Z";

/** What a reference gave the farm, as the slip and the journal say it: "palettes ink, porcelain; depth glass-still". */
function brought(gave?: Gave): [string, string][] {
  if (!gave) return [];
  const rows: [string, string][] = AXES.flatMap((axis): [string, string][] => {
    const ids = gave.facets.filter((f) => f.startsWith(axis + "/")).map((f) => f.slice(axis.length + 1));
    return ids.length ? [[plural(ids.length, axis), ids.join(", ")]] : [];
  });
  if (gave.components.length) rows.push([plural(gave.components.length, "component"), gave.components.slice(0, 6).join(", ") + (gave.components.length > 6 ? ", …" : "")]);
  if (gave.languages.length) rows.push([plural(gave.languages.length, "language"), gave.languages.join(", ")]);
  return rows;
}

export function Home() {
  const status = useOp<Status>("status");
  const s = status.data;
  const facets = useOp<Page>("list", { kind: "facet", limit: 200 }).data?.items ?? [];
  const refs = useOp<Page>("list", { kind: "reference", limit: 200 }).data?.items ?? [];
  const recipes = useOp<Page>("list", { kind: "recipe", limit: 200 }).data?.items ?? [];
  const last = useOp<Row & { gave: Gave }>(s?.last_reference ? "get" : null, { kind: "reference", id: s?.last_reference?.id });
  if (!s) return <Section open><Problem text={status.error} /></Section>;
  const newest = [...refs].sort((a, b) => String(b.harvested).localeCompare(String(a.harvested)) || b.id.localeCompare(a.id));
  return (
    <>
      <Section open>
        <h1 className="ds-hero">
          <span className="ds-hero__line">{words(s.refs)} references in,</span>{" "}
          <span className="ds-hero__line">
            <span className="ds-hero__ring">
              {s.looks.toLocaleString("en")} looks
              <svg className="ds-hero__ring-mark" viewBox="0 0 420 130" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={RING} /></svg>
            </span>{" "}
            out.
          </span>
        </h1>
        <div className="ds-ledger__open">
          <p className="ds-lede">
            {AXES.map((a) => `${words(s.facets[a]).toLowerCase()} ${PLURAL[a].toLowerCase()}`).join(", ").replace(/, ([^,]*)$/, " and $1").replace(/^./, (c) => c.toUpperCase())}.
            Any facet combines with any other, so the farm holds looks that no single reference had.
          </p>
          <nav className="ds-actions" aria-label="Next steps">
            <a className="ds-action ds-action--primary" href="#/tools/harvest">Harvest a reference</a>
            <a className="ds-action" href="#/styles">Open the Mixer</a>
            <a className="ds-action" href="#/tools/remix">Remix a reference</a>
          </nav>
          {s.last_reference && (
            <aside className="ds-slip is-current" aria-labelledby="slip-title">
              <p className="ds-slip__stub"><span className="ds-slip__no-label">No.</span> <span className="ds-slip__no">{s.last_reference.id.slice(0, 3)}</span></p>
              <div className="ds-slip__body">
                <p className="ds-slip__kicker">Last entry</p>
                <h2 className="ds-slip__title" id="slip-title"><a className="ds-action ds-action--quiet" href={"#/references/" + s.last_reference.id}>{s.last_reference.title}</a></h2>
                <p className="ds-slip__date">Harvested <time dateTime={s.last_reference.harvested}>{day(s.last_reference.harvested)}</time></p>
                <dl className="ds-slip__brought">
                  {brought(last.data?.gave).slice(0, 3).map(([k, v]) => <div className="ds-slip__row" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
                </dl>
              </div>
            </aside>
          )}
        </div>
      </Section>

      <Section label="Holdings" note="Five axes, multiplied.">
        <ol className="ds-sum">
          {AXES.map((axis, i) => (
            <li className="ds-sum__row" key={axis}>
              <span className="ds-sum__op">{i ? "×" : ""}</span>
              <span className="ds-sum__figure">{s.facets[axis]}</span>
              <span className="ds-sum__label">{PLURAL[axis]}</span>
              <span className="ds-sum__names">{list(facets.filter((f) => f.axis === axis).map((f) => f.title))}</span>
            </li>
          ))}
          <li className="ds-sum__row ds-sum__row--total">
            <span className="ds-sum__op">=</span>
            <span className="ds-sum__figure">{s.looks.toLocaleString("en")}</span>
            <span className="ds-sum__label">Looks</span>
            <span className="ds-sum__names">{AXES.map((a) => s.facets[a]).join(" × ")}</span>
          </li>
        </ol>
      </Section>

      <Section label="Entries" note={`${words(s.refs)} references, newest first.`}>
        <ol className="ds-journal" reversed>
          {newest.slice(0, 8).map((r, i) => (
            <li className={"ds-journal__row" + (i === 0 ? " is-current" : "")} key={r.id} aria-current={i === 0 ? "true" : undefined}>
              <time className="ds-journal__date" dateTime={String(r.harvested)}>{day(String(r.harvested), "short")}</time>
              <span className="ds-journal__no">{r.id.slice(0, 3)}</span>
              <span className="ds-journal__title"><a className="ds-action ds-action--quiet" href={"#/references/" + r.id}>{r.title}</a>{i === 0 && <span className="ds-journal__flag">latest</span>}</span>
              <span className="ds-journal__brought">{r.role === "baseline" ? "kept as a baseline" : ""}</span>
            </li>
          ))}
        </ol>
        {newest.length > 8 && <p className="ds-muted"><a className="ds-action" href="#/references">All {s.refs} references</a></p>}
      </Section>

      <Section label="Also on the books">
        <ul className="ds-sum ds-sum--plain">
          <li className="ds-sum__row"><span className="ds-sum__op" /><span className="ds-sum__figure">{s.recipes}</span><span className="ds-sum__label"><a className="ds-action" href="#/recipes">Recipes</a></span><span className="ds-sum__names">{list(recipes.map((r) => r.id))}</span></li>
          <li className="ds-sum__row"><span className="ds-sum__op" /><span className="ds-sum__figure">{s.components}</span><span className="ds-sum__label"><a className="ds-action" href="#/components">Components</a></span><span className="ds-sum__names">role-only: each reads the recipe's roles and nothing else</span></li>
          <li className="ds-sum__row"><span className="ds-sum__op" /><span className="ds-sum__figure">{s.languages}</span><span className="ds-sum__label"><a className="ds-action" href="#/languages">Languages</a></span><span className="ds-sum__names">whole design languages, for projects that cannot import the farm</span></li>
        </ul>
      </Section>

      {s.drift.length > 0 && (
        <Section label="Out of balance" note="The registry and the files disagree.">
          {s.drift.map((d) => <Problem key={d} text={d} />)}
        </Section>
      )}
    </>
  );
}
