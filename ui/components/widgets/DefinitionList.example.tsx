import { DefinitionList, type Definition } from "./DefinitionList";

const inputs: Definition[] = [
  { name: "axis", type: "palette, depth, shape, type or density", flag: "Required", text: "The axis the new facet belongs to." },
  {
    name: "file",
    type: "string",
    flag: "Required",
    text: (
      <>
        A CSS file that holds the block <code>[data-axis="id"]</code>. A palette sets every role <a href="#violet">the violet palette</a> sets, or the call is refused and the refusal lists the roles that are missing.
      </>
    ),
  },
  {
    name: "mix",
    type: "object",
    text: "Facets that override the recipe, one per axis.",
    fields: [
      { name: "palette", type: "string", text: "A palette id, for example celadon." },
      { name: "depth", type: "string", text: "A depth id, for example flat." },
    ],
  },
  { name: "fonts", type: "string", text: "Type facets only: the query that loads the web fonts." },
];

export const examples: Record<string, () => JSX.Element> = {
  "Inputs of a tool: a title, types, flags, a link and code in the text": () => (
    <div style={{ width: 480, maxWidth: "100%" }}>
      <DefinitionList title="Inputs" items={inputs} fieldsLabel="child inputs" />
    </div>
  ),
  "Fields open, no title": () => (
    <div style={{ width: 480, maxWidth: "100%" }}>
      <DefinitionList items={inputs.slice(2)} open={["mix"]} fieldsLabel="child inputs" />
    </div>
  ),
  "Narrow: a long type wraps under the name": () => (
    <div style={{ width: 260, maxWidth: "100%" }}>
      <DefinitionList title="Inputs" items={inputs.slice(0, 2)} />
    </div>
  ),
};
