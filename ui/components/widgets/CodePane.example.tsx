import { CodePane } from "./CodePane";

const answer = JSON.stringify(
  { ok: true, summary: "registry and files agree", data: { refs: 16, looks: 8400, drift: [], last_reference: null }, changed: [], next: ["farm_guide"] },
  null,
  2,
);

const command = ["node bin/farm.mjs status", "node bin/farm.mjs guide --job harvest", "node bin/farm.mjs render --show page:dashboard"].join("\n");

export const examples: Record<string, () => JSX.Element> = {
  "JSON: names, strings, numbers and words each in their own tint": () => (
    <div style={{ width: 420, maxWidth: "100%" }}>
      <CodePane title="The answer of farm_status" code={answer} />
    </div>
  ),
  "Plain text: commands as written": () => (
    <div style={{ width: 420, maxWidth: "100%" }}>
      <CodePane title="Start here" code={command} language="text" />
    </div>
  ),
  "Narrow: a long line scrolls inside the pane": () => (
    <div style={{ width: 240, maxWidth: "100%" }}>
      <CodePane title="Start here" code={command} language="text" />
    </div>
  ),
};
