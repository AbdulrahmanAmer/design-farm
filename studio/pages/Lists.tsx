/** References, Recipes, Languages and Remix runs: a ruled list, and one entry in full. */
import { useEffect, useState } from "react";
import { AXES, farmFile, getJson, type Mix, type Page, type Row, useOp } from "../api";
import { day, Facts, FileFrame, list, Problem, Prose, Section, Stage, useMix } from "../parts";

const IMAGE = /\.(png|jpe?g|webp|gif)$/i;

type Ref = Row & { origin: string; harvested: string; file: string; state?: string; notes: string | null; gave: { facets: string[]; recipes: string[]; components: string[]; languages: string[] } };

export function References({ id }: { id?: string }) {
  const refs = useOp<Page>("list", { kind: "reference", limit: 200 });
  const one = useOp<Ref>(id ? "get" : null, { kind: "reference", id });
  if (id) {
    const r = one.data;
    return (
      <>
        <Section open>
          <p className="ds-muted"><a className="ds-action" href="#/references">References</a> · No. {id.slice(0, 3)}</p>
          <h1 className="ds-title">{r?.title ?? id}</h1>
          <Problem text={one.error} />
        </Section>
        {r && (
          <>
            <Section label="Source" note="Kept on this machine only; never committed.">
              {IMAGE.test(r.file) ? <img className="ds-shot" src={farmFile(r.file)} alt={`Reference image of ${r.title}`} /> : <p className="ds-muted">{r.file}</p>}
              <Facts rows={[["Origin", r.origin], ["Harvested", day(r.harvested)], ["State", r.state]]} />
            </Section>
            <Section label="What it gave" note="Facets multiply; components are shared.">
              <Facts rows={[
                ...AXES.map((axis): [string, string] => [axis, list(r.gave.facets.filter((f) => f.startsWith(axis + "/")).map((f) => f.slice(axis.length + 1)))]).filter(([, v]) => v !== "none"),
                ["Recipes", list(r.gave.recipes)], ["Components", list(r.gave.components)], ["Languages", list(r.gave.languages)],
              ]} />
            </Section>
            <Section label="Notes" note="Measured values, what was reused, what was added."><Prose text={r.notes} /></Section>
          </>
        )}
      </>
    );
  }
  return (
    <>
      <Section open>
        <h1 className="ds-title">References</h1>
        <p className="ds-lede">What came in. Each was measured, split into facets and components, and recorded with where it came from.</p>
        <Problem text={refs.error} />
      </Section>
      <Section label="Entries" note="Newest last.">
        <div className="ds-rows" style={{ ["--cols" as string]: "3rem 9rem minmax(0, 1fr)" }}>
          {(refs.data?.items ?? []).map((r) => (
            <a className="ds-row" key={r.id} href={"#/references/" + r.id}>
              <span className="ds-row__key">{r.id.slice(0, 3)}</span>
              <span className="ds-row__key">{day(String(r.harvested), "short")}</span>
              <span className="ds-row__title">{r.title}{r.role === "baseline" && <span className="ds-accent"> baseline</span>}</span>
            </a>
          ))}
        </div>
      </Section>
    </>
  );
}

