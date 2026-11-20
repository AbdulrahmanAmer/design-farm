/** Styles (every facet as a swatch, mixed live), Components (each one on the stage, with its code) and Tools. */
import { useEffect, useState } from "react";
import { AXES, type Axis, getJson, type Page, type Row, type Tool, useOp } from "../api";
import { Facts, list, Problem, Prose, Section, Stage, useMix } from "../parts";

/** A small plate that wears the facet itself, so the swatch is the facet and not a picture of it. */
function Plate({ axis, id }: { axis: Axis; id: string }) {
  const wear = { ["data-" + axis]: id };
  return (
    <span className="ds-swatch__plate" {...wear}>
      {axis === "palette" && ["surface", "accent", "highlight", "ink"].map((c) => <i key={c} className={"ds-swatch__chip ds-swatch__chip--" + c} />)}
      {axis === "depth" && <i className="ds-swatch__card" />}
      {axis === "shape" && <i className="ds-swatch__corner" />}
      {axis === "type" && <span className="ds-swatch__type">Aa 12</span>}
      {axis === "density" && <span className="ds-swatch__bars"><i /><i /><i /><i /></span>}
    </span>
  );
}

const NOTES: Record<Axis, string> = {
  palette: "Colours, and the light the depths use.",
  depth: "How surfaces part from the ground.",
  shape: "Corner radii.",
  type: "The faces.",
  density: "The spacing rhythm.",
};

export function Styles() {
  const facets = useOp<Page>("list", { kind: "facet", limit: 200 });
  const { mix, setMix } = useMix();
  return (
    <>
      <Section open>
        <h1 className="ds-title">Styles</h1>
        <p className="ds-lede">Five axes. Choose one facet on each and the stage below wears the mix: any facet combines with any other.</p>
        <Problem text={facets.error} />
      </Section>
      {AXES.map((axis) => {
        const items = (facets.data?.items ?? []).filter((f) => f.axis === axis);
        return (
          <Section key={axis} label={axis[0].toUpperCase() + axis.slice(1)} note={`${items.length} · ${NOTES[axis]}`}>
            <div className="ds-swatches">
              {items.map((f) => (
                <button type="button" key={f.id} className={"ds-swatch" + (mix[axis] === f.title ? " is-current" : "")} aria-pressed={mix[axis] === f.title} onClick={() => setMix({ [axis]: f.title })}>
                  <Plate axis={axis} id={f.title} />
                  <span className="ds-swatch__name">{f.title}<small>{f.status ? String(f.status) : f.ref ? String(f.ref).slice(0, 3) : f.derived ? "derived" : ""}</small></span>
                </button>
              ))}
            </div>
          </Section>
        );
      })}
      <Section label="The mix" note={AXES.map((a) => mix[a]).join(" · ")}><Stage show="page:dashboard" height="46rem" /></Section>
    </>
  );
}

type Code = { name: string; layer: string; files: Record<string, { path: string; text?: string } | undefined>; props?: string };

