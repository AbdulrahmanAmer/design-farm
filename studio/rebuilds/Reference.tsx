import { useState, type ReactNode } from "react";
import { Button, CodePane, DefinitionList, IconButton, SearchInput, SectionNav, TopBar, type Definition, type SectionNavGroup } from "../../ui/index";
import "./Reference.css";

/* Rebuilt from reference 012 (a technical reference page): its structure, proportions and design language.
   The content is the farm's own: the reference page of one tool, farm_render. */

const link = (id: string, label: string) => ({ id, label });

const contents: SectionNavGroup[] = [
  {
    id: "start",
    links: [
      link("introduction", "Introduction"),
      link("jobs", "The five jobs"),
      link("answers", "Answers"),
      link("paging", "Paging"),
      link("looks", "Looks and mixes"),
      link("refusals", "Refusals, and what each one tells you to do instead"),
      link("registry", "The registry"),
      link("provenance", "Provenance"),
      link("drift", "Drift and sync"),
      link("stage", "The stage"),
      link("guides", "Guides"),
      link("versions", "Versions"),
    ],
  },
  {
    id: "operations",
    title: "Operations",
    links: [
      link("status", "Farm status"),
      link("guide", "Method for a job"),
      link("list", "Every item of one kind"),
      link("get", "One item in full"),
      link("search", "Find items by words"),
      link("component-code", "A component's source"),
      link("tokens", "Tokens of a look"),
      {
        id: "render",
        label: "Render",
        children: [
          link("render-tool", "The render tool"),
          link("render-page", "Render a page"),
          link("render-component", "Render a component"),
          link("render-sheet", "Render a sheet"),
          link("render-file", "Render a file"),
          link("render-widths", "Widths and scale"),
          link("render-clipped", "Clipped boxes"),
        ],
      },
      link("tokens-export", "Export tokens"),
      link("slop-audit", "Audit a screen for slop"),
      link("lint", "Lint"),
      link("contrast", "Contrast"),
      link("measure-image", "An image in numbers"),
      link("compare", "Compare two renders"),
      link("compare-sheet", "Side-by-side sheet"),
      link("curve", "Curve geometry"),
      link("component-new", "Scaffold a component"),
      link("component-done", "Take a component off draft"),
      link("ref-add", "Take a reference in"),
      link("facet-add", "Add a facet"),
      link("recipe-add", "Name a recipe"),
      link("remix-start", "Open a remix run"),
      link("remix-check", "Measure a remix run"),
      link("remix-bank", "Bank a remix direction"),
      link("sync", "Sync"),
      link("registry-merge", "Merge a registry"),
      link("language-build", "Build a language"),
      link("serve", "Serve the Studio"),
    ],
  },
  {
    id: "facets",
    title: "Facets",
    links: [link("palette", "Palette"), link("depth", "Depth"), link("shape", "Shape"), link("type", "Type"), link("density", "Density"), link("recipes", "Recipes"), link("languages", "Languages")],
  },
  { id: "faces", title: "Faces", closed: true, links: [link("cli", "Command line"), link("mcp", "MCP server"), link("studio", "Studio")] },
];

const facet = (name: string, example: string): Definition => ({ name, type: "string", text: "A " + name + " facet by id, for example " + example + "." });

const inputs: Definition[] = [
  { name: "target", type: "string", text: "A local page to photograph instead of the stage." },
  {
    name: "show",
    type: "string",
    text: (
      <>
        What the stage shows when there is no target. Write <code>component:Button</code> for <a href="#render-component">the examples of one component</a>, <code>page:dashboard</code> for a page rebuilt from the
        library, <code>sheet:widgets</code> for every example in <a href="#render-sheet">one folder of the library</a>, or <code>all</code>. Give exactly one of target and show: a call with both, or with neither, is
        refused, and the refusal says which one to drop.
      </>
    ),
  },
  { name: "recipe", type: "string", flag: "With show", text: "The named look the stage wears, for example quiet-ink. Left out, the first facet of every axis is used." },
  {
    name: "mix",
    type: "object",
    text: "Facets that override the recipe, one for each axis. Any facet works with any other, so a mix needs no recipe of its own.",
    fields: [facet("palette", "celadon"), facet("depth", "flat"), facet("shape", "capsule"), facet("type", "plex"), facet("density", "compact")],
  },
  {
    name: "widths",
    type: "array of integers",
    text: (
      <>
        Viewport widths in <a href="#render-widths">CSS pixels</a>; one PNG is written for <a href="#render-widths">each width</a>.
      </>
    ),
  },
  { name: "height", type: "integer", flag: "Optional", text: "Viewport height in CSS pixels, for a first-viewport picture." },
  { name: "full_page", type: "boolean", text: "The whole scrolling page instead of one viewport." },
  {
    name: "scale",
    type: "number",
    text: (
      <>
        The device pixel ratio. With <a href="#render-widths">a scale of 2</a> the picture has twice the pixels each way.
      </>
    ),
  },
  { name: "out_dir", type: "string", flag: "Optional", text: "Where the pictures go, inside the farm root. They are then named by their width." },
];

