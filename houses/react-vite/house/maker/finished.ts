import postcss from "postcss";
import { cutAt } from "./colour.ts";
import { mediaStates, meet, nested } from "./selector.ts";

export interface Line { prop: string; value: string; isMust: boolean }
export interface Rule { classes: string[]; states: string[]; isOwn: boolean; layer: string; at: number; lines: Line[]; isFinished: boolean }
export interface Book { rules: ReadonlyMap<string, readonly Rule[]>; named: ReadonlySet<string>; own: ReadonlySet<string>; starts: ReadonlyMap<string, string>; edge: string | null; rankOf: (layer: string) => number }

interface Around { selectors: readonly string[] | null; states: readonly string[]; layer: string; isFinished: boolean }

export function bookOf(finished: readonly string[], own: readonly string[], beside: readonly string[] = []): Book {
  const rules = new Map<string, Rule[]>();
  const named = new Set<string>();
  const mine = new Set<string>();
  const starts = new Map<string, string>();
  const layers: string[] = [];
  let edge: string | null = null;
  let count = 0;
  const seeLayer = (name: string) => { if (name && !layers.includes(name)) layers.push(name); };

  const keep = (lines: Line[], { selectors, states, layer, isFinished }: Around) => {
    count += 1;
    for (const selector of selectors!) for (const met of meet(selector)) {
      for (const name of met.named) { named.add(name); if (!isFinished) mine.add(name); }
      if (selector === "*") for (const { prop, value } of lines) {
        if (prop === "border-color") edge = value;
        if (prop.startsWith("--") && value !== "initial" && !starts.has(prop)) starts.set(prop, value);
      }
      const key = met.isOwn ? met.classes[0] : met.named.at(-1);
      if (key === undefined) continue;
      rules.set(key, [...(rules.get(key) ?? []), { classes: met.classes, states: [...new Set([...states, ...met.states])], isOwn: met.isOwn, layer, at: count, lines, isFinished }]);
    }
  };

  const visit = (holder: postcss.Container, around: Around) => {
    let lines: Line[] = [];
    const flush = () => { if (lines.length && around.selectors) keep(lines, around); lines = []; };
    holder.each((node) => {
      if (node.type === "decl") { lines.push({ prop: node.prop.startsWith("--") ? node.prop : node.prop.toLowerCase(), value: node.value.replace(/\s+/g, " "), isMust: node.important ?? false }); return; }
      if (node.type === "comment") return;
      flush();
      if (node.type === "rule") {
        const selectors = around.selectors ? nested(node.selectors, around.selectors) : node.selectors;
        if (!node.nodes.length) for (const selector of selectors) for (const met of meet(selector)) for (const name of met.named) named.add(name);
        visit(node, { ...around, selectors });
        return;
      }
      if (node.name === "layer") {
        const names = cutAt(node.params, (sign) => sign === ",").map((name) => (around.layer ? `${around.layer}.${name}` : name));
        names.forEach(seeLayer);
        if (node.nodes) visit(node, { ...around, layer: names[0] ?? around.layer });
      } else if (node.name === "supports") { if (node.nodes && !/^not\b/.test(node.params.trim())) visit(node, around.isFinished ? around : { ...around, states: [...around.states, `where the browser knows ${node.params.trim()}`] }); }
      else if (node.name === "media") {
        const states = mediaStates(node.params);
        if (node.nodes && states) visit(node, { ...around, states: [...around.states, ...states] });
      } else if (node.name === "container") { if (node.nodes) visit(node, { ...around, states: [...around.states, ...(mediaStates(node.params) ?? []).map((state) => `box ${state}`)] }); }
      else if (node.name === "starting-style") { if (node.nodes) visit(node, { ...around, states: [...around.states, "arriving"] }); }
      else if (node.name === "property") node.each((line) => { if (line.type === "decl" && line.prop === "initial-value") starts.set(node.params.trim(), line.value); });
    });
    flush();
  };
  for (const text of finished) visit(postcss.parse(text), { selectors: null, states: [], layer: "", isFinished: true });
  for (const text of own) visit(postcss.parse(text), { selectors: null, states: [], layer: "", isFinished: false });
  for (const text of beside) {
    const root = postcss.parse(text);
    root.walkRules((rule) => { for (const selector of rule.selectors) for (const met of meet(selector)) for (const name of met.named) named.add(name); });
    root.walkAtRules("utility", ({ params }) => { named.add(params.trim()); });
  }
  return { rules, named, own: mine, starts, edge, rankOf: (layer) => (layer ? layers.indexOf(layer) : layers.length) };
}
