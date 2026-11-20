/** The few pieces every Studio page is made of: a section with its margin label, facts, the mix bar, the stage. */
import { createContext, useContext, useState, type ReactNode } from "react";
import { AXES, type Mix, type Page, type Row, useOp } from "./api";

export function Section({ label, note, children, open }: { label?: string; note?: ReactNode; children: ReactNode; open?: boolean }) {
  return (
    <section className={"ds-ledger__section" + (open ? " ds-ledger__section--open" : "")}>
      {label && (
        <div className="ds-ledger__margin">
          <h2 className="ds-ledger__label">{label}</h2>
          {note && <p className="ds-ledger__note">{note}</p>}
        </div>
      )}
      <div className="ds-ledger__body">{children}</div>
    </section>
  );
}

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="ds-facts">
      {rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => (
        <div className="ds-facts__row" key={k}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

export const Problem = ({ text }: { text?: string }) => (text ? <p className="ds-problem" role="alert">{text}</p> : null);
export const list = (items: unknown[] | undefined) => (items && items.length ? items.join(", ") : "none");
export const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** The mix being previewed. One for the whole Studio, so a look chosen on one page follows to the next. */
type MixState = { mix: Mix; setMix(next: Partial<Mix>): void };
export const MixContext = createContext<MixState>({ mix: {} as Mix, setMix() {} });
export const useMix = () => useContext(MixContext);

export function mixQuery(mix: Mix): string {
  return AXES.map((axis) => `${axis}=${encodeURIComponent(mix[axis])}`).join("&");
}

const WIDTHS: [string, number | null][] = [["Phone", 390], ["Tablet", 768], ["Full", null]];

/** The five axes as selects, a recipe to start from, and the width of the frame. */
export function MixBar({ width, onWidth }: { width: number | null; onWidth(w: number | null): void }) {
  const { mix, setMix } = useMix();
  const facets = useOp<Page>("list", { kind: "facet", limit: 200 }).data?.items ?? [];
  const recipes = useOp<Page<Row & Mix>>("list", { kind: "recipe", limit: 200 }).data?.items ?? [];
  const current = recipes.find((r) => AXES.every((a) => r[a] === mix[a]));
  return (
    <div className="ds-mixbar" role="group" aria-label="The look being previewed">
      <label>
        Recipe
        <select className="ds-pick" value={current?.id ?? ""} onChange={(e) => { const r = recipes.find((x) => x.id === e.target.value); if (r) setMix(r); }}>
          <option value="">a mix of its own</option>
          {recipes.map((r) => <option key={r.id}>{r.id}</option>)}
        </select>
      </label>
      {AXES.map((axis) => (
        <label key={axis}>
          {axis}
          <select className="ds-pick" value={mix[axis] ?? ""} onChange={(e) => setMix({ [axis]: e.target.value })}>
            {facets.filter((f) => f.axis === axis).map((f) => <option key={f.id}>{f.title}</option>)}
          </select>
        </label>
      ))}
      <span className="ds-mixbar__end">
        {WIDTHS.map(([name, w]) => (
          <button key={name} type="button" className={"ds-pick" + (w === width ? " is-on" : "")} aria-pressed={w === width} onClick={() => onWidth(w)}>{name}</button>
        ))}
      </span>
    </div>
  );
}

/** A frame on the stage: the same URL farm_render photographs. `show` is "component:Button", "page:dashboard", "sheet:widget" or "all". */
export function Stage({ show, height = "40rem", bar = true }: { show: string; height?: string; bar?: boolean }) {
  const { mix } = useMix();
  const [width, setWidth] = useState<number | null>(null);
  if (!mix.palette) return null;
  const src = `/stage.html?show=${encodeURIComponent(show)}&${mixQuery(mix)}`;
  return (
    <>
      {bar && <MixBar width={width} onWidth={setWidth} />}
      <div className="ds-stage">
        <iframe className={"ds-stage__frame" + (width ? " is-narrow" : "")} title={`Preview of ${show}`} src={src} style={{ ["--stage-h" as string]: height, width: width ? width + "px" : "100%" }} />
      </div>
      <p className="ds-muted"><a className="ds-action" href={src} target="_blank" rel="noreferrer">Open this preview alone</a></p>
    </>
  );
}

/** Lines of a notes file as plain reading text: headings as headings, the rest as written. */
export function Prose({ text }: { text?: string | null }) {
  if (!text) return <p className="ds-muted">Nothing written yet.</p>;
  const blocks = text.replace(/\r/g, "").split(/\n(?=#{1,4} )/);
  return (
    <div className="ds-prose">
      {blocks.map((block, i) => {
        const m = /^#{1,4} (.*)\n?([\s\S]*)$/.exec(block);
        return m ? <div key={i}><h3>{m[1]}</h3>{m[2].trim()}</div> : <div key={i}>{block.trim()}</div>;
      })}
    </div>
  );
}