const answer: Definition[] = [
  { name: "ok", type: "boolean", text: "True for an answer. A refusal is an error that says what to do instead." },
  { name: "summary", type: "string", text: "One line a person can read: what was made, and what the pictures do not show." },
  {
    name: "data",
    type: "object",
    text: "What the call found or made. For a render: one entry for each picture.",
    fields: [
      { name: "files", type: "array of objects", text: "The path of each picture, its size in pixels and in bytes, and its clipped boxes." },
      { name: "clipped", type: "array of objects", text: "The boxes that scroll inside the page, each with the pixels the picture does not show." },
    ],
  },
  { name: "changed", type: "array of strings", text: "Every file the call wrote." },
  {
    name: "next",
    type: "array of strings",
    text: (
      <>
        What usually follows. After a render: look at the picture, then <a href="#compare">compare it</a> with the one it was built from.
      </>
    ),
  },
];

const shot = (width: number, height: number, bytes: number, clipped: { what: string; hidden: number }[] = []) => ({ path: "shots/ref/shot-" + width + ".png", width, height, bytes, clipped });
const shots = [shot(1360, 2000, 412380), shot(1024, 2000, 376412), shot(820, 2000, 351904), shot(640, 2000, 318226), shot(390, 2000, 268410, [{ what: "pre.ds-codepane__body", hidden: 64 }])];

const call = JSON.stringify(
  {
    tool: "farm_render",
    arguments: { show: "page:reference", recipe: "manual", mix: { density: "compact" }, widths: shots.map((s) => s.width), height: 2000, full_page: false, scale: 1, out_dir: "shots/ref" },
    answer: {
      ok: true,
      summary: "5 PNGs of page:reference.",
      data: { files: shots },
      changed: shots.map((s) => s.path),
      next: ["Make the clipped box fit", "Look at the PNG, then farm_compare", "farm_compare_sheet to see both"],
    },
  },
  null,
  2,
);

const barLinks: { id: string; label: ReactNode; menu?: boolean }[] = [
  { id: "tools", label: "Tool reference", menu: true },
  { id: "guides", label: "Guides" },
  { id: "recipes", label: "Recipes" },
];

export default function Reference() {
  const [page, setPage] = useState("render-tool");
  return (
    <div className="ds-refpage">
      <aside className="ds-refpage__side">
        <div className="ds-refpage__brand">
          <a className="ds-refpage__wordmark" href="#introduction">
            farm <span className="ds-refpage__product">tools</span>
          </a>
          <IconButton icon="sun" label="Switch to the dark look" size="sm" />
        </div>
        <div className="ds-refpage__find">
          <SearchInput className="ds-refpage__search" label="Find a tool" placeholder="Find a tool" />
          <Button variant="surface" size="sm" leadingIcon="notes">
            Guides
          </Button>
        </div>
        <SectionNav className="ds-refpage__nav" label="Tool reference" groups={contents} current={page} onSelect={setPage} />
      </aside>

      <div className="ds-refpage__main">
        <TopBar
          className="ds-refpage__bar"
          start={null}
          end={
            <>
              <Button variant="ghost" trailingIcon="arrowDown">
                farm 2.0
              </Button>
              {barLinks.map((item) => (
                <Button key={item.id} variant="link" trailingIcon={item.menu ? "arrowDown" : undefined}>
                  {item.label}
                </Button>
              ))}
              <Button variant="link" trailingIcon="chevronRight">
                Open the Studio
              </Button>
            </>
          }
        />

        <main className="ds-refpage__content">
          <header className="ds-refpage__head">
            <h1 className="ds-refpage__title">
              The render tool <span className="ds-refpage__version">v2</span>
            </h1>
            <div className="ds-refpage__tools">
              <Button variant="ghost" size="sm" leadingIcon="file">
                Copy the call
              </Button>
              <Button variant="ghost" size="sm" leadingIcon="notes">
                Read the guide
              </Button>
              <Button variant="ghost" size="sm" leadingIcon="play">
                Open on the stage
              </Button>
            </div>
          </header>

          <div className="ds-refpage__text">
            <DefinitionList className="ds-refpage__list" title="Inputs" items={inputs} fieldsLabel="child inputs" />
            <DefinitionList className="ds-refpage__list" title="Answer" items={answer} fieldsLabel="child fields" open={["data"]} />
          </div>

          <div className="ds-refpage__aside">
            <CodePane title="A call and its answer" code={call} />
          </div>
        </main>
      </div>
    </div>
  );
}
