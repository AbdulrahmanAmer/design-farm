/** The Studio: the farm's holdings on a local page. The chrome wears one recipe (the look); previews wear any mix. */
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "../tokens/index.css";
import "./studio.css";
import { AXES, getJson, type Mix, type Page, type Row, useOp } from "./api";
import { MixContext } from "./parts";
import { Home } from "./pages/Home";
import { Components, Styles, Tools } from "./pages/Library";
import { Languages, Recipes, References, Remix } from "./pages/Lists";
import { Rounds } from "./pages/Rounds";

const PAGES: [string, string][] = [["", "Home"], ["rounds", "Rounds"], ["references", "References"], ["styles", "Styles"], ["components", "Components"], ["recipes", "Recipes"], ["languages", "Languages"], ["remix", "Remix runs"], ["tools", "Tools"]];

/** "#/references/004-quiet-glass" -> ["references", "004-quiet-glass"] */
function useRoute(): [string, string | undefined, string | undefined] {
  const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/");
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => { setRoute(read()); scrollTo(0, 0); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return [route[0] ?? "", route[1] || undefined, route[2] || undefined];
}

const stored = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const store = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

function App() {
  const [page, id, view] = useRoute();
  const recipes = useOp<Page<Row & Mix>>("list", { kind: "recipe", limit: 200 }).data?.items;
  const [fallback, setFallback] = useState<string>();
  const [look, setLook] = useState(() => new URLSearchParams(location.search).get("look") ?? stored("farm.look") ?? undefined);
  const [mix, setMixState] = useState<Mix>(() => JSON.parse(stored("farm.mix") ?? "{}") as Mix);
  useEffect(() => { getJson<{ look: string }>("/api/studio").then((s) => setFallback(s.look), () => setFallback("")); }, []);

  // The chrome wears the look: a recipe set on <html>, like any page built on the farm.
  const worn = recipes?.find((r) => r.id === look) ?? recipes?.find((r) => r.id === fallback) ?? recipes?.[0];
  useEffect(() => { if (worn) for (const axis of AXES) document.documentElement.setAttribute("data-" + axis, worn[axis]); }, [worn]);
  // The preview starts on the first recipe that is not the chrome's own; so not before the chrome's look is known.
  useEffect(() => {
    if (recipes?.length && fallback !== undefined && !AXES.every((a) => mix[a])) setMixState(pick(recipes.find((r) => r.id !== worn?.id) ?? recipes[0]));
  }, [recipes, worn, mix, fallback]);

  const mixState = useMemo(() => ({
    mix,
    setMix(next: Partial<Mix>) { setMixState((old) => { const m = pick({ ...old, ...next }); store("farm.mix", JSON.stringify(m)); return m; }); },
  }), [mix]);

  return (
    <MixContext.Provider value={mixState}>
      <div className="ds-ledger">
        <header className="ds-ledger__head">
          <p className="ds-ledger__mark"><a className="ds-nav__link" href="#/">Design farm</a></p>
          <div className="ds-ledger__running">
            <nav className="ds-nav" aria-label="Pages">
              {PAGES.map(([path, name]) => <a key={path} className={"ds-nav__link" + (page === path ? " is-current" : "")} aria-current={page === path ? "page" : undefined} href={"#/" + path}>{name}</a>)}
            </nav>
            <label className="ds-ledger__look">
              Look
              <select className="ds-pick" value={worn?.id ?? ""} onChange={(e) => { setLook(e.target.value); store("farm.look", e.target.value); }}>
                {recipes?.map((r) => <option key={r.id}>{r.id}</option>)}
              </select>
            </label>
          </div>
        </header>
        <main className="ds-ledger__page">
          {page === "" && <Home />}
          {page === "rounds" && <Rounds house={id} piece={view} />}
          {page === "references" && <References id={id} />}
          {page === "styles" && <Styles />}
          {page === "components" && <Components name={id} />}
          {page === "recipes" && <Recipes />}
          {page === "languages" && <Languages id={id} view={view} />}
          {page === "remix" && <Remix id={id} />}
          {page === "tools" && <Tools job={id} />}
        </main>
        <footer className="ds-ledger__foot"><p>Figures from registry.json, read as you look. Local only: 127.0.0.1.</p></footer>
      </div>
    </MixContext.Provider>
  );
}

const pick = (r: Partial<Mix>): Mix => Object.fromEntries(AXES.map((a) => [a, r[a]])) as Mix;

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
