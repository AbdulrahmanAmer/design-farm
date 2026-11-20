import { useState } from "react";
import { SectionNav, type SectionNavGroup } from "./SectionNav";

const groups: SectionNavGroup[] = [
  { id: "start", links: [{ id: "intro", label: "Introduction" }, { id: "jobs", label: "The five jobs" }, { id: "refusals", label: "Refusals, and what each one tells you to do instead" }] },
  {
    id: "write",
    title: "Write operations",
    links: [
      { id: "facet-add", label: "Add a facet" },
      { id: "render", label: "Render", children: [{ id: "render-tool", label: "The render tool" }, { id: "render-page", label: "Render a page" }, { id: "render-clipped", label: "Clipped boxes" }] },
      { id: "language-build", label: "Build a language" },
    ],
  },
  { id: "faces", title: "Faces", closed: true, links: [{ id: "cli", label: "Command line" }, { id: "mcp", label: "MCP server" }, { id: "studio", label: "Studio" }] },
];

function Live({ start, label, width }: { start: string; label: string; width: number }) {
  const [current, setCurrent] = useState(start);
  return (
    <div style={{ width, maxWidth: "100%" }}>
      <SectionNav groups={groups} current={current} onSelect={setCurrent} label={label} />
    </div>
  );
}

export const examples: Record<string, () => JSX.Element> = {
  "A page under a link is current: its group and its parent are open": () => <Live start="render-tool" label="Tool reference, a nested page" width={250} />,
  "A top-level page is current; the last group starts folded": () => <Live start="jobs" label="Tool reference, a top-level page" width={250} />,
  "Narrow: a long label wraps and keeps its inset": () => <Live start="refusals" label="Tool reference, narrow" width={190} />,
};
