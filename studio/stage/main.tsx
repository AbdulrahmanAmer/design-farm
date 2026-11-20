/**
 * The stage: one thing from the farm, alone, in any look. The Studio shows it in a frame and farm_render
 * photographs the same URL:  /stage.html?show=<what>&recipe=<name>   or   &palette=…&depth=…&shape=…&type=…&density=…
 *   show=component:Button    the examples next to the component (Button.example.tsx)
 *   show=sheet:widgets       every example in one folder of ui/components        show=all   every example
 *   show=page:dashboard      a page rebuilt from the library (studio/rebuilds/Dashboard.tsx)
 */
import { type ComponentType, StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../ui/styles/base.css";
import { applyRecipe, facetAxes, facetOptions, type Recipe, recipes } from "../../tokens";
import "./stage.css";

type Examples = { examples: Record<string, () => JSX.Element> };
const exampleFiles = import.meta.glob<Examples>("../../ui/components/**/*.example.tsx");
const pageFiles = import.meta.glob<Record<string, ComponentType>>("../rebuilds/*.tsx");

const params = new URLSearchParams(location.search);
const base: Partial<Recipe> = recipes[params.get("recipe") ?? ""] ?? {};
applyRecipe(Object.fromEntries(facetAxes.map((axis) => [axis, params.get(axis) ?? base[axis] ?? facetOptions[axis][0]])) as Recipe);

const [kind, name = ""] = (params.get("show") ?? "all").split(":");
const nameOf = (path: string) => path.split("/").pop()!.replace(/\.example\.tsx$|\.tsx$/, "");

function Sheet({ paths }: { paths: string[] }) {
  const [loaded, setLoaded] = useState<[string, Examples][]>([]);
  useEffect(() => { void Promise.all(paths.map(async (p): Promise<[string, Examples]> => [nameOf(p), await exampleFiles[p]()])).then(setLoaded); }, [paths]);
  if (!paths.length) return <p className="ds-stage-note">No example yet for {name || "this"}. Add <code>{name}.example.tsx</code> next to the component; farm_component_new writes one.</p>;
  return (
    <>
      {loaded.map(([component, mod]) => (
        <section className="ds-stage-block" key={component} data-component={component}>
          {paths.length > 1 && <h2 className="ds-stage-block__name">{component}</h2>}
          {Object.entries(mod.examples).map(([title, Example]) => (
            <div className="ds-stage-example" key={title}>
              <p className="ds-stage-example__title">{title}</p>
              <div className="ds-stage-example__body"><Example /></div>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

function RebuiltPage() {
  const [View, setView] = useState<ComponentType | null>(null);
  const path = Object.keys(pageFiles).find((p) => nameOf(p).toLowerCase() === name.toLowerCase());
  useEffect(() => { if (path) void pageFiles[path]().then((mod) => setView(() => mod.default ?? Object.values(mod)[0])); }, [path]);
  if (!path) return <p className="ds-stage-note">No page named {name}. Pages: {Object.keys(pageFiles).map(nameOf).join(", ") || "none"}.</p>;
  return View ? <View /> : null;
}

const paths = Object.keys(exampleFiles).filter((p) => (kind === "component" ? nameOf(p) === name : kind === "sheet" ? p.includes(`/${name}/`) : true)).sort();

createRoot(document.getElementById("root")!).render(
  <StrictMode>{kind === "page" ? <RebuiltPage /> : <main className="ds-stage-sheet"><Sheet paths={paths} /></main>}</StrictMode>,
);
