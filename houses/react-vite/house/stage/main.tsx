import { createRoot } from "react-dom/client";
import "@house";
import { WAREHOUSE } from "../made/warehouse";
import type { Drawn, Say } from "./state";
import "./stage.css";

const asked = new URLSearchParams(window.location.search);
const lang = asked.get("lang") ?? "en";
const only = asked.get("part")?.split(",");
const at = asked.get("at");
const say: Say = (lines) => lines[lang] ?? Object.values(lines)[0];

document.documentElement.lang = lang;
document.documentElement.dir = /^(?:ar|he|fa|ur)$/.test(lang) ? "rtl" : "ltr";
document.documentElement.dataset.theme = asked.get("theme") ?? "light";

const Shown = ({ one }: { one: Drawn }) => <figure className={one.wide ? "stage__one is-wide" : "stage__one"}><div className="stage__drawn">{one.draw(say)}</div><figcaption dir="ltr">{one.name}</figcaption></figure>;

createRoot(document.getElementById("stage")!).render(
  <div className={asked.has("bare") ? "stage is-bare" : "stage"}>
    {WAREHOUSE.filter(({ name }) => !only || only.includes(name)).map(({ name, folder, states, inside, on }) => (
      <section key={name}>
        <header dir="ltr"><h2>{name}</h2><p>{folder}. {inside.length ? `Holds ${inside.join(", ")}. ` : ""}{on.length ? `Stands on ${on.join(", ")}.` : "On no page yet."}</p></header>
        <div className="stage__all">{(states as readonly Drawn[]).filter((_, place) => at === null || String(place) === at).map((one) => <Shown key={one.name} one={one} />)}</div>
      </section>
    ))}
  </div>,
);
