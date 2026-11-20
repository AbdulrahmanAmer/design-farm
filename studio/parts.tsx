/** The few pieces every Studio page is made of: a section with its margin label, facts, the mix bar, the stage. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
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
export const day = (iso: string, month: "long" | "short" = "long") => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric" });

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

const FULL = 1440;

/**
 * A frame on the stage: the same URL farm_render photographs. `show` is "component:Button", "page:dashboard",
 * "sheet:widgets" or "all". A page is laid out at a real desktop width (or the phone or tablet width chosen) and
 * scaled down to fit (with zoom, not a transform: a transformed frame is its own layer, and a browser leaves
 * that layer unpainted in a screenshot); a component takes the width there is.
 */
export function Stage({ show, height = 480, bar = true }: { show: string; height?: number; bar?: boolean }) {
  const { mix } = useMix();
  const [width, setWidth] = useState<number | null>(null);
  // The box as state, not a ref: it mounts only once the mix is known, and the observer must start then.
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    if (!box) return;
    // A width of zero is a moment, not a measure (a full-page screenshot resizes the window for an instant):
    // taking it would unmount the frame and load it again.
    const measure = () => setRoom((old) => box.clientWidth || old);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [box]);
  const src = mix.palette ? `/stage.html?show=${encodeURIComponent(show)}&${mixQuery(mix)}` : "";
  const laid = width ?? (show.startsWith("page:") ? FULL : room); // the width the frame is laid out at
  const fit = room && laid > room ? room / laid : 1;
  // As tall as what it shows, so the Studio has one scroll and a screenshot shows all of it. Measured again for
  // every new frame (a look, a width); `height` is where it starts.
  const frame = src + "@" + laid;
  const [tall, setTall] = useState<{ frame: string; px: number }>();
  const inner = tall?.frame === frame ? tall.px : height / fit;
  if (!src) return null;
  return (
    <>
      {bar && <MixBar width={width} onWidth={setWidth} />}
      <div className="ds-stage" ref={setBox} style={{ height: inner * fit }}>
        {room > 0 && (
          <iframe
            key={frame}
            className={"ds-stage__frame" + (laid * fit < room ? " is-narrow" : "")}
            title={`Preview of ${show}`}
            src={src}
            style={{ width: laid, height: inner, zoom: fit === 1 ? undefined : fit, marginLeft: Math.max(0, (room - laid * fit) / 2) / fit }}
            onLoad={(e) => {
              const doc = e.currentTarget.contentDocument;
              if (!doc) return;
              const measure = () => setTall({ frame, px: Math.max(height / fit, doc.documentElement.scrollHeight) });
              measure();
              new ResizeObserver(measure).observe(doc.body); // the examples arrive after load
            }}
          />
        )}
      </div>
      <p className="ds-muted">
        <a className="ds-action" href={src} target="_blank" rel="noreferrer">Open this preview alone</a>
        {fit < 1 && <> · shown at {Math.round(fit * 100)}% of {laid}px</>}
      </p>
    </>
  );
}

/** A page of the farm in a frame as tall as its content, so the Studio has one scroll and not two. */
export function FileFrame({ src, title }: { src: string; title: string }) {
  const [height, setHeight] = useState(640);
  return (
    <iframe
      className="ds-stage__file"
      title={title}
      src={src}
      style={{ height }}
      onLoad={(e) => {
        const doc = e.currentTarget.contentDocument;
        if (!doc) return;
        const fit = () => setHeight(doc.documentElement.scrollHeight);
        fit();
        new ResizeObserver(fit).observe(doc.body); // fonts and images arrive after load
      }}
    />
  );
}

/** `code` and **strong** inside a line of notes; everything else as written. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith("`") ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part);
}

const cells = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
const RULE = /^\s*\|?[\s:|-]+\|?\s*$/;

/** The body under one heading: tables, lists and paragraphs, which is all the farm's notes use. */
function Body({ text }: { text: string }) {
  const lines = text.split("\n");
  const out: ReactNode[] = [];
  for (let i = 0; i < lines.length; ) {
    const take = (test: (line: string) => boolean) => { const got: string[] = []; while (i < lines.length && test(lines[i])) got.push(lines[i++]); return got; };
    if (!lines[i].trim() || /^<!--.*-->$/.test(lines[i].trim())) { i++; continue; }
    if (/^\s*\|/.test(lines[i])) {
      const rows = take((l) => /^\s*\|/.test(l));
      const head = rows.length > 1 && RULE.test(rows[1]) ? cells(rows[0]) : null;
      const body = rows.slice(head ? 2 : 0).filter((r) => !RULE.test(r)).map(cells);
      out.push(
        <div className="ds-prose__table" key={i}>
          <table>
            {head && <thead><tr>{head.map((c, j) => <th key={j} scope="col">{inline(c)}</th>)}</tr></thead>}
            <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (/^\s*[-*] /.test(lines[i])) {
      out.push(<ul key={i}>{take((l) => /^\s*[-*] /.test(l) || /^\s{2,}\S/.test(l)).reduce<string[]>((items, l) => (/^\s*[-*] /.test(l) ? [...items, l.replace(/^\s*[-*] /, "")] : [...items.slice(0, -1), items[items.length - 1] + " " + l.trim()]), []).map((item, j) => <li key={j}>{inline(item)}</li>)}</ul>);
    } else if (/^\s*```/.test(lines[i])) {
      i++;
      out.push(<pre className="ds-code" key={i} tabIndex={0}>{take((l) => !/^\s*```/.test(l)).join("\n")}</pre>);
      i++;
    } else {
      out.push(<p key={i}>{inline(take((l) => Boolean(l.trim()) && !/^\s*(\||[-*] |```)/.test(l)).join(" "))}</p>);
    }
  }
  return <>{out}</>;
}

/** A notes file as reading text: headings, tables, lists, code and paragraphs. */
export function Prose({ text }: { text?: string | null }) {
  if (!text) return <p className="ds-muted">Nothing written yet.</p>;
  const blocks = text.replace(/\r/g, "").split(/\n(?=#{1,4} )/);
  return (
    <div className="ds-prose">
      {blocks.map((block, i) => {
        const m = /^#{1,4} (.*)\n?([\s\S]*)$/.exec(block);
        return <div key={i}>{m && <h3>{inline(m[1])}</h3>}<Body text={m ? m[2] : block} /></div>;
      })}
    </div>
  );
}
