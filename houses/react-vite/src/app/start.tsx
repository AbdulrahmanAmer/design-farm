import { speak } from "@house";
import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { List } from "../places/list/List";
import { Start } from "../places/start/Start";

const asked = new URLSearchParams(window.location.search);
document.documentElement.lang = speak(asked.get("lang"));
document.documentElement.dataset.theme = asked.get("theme") ?? "light";

const listen = (tell: () => void) => { window.addEventListener("hashchange", tell); return () => window.removeEventListener("hashchange", tell); };
const App = () => (useSyncExternalStore(listen, () => window.location.hash) === "#list" ? <List /> : <Start />);

createRoot(document.getElementById("app")!).render(<App />);