export function Recipes() {
  const recipes = useOp<Page<Row & Mix & { ref: string | null }>>("list", { kind: "recipe", limit: 200 });
  const { mix, setMix } = useMix();
  return (
    <>
      <Section open>
        <h1 className="ds-title">Recipes</h1>
        <p className="ds-lede">A recipe is one choice per axis, with a name. Choose one to see it on the stage; change any axis there to leave the recipe.</p>
        <Problem text={recipes.error} />
      </Section>
      <Section label="Named looks" note="From a reference, a blend, or a remix.">
        <div className="ds-rows" style={{ ["--cols" as string]: "12rem minmax(0, 1fr) 11rem" }}>
          {(recipes.data?.items ?? []).map((r) => {
            const on = AXES.every((a) => r[a] === mix[a]);
            return (
              <button type="button" className={"ds-row" + (on ? " is-current" : "")} key={r.id} aria-pressed={on} onClick={() => setMix(r)}>
                <span className="ds-row__title">{r.id}</span>
                <span className="ds-row__rest">{AXES.map((a) => r[a]).join(" · ")}</span>
                <span className="ds-row__rest">{r.remix ? <>remix {String(r.remix)}{r.status ? <span className="ds-accent"> {String(r.status)}</span> : null}</> : (r.ref ?? "")}</span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section label="On the stage" note="A page built from the library, in this look."><Stage show="page:dashboard" /></Section>
    </>
  );
}

type Kit = Row & { recipe: string; dir: string; note?: string; refs?: string[]; language: string | null; specimen: string };

export function Languages({ id, view }: { id?: string; view?: string }) {
  const kits = useOp<Page>("list", { kind: "language" });
  const one = useOp<Kit>(id ? "get" : null, { kind: "language", id });
  const [dark, setDark] = useState(false);
  const doc = view === "language";
  if (id) {
    const k = one.data;
    return (
      <>
        <Section open>
          <p className="ds-muted"><a className="ds-action" href="#/languages">Languages</a></p>
          <h1 className="ds-title">{id}</h1>
          <Problem text={one.error} />
          {k && <p className="ds-lede">{k.note}</p>}
        </Section>
        {k && (
          <>
            <Section label="Made from"><Facts rows={[["Recipe", k.recipe], ["References", list(k.refs)], ["Folder", <span className="ds-mono">{k.dir}</span>]]} /></Section>
            <Section label={doc ? "The language" : "Specimen"} note={doc ? "LANGUAGE.md: facets, roles, components, rules." : "Every component of the language on real content."}>
              <div className="ds-tabs">
                <a className={"ds-pick" + (doc ? "" : " is-on")} aria-current={doc ? undefined : "page"} href={"#/languages/" + id}>Specimen</a>
                <a className={"ds-pick" + (doc ? " is-on" : "")} aria-current={doc ? "page" : undefined} href={"#/languages/" + id + "/language"}>LANGUAGE.md</a>
                {!doc && (
                  <>
                    <span className="ds-tabs__group" role="group" aria-label="Theme">
                      <button type="button" className={"ds-pick" + (dark ? "" : " is-on")} aria-pressed={!dark} onClick={() => setDark(false)}>Light</button>
                      <button type="button" className={"ds-pick" + (dark ? " is-on" : "")} aria-pressed={dark} onClick={() => setDark(true)}>Dark</button>
                    </span>
                    <a className="ds-action" href={farmFile(k.specimen) + "?theme=" + (dark ? "dark" : "light")} target="_blank" rel="noreferrer">Open the specimen alone</a>
                  </>
                )}
              </div>
              {doc ? <Prose text={k.language} /> : <div className="ds-stage"><FileFrame title={`Specimen of ${id}`} src={farmFile(k.specimen) + "?theme=" + (dark ? "dark" : "light")} /></div>}
            </Section>
          </>
        )}
      </>
    );
  }
  return (
    <>
      <Section open>
        <h1 className="ds-title">Languages</h1>
        <p className="ds-lede">Whole design languages the farm produced: tokens, components and a specimen in plain HTML and CSS, for projects that cannot import the farm.</p>
        <Problem text={kits.error} />
      </Section>
      <Section label="On the books">
        <div className="ds-rows" style={{ ["--cols" as string]: "14rem 10rem minmax(0, 1fr)" }}>
          {(kits.data?.items ?? []).map((k) => (
            <a className="ds-row" key={k.id} href={"#/languages/" + k.id}>
              <span className="ds-row__title">{k.id}</span>
              <span className="ds-row__key">recipe {String(k.recipe)}</span>
              <span className="ds-row__rest">from {(k.refs as string[]).length} references</span>
            </a>
          ))}
        </div>
      </Section>
    </>
  );
}

type Run = { id: string; dir: string; subject: unknown; reference: string | null; keep: { id: string; principle: string; why: string }[]; drop: { id?: string; trait?: string; axis?: string }[] | string[]; directions: string[]; chosen: string | null; measured: boolean; sheet: string };
type Numbers = { directions?: Record<string, { verdict?: string; vs_reference?: { verdict?: string; structure?: number; accent?: number; hue_gap?: number }; pass?: boolean }> };

export function Remix({ id }: { id?: string }) {
  const runs = useOp<Page>("list", { kind: "remix" });
  const one = useOp<Run>(id ? "get" : null, { kind: "remix", id });
  const facets = useOp<Page>("list", { kind: "facet", limit: 200 }).data?.items ?? [];
  const [numbers, setNumbers] = useState<Numbers>({});
  useEffect(() => {
    if (id && one.data?.measured) getJson<Numbers>(farmFile(`remix/${id}/proof/numbers.json`)).then(setNumbers, () => setNumbers({}));
  }, [id, one.data?.measured]);
  if (id) {
    const r = one.data;
    const banked = (seat: string) => facets.filter((f) => f.remix === id && String(f.title).startsWith(seat)).map((f) => `${f.id} (${f.status ?? "banked"})`);
    return (
      <>
        <Section open>
          <p className="ds-muted"><a className="ds-action" href="#/remix">Remix runs</a>{r?.reference && <> · from reference <a className="ds-action" href={"#/references/" + r.reference}>{r.reference}</a></>}</p>
          <h1 className="ds-title">{id}</h1>
          <Problem text={one.error} />
          {r && <p className="ds-lede">{typeof r.subject === "string" ? r.subject : JSON.stringify(r.subject)}</p>}
        </Section>
        {r && (
          <>
            <Section label="Directions" note="Built in a clean room: the builders never saw the reference.">
              <div className="ds-shots">
                {r.directions.map((seat) => {
                  const n = numbers.directions?.[seat];
                  const v = n?.vs_reference;
                  return (
                    <figure key={seat}>
                      <img className="ds-shot" src={farmFile(`${r.dir}/directions/${seat}/shot-1360.png`)} alt={`Render of direction ${seat}`} />
                      <figcaption>
                        <strong>{seat}</strong>{r.chosen === seat && <span className="ds-accent"> the judge's pick</span>}
                        <br /><span className="ds-muted">{v ? `${v.verdict ?? n?.verdict ?? ""} · structure ${v.structure} · accent ${v.accent} · hue gap ${v.hue_gap}°` : "not measured yet"}</span>
                        <br /><span className="ds-muted">{banked(seat).length ? "Banked: " + banked(seat).join(", ") : "Not banked"}</span>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
            </Section>
            <Section label="Kept" note="Why the reference works. Each line has a check.">
              <div className="ds-rows" style={{ ["--cols" as string]: "9rem minmax(0, 1fr) minmax(0, 1fr)" }}>
                {r.keep.map((k) => <div className="ds-row" key={k.id}><span className="ds-row__key">{k.id}</span><span className="ds-row__title">{k.principle}</span><span className="ds-row__rest">{k.why}</span></div>)}
              </div>
            </Section>
            <Section label="Dropped" note="What the reference looks like. None of it may come back.">
              <div className="ds-rows" style={{ ["--cols" as string]: "9rem minmax(0, 1fr)" }}>
                {r.drop.map((d, i) => typeof d === "string"
                  ? <div className="ds-row" key={i}><span className="ds-row__key" /><span className="ds-row__title">{d}</span></div>
                  : <div className="ds-row" key={i}><span className="ds-row__key">{d.axis ?? d.id}</span><span className="ds-row__title">{d.trait ?? d.id}</span></div>)}
              </div>
            </Section>
            {r.measured && <Section label="Proof sheet" note="Our renders only; the sheet beside the reference stays local."><img className="ds-shot" src={farmFile(r.sheet)} alt="All directions side by side with their scores" /></Section>}
          </>
        )}
      </>
    );
  }
  return (
    <>
      <Section open>
        <h1 className="ds-title">Remix runs</h1>
        <p className="ds-lede">A remix keeps why a reference works and drops what it looks like. Each run has a contract, several directions built without seeing the reference, and measured proof that they are new.</p>
        <Problem text={runs.error} />
      </Section>
      <Section label="Runs">
        <div className="ds-rows" style={{ ["--cols" as string]: "14rem minmax(0, 1fr)" }}>
          {(runs.data?.items ?? []).map((r) => (
            <a className="ds-row" key={r.id} href={"#/remix/" + r.id}>
              <span className="ds-row__title">{r.id}</span>
              <span className="ds-row__rest">{list(r.directions as string[])}</span>
            </a>
          ))}
        </div>
      </Section>
    </>
  );
}