export function Components({ name }: { name?: string }) {
  const all = useOp<Page>("list", { kind: "component", limit: 200 });
  const items = all.data?.items ?? [];
  const current = name ?? items[0]?.id;
  const entry = items.find((c) => c.id === current);
  const code = useOp<Code>(current ? "component_code" : null, { name: current });
  const [tab, setTab] = useState("tsx");
  const layers = [...new Set(items.map((c) => String(c.layer)))];
  const text = code.data?.files[tab]?.text;
  return (
    <>
      <Section open>
        <h1 className="ds-title">Components</h1>
        <p className="ds-lede">Each reads the look's roles and nothing else, so it works in every mix. Choose one, change the mix, copy the code.</p>
        <Problem text={all.error} />
      </Section>
      <section className="ds-ledger__section">
        <div className="ds-ledger__margin ds-split__list">
          {layers.map((layer) => (
            <div key={layer}>
              <h2 className="ds-ledger__label">{layer}</h2>
              <div className="ds-rows" style={{ ["--cols" as string]: "minmax(0, 1fr)" }}>
                {items.filter((c) => c.layer === layer).map((c) => (
                  <a key={c.id} className={"ds-row" + (c.id === current ? " is-current" : "")} href={"#/components/" + c.id} aria-current={c.id === current ? "page" : undefined}>
                    <span className="ds-row__title">{c.id}{c.status === "draft" && <span className="ds-accent"> draft</span>}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="ds-ledger__body">
          {current && (
            <>
              <h2 className="ds-title">{current}</h2>
              <Stage show={"component:" + current} height="26rem" />
              <Facts rows={[["Layer", String(entry?.layer ?? "")], ["Variants", list(entry?.variants as string[])], ["From", String(entry?.ref ?? "")], ["Notes", entry?.note ? String(entry.note).replace(/`/g, "") : null], ["File", <span className="ds-mono">{String(entry?.file ?? "")}</span>]]} />
              <div className="ds-tabs" role="tablist" aria-label="Source">
                {["tsx", "css", "example"].filter((t) => code.data?.files[t]).map((t) => (
                  <button key={t} type="button" role="tab" aria-selected={t === tab} className={"ds-pick" + (t === tab ? " is-on" : "")} onClick={() => setTab(t)}>{code.data?.files[t]?.path.split("/").pop()}</button>
                ))}
                {text && <button type="button" className="ds-pick" onClick={() => void navigator.clipboard.writeText(text)}>Copy</button>}
              </div>
              <Problem text={code.error} />
              {text && <pre className="ds-code" tabIndex={0}>{text}</pre>}
            </>
          )}
        </div>
      </section>
    </>
  );
}

const JOBS = [["unslop", "Fix AI slop in a screen"], ["component", "Make a new component"], ["harvest", "Reference to design language"], ["remix", "A new language from farmed designs"], ["knowledge", "A component from what the farm knows"]];

export function Tools({ job }: { job?: string }) {
  const [tools, setTools] = useState<Tool[]>([]);
  const [problem, setProblem] = useState<string>();
  useEffect(() => { getJson<Tool[]>("/api/tools").then(setTools, (e: Error) => setProblem(e.message)); }, []);
  const guide = useOp<{ title: string; guide: string; tools: { tool: string }[] }>(job ? "guide" : null, { job });
  const used = new Set(guide.data?.tools.map((t) => t.tool));
  return (
    <>
      <Section open>
        <h1 className="ds-title">Tools</h1>
        <p className="ds-lede">Everything an agent can do with the farm. The same table is the MCP server, the command line and this Studio; each tool has one purpose and says what it changed.</p>
        <Problem text={problem} />
      </Section>
      <Section label="Five jobs" note="A job is a path through the tools; the agent's model makes the design decisions between them.">
        <div className="ds-rows" style={{ ["--cols" as string]: "2rem minmax(0, 1fr)" }}>
          {JOBS.map(([id, title], i) => (
            <a key={id} className={"ds-row" + (job === id ? " is-current" : "")} href={"#/tools/" + id}>
              <span className="ds-row__key">{i + 1}</span><span className="ds-row__title">{title}</span>
            </a>
          ))}
        </div>
      </Section>
      {job && <Section label="The method" note={<span className="ds-mono">farm guide --job {job}</span>}><Problem text={guide.error} /><Prose text={guide.data?.guide} /></Section>}
      {(["read", "check", "write"] as const).map((kind) => (
        <Section key={kind} label={{ read: "Know", check: "Check", write: "Make" }[kind]} note={{ read: "Read the farm.", check: "Measure work against it. Writes nothing.", write: "Grow the farm. Says what it changed." }[kind]}>
          <div className="ds-rows" style={{ ["--cols" as string]: "13rem 4.5rem minmax(0, 1fr)" }}>
            {tools.filter((t) => t.kind === kind).map((t) => (
              <div key={t.name} className={"ds-row" + (used.has("farm_" + t.name) ? " is-current" : "")}>
                <span className="ds-row__title ds-mono">{t.faces.includes("mcp") ? "farm_" + t.name : "farm " + t.name}</span>
                <span className="ds-row__key ds-dots" aria-label={"Jobs " + t.jobs.join(", ")}>{[1, 2, 3, 4, 5].map((j) => (t.jobs.includes(j) ? j : "·")).join("")}</span>
                <span className="ds-row__rest">{t.description}</span>
              </div>
            ))}
          </div>
        </Section>
      ))}
    </>
  );
}

export type { Row };
