/** The Studio talks to the farm only through /api/<operation>: the same operations the CLI and the MCP offer. */
import { useEffect, useState } from "react";

export type Row = { id: string; title: string; [key: string]: unknown };
export type Page<T = Row> = { total: number; count: number; items: T[] };
export type Axis = "palette" | "depth" | "shape" | "type" | "density";
export const AXES: Axis[] = ["palette", "depth", "shape", "type", "density"];
export type Mix = Record<Axis, string>;
export type Tool = { name: string; title: string; description: string; kind: "read" | "check" | "write"; jobs: number[]; faces: string[]; example: unknown };

type Answer<T> = { ok: true; summary: string; data: T } | { ok: false; error: string; hint: string };

/** Call one operation. A refusal becomes an Error that carries what to do next. */
export async function op<T>(name: string, input: object = {}): Promise<T> {
  const res = await fetch("/api/" + name, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
  const answer = (await res.json()) as Answer<T>;
  if (!answer.ok) throw new Error(`${answer.error} ${answer.hint}`);
  return answer.data;
}

/** Counts up whenever the farm's files change (server-sent events), so every view can ask again. */
let version = 0;
const listeners = new Set<() => void>();
const bump = () => {
  version++;
  for (const l of listeners) l();
};
// One stream per visible tab. A hidden tab lets go of its stream (a browser allows six connections to one host,
// and each open tab would hold one for good) and asks again when it is shown.
let stream: EventSource | undefined;
const listen = () => {
  if (stream || typeof EventSource === "undefined") return;
  stream = new EventSource("/api/events");
  stream.addEventListener("change", bump);
};
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { listen(); bump(); return; }
    stream?.close();
    stream = undefined;
  });
  if (!document.hidden) listen();
}
export function useFarmVersion(): number {
  const [v, set] = useState(version);
  useEffect(() => {
    const l = () => set(version);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return v;
}

/** The answer of an operation, asked again when its input or the farm changes. */
export function useOp<T>(name: string | null, input: object = {}, turn = 0): { data?: T; error?: string } {
  const v = useFarmVersion();
  const key = name + JSON.stringify(input) + turn;
  const [state, set] = useState<{ key: string; data?: T; error?: string }>({ key });
  useEffect(() => {
    if (!name) return;
    let live = true;
    op<T>(name, input).then(
      (data) => live && set({ key, data }),
      (e: Error) => live && set({ key, error: e.message }),
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, v]);
  return state.key === key ? state : {};
}

/** A file of the farm (reference image, kit specimen, remix shot), served read-only by the Studio server. */
export const farmFile = (path: string): string => "/farm/" + path.split("/").map(encodeURIComponent).join("/");

export async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " answered " + res.status);
  return (await res.json()) as T;
}
