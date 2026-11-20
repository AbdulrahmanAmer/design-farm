/**
 * Job 3 on a third-party reference: turn a reference image into a full design language, following
 * guides/harvest.md step by step, through the MCP server. The reference is refs/012-stripe-api-reference (a public
 * documentation page; other people's work: its image never leaves that folder, and so does every picture that
 * shows it). The rebuilt page takes its structure, proportions and design language, not its content or brand:
 * it documents one farm tool, farm_render.
 *
 * Repeatable: what the farm never overwrites (facets, the recipe, the components' registration, the language) is
 * skipped when it exists, and said so; every source file, check, render and compare runs again. Each run is one
 * round of the rebuild: its compare numbers are kept in docs/proof/e2e/job3/rounds.json and all rounds are
 * printed, so the record shows what changed between looking and looking again. Earlier records are
 * docs/proof/e2e/job3/run-N.md.
 *
 * Since this ran, a built language keeps only its rules: step 7 below wrote them into kits/manual/LANGUAGE.md and
 * patched kits/manual/tokens.css by hand, which is what the run found missing. Today the rules are
 * kits/manual/RULES.md, the other files are build output, and the same farm_language_build call builds again
 * what is stale. The record beside this file is the run as it happened.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run, type Tool } from "./client.ts";

/**
 * The design work this run wrote is in the farm now, and the run reads it from there, so there is one copy. The
 * record beside it (docs/proof/e2e) is the run as it happened; on a farm without these files the run cannot
 * make them again.
 */
const here = (path: string): string => readFileSync(join(repo, path), "utf8");

const REF = "012-stripe-api-reference";
const IMAGE = `refs/${REF}/reference.png`;
const PROOF = "docs/proof/e2e/job3";

// ---- The rounds of the rebuild: bump ROUND after looking at the sheet and changing something -------------------
const ROUND = 3;
const ROUNDS: Record<number, { changed: string[]; seen: string[] }> = {
  1: {
    changed: ["First build of the page, the three components, the palette and the shape."],
    seen: [
      "Looked at with same-scale bands of both pictures (the farm's sheet shows the two at different scales: see Findings).",
      "Side list, bar, title, first rule, row pitch and the code pane's top edge sit within 1 to 2 px of the reference.",
      "The code pane ends at y 1375; the reference's ends at 1484: ours is 107 px (7 lines) short.",
      "The text column ends at y 1916 and leaves the frame's foot empty; the reference's entries run to the frame's end.",
      "At 390 px the contents list starts 32 px in while everything above it starts at 16.",
      "Search field: ours is white with an edge and 36 px high; the reference's is the sunken tone and 30 px (SearchInput as the library has it).",
      "Bar: our version label is the second ink (Button ghost), the reference's is the first ink; our links are 13 px, the reference's 14; the icon registry has no down chevron, so the two menus carry a down arrow.",
      "The three tools beside the title have no hairlines between them; the reference has.",
      "The small button beside the search field has an accent label (Button surface); the reference's label is ink on the sunken tone.",
    ],
  },
  2: {
    changed: [
      "Page content: the sample call gains mix, full_page and a third next line, so the pane is 5 lines longer.",
      "Page content: the answer list gains its summary entry, so the text column runs to the frame's end.",
      "Page CSS, narrow layout: the contents list's inset is 8 px, so its group titles start on the page's 16 px edge.",
      "Nothing in a component or a facet changed: the language built in round 1 is still what the library holds.",
    ],
    seen: [
      "Left as they are, each for the reason in round 1's list: the search field's height and ground, the bar's label ink and size, the missing hairlines between the tools, the small button's accent label.",
      "Deliberate: links in the text keep a quiet underline, the pane's head is sentence case, and the answer's data entry is shown open to show the nested fields.",
      "After the change the pane ends at y 1455 (the reference's at 1484) and the text column runs to the frame's end.",
      "On the dashboard with OTHER facets (palette slate-indigo on depth lifted, shape capsule): the cards barely leave the white frame. The palette's --ds-shade was 0.2 alpha and its frame and cards are both white, so a shadow is all that separates them; violet, which lifted was made with, carries 0.55. In its own recipe (flat) the shade is never drawn, which is why round 1 did not show it.",
    ],
  },
  3: {
    changed: [
      "Palette slate-indigo: --ds-shade from rgba(26, 44, 68, 0.2) to rgba(26, 44, 68, 0.42), so cards separate on depths that draw shadows. The facet is this run's own and farm_facet_add never overwrites, so the file is edited by the script and farm_sync is called; the same token is brought up to date in kits/manual/tokens.css.",
      "Nothing on the rebuilt page changed: the recipe's depth is flat and draws no shade.",
    ],
    seen: [],
  },
};

// ---- What the run found in the farm's own tools (not patched: reported) ---------------------------------------
const FINDINGS = [
  "farm_compare_sheet {a: the reference, b: our render, both 1360 x 2000}: the sheet (1087 x 626) shows a whole at about a quarter scale and b cut to its top 900 px at half scale. The two halves are not at the same scale, so positions cannot be compared on it. This run looked at same-scale bands made with Pillow, kept in the reference's folder.",
  "farm_measure_image on the whole frame suggests bg-accent #1874c4 and fills #ffc484, #ffffc4: these are subpixel fringes of dark text, not colours of the design. The real accent (#533afd, 0.1% of the frame) is absent and character.accent is an empty list. An agent that trusts 'roles' on a text-heavy capture gets a wrong palette.",
  "farm_measure_image with crop: the summary line and character are the whole frame's, the same for every crop; and one crop returned a share above 1 (#ecf1f6 1.0033).",
  "farm_measure_image gives thin text as blends (#603afd for #533afd, #746782 for #50617a): exact inks needed a per-pixel read outside the farm. There is no way to ask for the darkest frequent colour of a crop.",
  "farm_compare on this pair: accent 0 and hue gap n/a, because the reference's accent is too small to count. The palette half of the verdict rests on the surface distance alone (0.005); whether a rebuild with a wrong accent would still read COPY was not tested.",
  "farm_component_new {name: DefinitionList, variant_of: KeyValueList}: refused with 'shares a word with registered components: TaskList (list)', and the refusal advises 'or with variant_of naming the one it sits beside', which the call already carried. Only force got through.",
  "No tool records a variant added to an existing component: Button has link in its code and not in the registry's variant list.",
  "farm_language_build never overwrites and nothing refreshes a kit: a component fixed after the build leaves kits/<id>/components.css behind. Here round 2 changed only the page, so the kit is current; the order (language before the last fix round) was this run's mistake to avoid.",
  "farm_render {show: component:CodePane, recipe: manual, widths: [1280, 390], full_page: true} answers clipped none for both pictures, yet the third example (a 240 px pane) holds a line that scrolls sideways and the picture cuts it at 'guide --job harve'. clipped does not see a box that scrolls on the x axis, so 'none' is not proof that nothing is hidden.",
  "farm_lint on studio/rebuilds reports 128 findings in the three existing pages (class names that are not ds- BEM): the form the brief says to copy does not pass the farm's own lint. The new page does.",
];

// ---- Step 2: what the reference holds, read per pixel, and what the facets set -------------------------------
// Each crop is asked from farm_measure_image in the run; `set` is the value the facet or component uses.
const MEASURE: { what: string; crop: string; set: string; role: string }[] = [
  { what: "every rule (row dividers, pane and control edges, the side and top bar edges)", crop: "306,220,478,1", set: "#d4dee9", role: "--ds-border-default" },
  { what: "the current page in the side list: fill and label", crop: "34,808,210,24", set: "#edebff and #533afd", role: "--ds-bg-accent-soft, --ds-text-accent" },
  { what: "links in the top bar", crop: "1006,20,88,16", set: "#533afd", role: "--ds-text-accent, --ds-bg-accent" },
  { what: "code pane, body ground", crop: "1100,300,150,100", set: "#f4f7fa", role: "--ds-bg-sunken" },
  { what: "code pane, head ground", crop: "830,144,300,6", set: "#ecf1f6", role: "--ds-bg-hover (and sunken mixed 25% toward the rule colour in CodePane)" },
  { what: "page title (bold text)", crop: "306,98,210,30", set: "#1a2c44", role: "--ds-text-primary, --ds-ink" },
  { what: "side list labels (regular text)", crop: "32,104,80,16", set: "#50617a", role: "--ds-text-secondary" },
  { what: "code: a string value", crop: "896,198,190,12", set: "#217005", role: "--ds-text-success" },
  { what: "code: a number", crop: "922,230,28,12", set: "#b13600", role: "--ds-text-warn" },
  { what: "code: null", crop: "955,277,28,12", set: "#045ad0", role: "--ds-status-new (as text it folds into --ds-text-accent: see deviations)" },
];

// ---- Step 3: the facets, written from the measure ---------------------------------------------------------------
const PALETTE = here("tokens/facets/palette/slate-indigo.css");

const SHAPE = here("tokens/facets/shape/steady.css");

// ---- Step 5: the components the reference needs and the library does not hold --------------------------------
type Source = { name: string; layer: "navigation" | "widget"; dir: string; purpose: string; from: string[]; variant_of?: string; tsx: string; css: string; example: string };

const SECTION_NAV: Source = {
  name: "SectionNav",
  layer: "navigation",
  dir: "ui/components/navigation",
  purpose: "The contents of a manual down the side: runs of text links in folding groups, one level of pages under a link, and one current page.",
  from: [REF],
  tsx: here("ui/components/navigation/SectionNav.tsx"),
  css: here("ui/components/navigation/SectionNav.css"),
  example: here("ui/components/navigation/SectionNav.example.tsx"),
};

const DEFINITION_LIST: Source = {
  name: "DefinitionList",
  layer: "widget",
  dir: "ui/components/widgets",
  purpose: "Reference entries for names the code uses: the name in mono with its type beside it, the long text under it, one rule between entries, and an entry's own fields folded behind one button.",
  from: [REF, "KeyValueList"],
  variant_of: "KeyValueList",
  tsx: here("ui/components/widgets/DefinitionList.tsx"),
  css: here("ui/components/widgets/DefinitionList.css"),
  example: here("ui/components/widgets/DefinitionList.example.tsx"),
};

const CODE_PANE: Source = {
  name: "CodePane",
  layer: "widget",
  dir: "ui/components/widgets",
  purpose: "Code beside the text it belongs to: a titled pane on the sunken ground, set in mono, with JSON tinted by kind through the text roles.",
  from: [REF],
  tsx: here("ui/components/widgets/CodePane.tsx"),
  css: here("ui/components/widgets/CodePane.css"),
  example: here("ui/components/widgets/CodePane.example.tsx"),
};

const COMPONENTS = [SECTION_NAV, DEFINITION_LIST, CODE_PANE];

// A variant, not a new component (the guide's "variant before new"): the reference's top-bar links are actions set
// as links (accent label, no ground). Button holds eight variants and none of them is that; a ninth is three lines.
const BUTTON_VARIANT = {
  tsxFrom: `"danger" | "danger-soft";`,
  tsxTo: `"danger" | "danger-soft" | "link";`,
  css: `/* link = an action set as a link in a bar or beside a heading: the accent label, no ground */
.ds-btn--link { background: transparent; color: var(--ds-text-accent); padding-inline: var(--ds-space-2); }
.ds-btn--link:hover { text-decoration: underline; text-underline-offset: 3px; }

`,
};

// ---- Step 6: the reference rebuilt as a page of library components, with the farm's own content --------------
const PAGE_TSX = here("studio/rebuilds/Reference.tsx");

const PAGE_CSS = here("studio/rebuilds/Reference.css");

const PAGE = ["studio/rebuilds/Reference.tsx", "studio/rebuilds/Reference.css"];

// ---- Step 7: the rules of the language, written into kits/manual/LANGUAGE.md ---------------------------------
const RULES = `Manual is for pages people read to look something up: tool and API references, settings, changelogs, runbooks.

- White is the page. The sunken tone (\`--ds-bg-sunken\`) is for code and fields only, never for a whole section.
- One rule colour (\`--ds-border-default\`) draws every edge: rows, panes, controls, the side and the bar. No shadow anywhere.
- Indigo is for links, the page being read and the one primary action. Never a ground for a section, never decoration.
- Names the code uses are mono and bold; their types sit beside them in the secondary ink; long text goes under, not beside.
- Code tints come from the text roles: strings success, numbers warn, the words true, false and null accent. No fourth tint.
- One 8 px corner for controls and panes, 4 px for small marks, a pill only for a fold button.
- Headings are sentence case in the body face, bold or semibold. No uppercase labels, no tracking.
- Never: a card grid for reference text, a table where a cell runs past three lines, a second accent.
`;

// ------------------------------------------------------------------------------------------------------------------
const put = (path: string, text: string) => writeFileSync(join(repo, path), text);
const have = async (tool: Tool, kind: string, id: string, more: Record<string, unknown> = {}) =>
  ((await tool("farm_list", { kind, limit: 200, ...more })).data.items as { id: string }[]).some((item) => item.id === id);
const top = (data: any, n = 5) => // eslint-disable-line @typescript-eslint/no-explicit-any
  (data.palette.colors as { hex: string; share: number }[]).slice(0, n).map((c) => `${c.hex} ${c.share}`).join(", ") +
  " | fills: " + ((data.palette.fills ?? []) as { hex: string; share: number }[]).slice(0, 3).map((c) => `${c.hex} ${c.share}`).join(", ");
const clippedOf = (shot: any) => JSON.stringify(shot.data.files.map((f: { clipped?: unknown[] }) => (f.clipped?.length ? f.clipped : "none"))); // eslint-disable-line @typescript-eslint/no-explicit-any

await run("job 3, a third-party reference image to a full design language (harvest of 012)", async (tool, note) => {
  mkdirSync(join(repo, PROOF), { recursive: true });
  const guide = await tool("farm_guide", { job: "harvest" });
  console.log("   guide steps: " + (guide.data.guide.match(/^\d+\. \*\*[^*]+\*\*/gm) ?? []).join(" "));
  console.log(`   this is round ${ROUND} of the rebuild. Changed for this round:\n` + ROUNDS[ROUND].changed.map((c) => "   - " + c).join("\n"));

  note("1. Take it in");
  const ref = await tool("farm_get", { kind: "reference", id: REF });
  console.log("   Already taken in by another session earlier today (farm_ref_add is not called again). Registry entry: " + JSON.stringify(ref.data.entry ?? ref.data).slice(0, 420));
  console.log("   Third-party: a public documentation page. Its image stays in refs/" + REF + "/ (gitignored); so does every picture that shows it.");

  note("2. Measure, do not eyeball");
  const whole = await tool("farm_measure_image", { image: IMAGE });
  console.log("   whole frame: " + top(whole.data, 7) + "\n   suggested roles: " + JSON.stringify(whole.data.palette.roles) + "\n   character: " + JSON.stringify({ ...whole.data.character, surface: undefined, hue_families: undefined }));
  console.log("   Read with care: the text is rendered with subpixel smoothing, so the frame's 'fills' and the suggested bg-accent (" + whole.data.palette.roles["bg-accent"] + ") are colour fringes of dark text, not design colours. The accent covers about 0.1% of the frame and only shows in a crop.");
  console.log("\n   | what | crop | farm_measure_image, strongest colours | set | role |\n   |---|---|---|---|---|");
  for (const m of MEASURE) {
    const part = await tool("farm_measure_image", { image: IMAGE, crop: m.crop, colors: 8 });
    const found = m.set.match(/#[0-9a-f]{6}/g)!.map((hex) => (JSON.stringify(part.data.palette).includes(hex) ? `${hex} measured exactly` : `${hex} not in the answer`)).join("; ");
    console.log(`   | ${m.what} | ${m.crop} | ${top(part.data, 4)} | ${m.set} (${found}) | ${m.role} |`);
  }
  console.log([
    "",
    "   Where the tool's answer was a blend (thin text), the exact value was read per pixel with Pillow, outside the farm's tools:",
    "   ink #1a2c44 (978 px of the title), secondary #50617a, string #217005, number #b13600, null and the small flag link #045ad0.",
    "   Geometry, read per pixel: side 250 px with a 1 px rule; bar 56 px; text column 306 to 784 and code pane 826 to 1304 (478 px each, 42 px apart, 56 px gutters);",
    "   row pitch 85 px for a one-line entry, 22 px text lines, 32 px side-list pitch (28 px nested); corners 4 px (current page), 8 px (search field, code pane), a full pill (fold button); no shadow anywhere.",
  ].join("\n"));

  note("3. Split into facets: reuse or add, axis by axis");
  const violet = await tool("farm_get", { kind: "facet", id: "palette/violet" });
  const crisp = await tool("farm_get", { kind: "facet", id: "shape/crisp" });
  const rounded = await tool("farm_get", { kind: "facet", id: "shape/rounded" });
  const system = await tool("farm_get", { kind: "facet", id: "type/system" });
  await tool("farm_get", { kind: "facet", id: "depth/flat" });
  const v = violet.data.roles;
  console.log(`   nearest palette held, violet: accent ${v["--ds-bg-accent"]}, ink ${v["--ds-text-primary"]}, app ${v["--ds-bg-app"]}, canvas ${v["--ds-bg-canvas"]}, rule ${v["--ds-border-default"]}`);
  console.log("   shape/crisp " + JSON.stringify(crisp.data.roles) + "\n   shape/rounded " + JSON.stringify(rounded.data.roles) + "\n   type/system " + JSON.stringify(system.data.roles));
  console.log([
    "palette: ADD slate-indigo. Measured: paper #ffffff, ink #1a2c44 (hue 214), accent #533afd, soft #edebff, rule #d4dee9, sunken #f4f7fa. Violet is the nearest held and is not it: a lilac-tinted ground, a navy-violet ink and a softer accent (#7466ee); the other light palettes have no indigo.",
    "depth: REUSE flat. Measured: no shadow in the frame; every edge is the one 1 px rule, which is what flat draws from --ds-border-default.",
    "shape: ADD steady. Measured: 4 px (current page), 8 px (search field and code pane), pill (fold button). crisp gives controls 4 and panes 6, rounded gives controls 10 and panes 16: neither puts controls and panes on the same 8 px.",
    "type: REUSE system. The reference's own face is a commercial one, not a Google font, so no web font is added; in this capture the text is drawn in the platform face, which is what system sets. Mono is the base role --ds-font-mono.",
    "density: REUSE comfortable. Measured: 32 px list pitch, 20 and 16 px row padding, 56 px bar: the 4 px grid at x1.",
  ].map((l) => "   " + l).join("\n"));

  note("4. Add them, and name the look");
  mkdirSync(join(repo, "refs", REF, "facets"), { recursive: true });
  const drafts = { palette: `refs/${REF}/facets/slate-indigo.css`, shape: `refs/${REF}/facets/steady.css` };
  put(drafts.palette, PALETTE);
  put(drafts.shape, SHAPE);
  const contrast = await tool("farm_contrast", { file: drafts.palette });
  console.log("   " + (contrast.data.pairs as { text: string; ground: string; ratio: number; min: number; must: boolean }[]).map((p) => `${p.text.replace("--ds-", "")} on ${p.ground.replace("--ds-", "")} ${p.ratio} (min ${p.min}${p.must ? ", must" : ""})`).join("; "));
  if (await have(tool, "facet", "palette/slate-indigo", { axis: "palette" })) {
    console.log("   palette/slate-indigo is already in the farm (an earlier run): farm_facet_add never overwrites, so it is skipped.");
    const filed = "tokens/facets/palette/slate-indigo.css";
    if (readFileSync(join(repo, filed), "utf8") !== PALETTE) {
      put(filed, PALETTE);
      console.log("   " + filed + " differed from this run's palette (a fix made after looking: see the rounds in step 6). It is edited by hand, as AGENTS.md allows for a file followed by farm_sync:");
      const synced = await tool("farm_sync");
      console.log("   " + JSON.stringify(synced.data).slice(0, 300));
    }
  } else await tool("farm_facet_add", { axis: "palette", id: "slate-indigo", file: drafts.palette, ref: REF, note: "White paper, slate ink, one indigo for links and the current page; code tints on the success, warn and accent text roles." });
  if (await have(tool, "facet", "shape/steady", { axis: "shape" })) console.log("   shape/steady is already in the farm (an earlier run): skipped.");
  else await tool("farm_facet_add", { axis: "shape", id: "steady", file: drafts.shape, ref: REF, note: "One 8 px corner for controls and panes, 4 px for small marks." });
  if (await have(tool, "recipe", "manual")) console.log("   recipe manual is already in the farm (an earlier run): skipped.");
  else await tool("farm_recipe_add", { name: "manual", palette: "slate-indigo", depth: "flat", shape: "steady", type: "system", density: "comfortable", ref: REF, note: "The look of a reference manual: white paper, one rule colour, indigo links." });
  await tool("farm_contrast", { recipe: "manual" });

  note("5. Components: variant before new");
  for (const query of ["side navigation contents text links groups", "definition attribute name type description row", "code block json pane syntax", "link button accent label"]) {
    const found = await tool("farm_search", { query, kinds: ["component"], limit: 5 });
    console.log("   " + ((found.data.hits as { id: string; match: number }[]).map((h) => `${h.id} (${h.match})`).join(", ") || "no hit"));
  }
  console.log([
    "   The reference's parts, and what the library has for each:",
    "   - top bar: TopBar, as it is.",
    "   - search field: SearchInput, as it is (36 px high, the reference's is 30).",
    "   - bar links and the tools beside the title: Button. Its ghost variant covers the grey tools; the accent links need a VARIANT, link (accent label, no ground). A variant, not a component: same element, same sizes, same icon slots.",
    "   - the small button beside the search field: Button surface, small. The dark-look switch: IconButton.",
    "   - side list of text links in folding groups with one current page: nothing. SideRail is an icon rail, NavTabs needs an icon for each tab and has no groups. NEW: SectionNav.",
    "   - entries (name, type, text, child fields): nothing. KeyValueList is label and value on one line. NEW: DefinitionList, beside KeyValueList.",
    "   - titled code pane with tinted JSON: nothing. NEW: CodePane.",
  ].join("\n"));

  const buttonTsx = readFileSync(join(repo, "ui/components/primitives/Button.tsx"), "utf8");
  const buttonCss = readFileSync(join(repo, "ui/components/primitives/Button.css"), "utf8");
  if (!buttonTsx.includes(`| "link"`)) {
    if (!buttonTsx.includes(BUTTON_VARIANT.tsxFrom)) throw new Error("Button.tsx: the variant list is not where the patch expects it");
    put("ui/components/primitives/Button.tsx", buttonTsx.replace(BUTTON_VARIANT.tsxFrom, BUTTON_VARIANT.tsxTo));
  }
  if (!buttonCss.includes(".ds-btn--link")) {
    const anchor = "\n/* IconButton */";
    if (!buttonCss.includes(anchor)) throw new Error("Button.css: the IconButton section is not where the patch expects it");
    put("ui/components/primitives/Button.css", buttonCss.replace(anchor, BUTTON_VARIANT.css + anchor));
  }
  console.log("   Button: variant link is in Button.tsx and Button.css. No tool records a new variant of an existing component, so the registry's variant list for Button is unchanged (a finding).");

  for (const c of COMPONENTS) {
    const files = [`${c.dir}/${c.name}.tsx`, `${c.dir}/${c.name}.css`, `${c.dir}/${c.name}.example.tsx`];
    if (await have(tool, "component", c.name)) console.log(`   ${c.name} is already registered (an earlier run): the scaffold call is skipped.`);
    else {
      const args = { name: c.name, layer: c.layer, purpose: c.purpose, ref: REF, from: c.from, ...(c.variant_of ? { variant_of: c.variant_of } : {}) };
      try {
        await tool("farm_component_new", args);
      } catch (e) {
        console.log(`   The farm names a near match (${(e as Error).message.slice(0, 200)}). It was read in step 5 and does another job, so the call is repeated with force.`);
        await tool("farm_component_new", { ...args, force: true });
      }
    }
    put(files[0], c.tsx);
    put(files[1], c.css);
    put(files[2], c.example);
    console.log("   wrote " + files.join(", "));
    const lint = await tool("farm_lint", { files });
    if (lint.data.total) throw new Error(`lint findings in ${c.name}: ` + JSON.stringify(lint.data.findings));
  }

  note("6. Rebuild the reference as a page of library components, and compare");
  put(PAGE[0], PAGE_TSX);
  put(PAGE[1], PAGE_CSS);
  console.log("   wrote " + PAGE.join(", ") + " (the stage shows it as page:reference). Content: the reference page of farm_render; no name, mark or text of the reference's owner.");
  const pageLint = await tool("farm_lint", { files: [...PAGE, "ui/components/primitives/Button.css"] });
  if (pageLint.data.total) throw new Error("lint findings in the page: " + JSON.stringify(pageLint.data.findings));
  const tsc = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit"], { cwd: repo, encoding: "utf8", timeout: 240_000 });
  console.log("\n$ node node_modules/typescript/bin/tsc --noEmit\n" + (tsc.stdout + tsc.stderr).trim() + "\nexit " + tsc.status);
  if (tsc.status !== 0) throw new Error("tsc exit " + tsc.status);

  for (const c of COMPONENTS) {
    for (const [recipe, widths] of [["manual", [1280, 390]], ["schematic-night", [1280]], ["soft-cobalt", [1280]]] as const) {
      const shot = await tool("farm_render", { show: `component:${c.name}`, recipe, widths, full_page: true, out_dir: `${PROOF}/components/${c.name}/${recipe}` });
      console.log("   clipped: " + clippedOf(shot));
    }
    await tool("farm_component_done", { name: c.name });
  }

  const out = `${PROOF}/rebuild/round-${ROUND}`;
  const wide = await tool("farm_render", { show: "page:reference", recipe: "manual", widths: [1360], height: 2000, out_dir: out });
  console.log("   clipped: " + clippedOf(wide) + "   (the reference is 1360 x 2000: one viewport of the same size)");
  const phone = await tool("farm_render", { show: "page:reference", recipe: "manual", widths: [390], full_page: true, out_dir: out });
  console.log("   clipped: " + clippedOf(phone));
  const ours = `${out}/shot-1360.png`;
  const compared = await tool("farm_compare", { a: IMAGE, b: ours });
  const d = compared.data;
  const numbers = { verdict: d.verdict, structure: d.structure, edges_sim: d.edges_sim, ink_sim: d.ink_sim, accent: d.palette.accent, hue_gap: d.palette.hue_gap, surface: d.palette.surface, pixel_diff: d.pixel_diff };
  console.log("   " + JSON.stringify(numbers) + "\n   thresholds: " + JSON.stringify(d.thresholds) + "\n   reading: " + d.reading);
  const sheet = `refs/${REF}/rebuild-compare-round-${ROUND}.png`;
  await tool("farm_compare_sheet", { a: IMAGE, b: ours, out: sheet });
  await tool("farm_compare_sheet", { a: IMAGE, b: ours, out: `${PROOF}/sheet.png` }, { refusal: true });
  const measuredOurs = await tool("farm_measure_image", { image: ours });
  console.log("   our render, whole frame: " + top(measuredOurs.data, 7));

  const roundsFile = join(repo, PROOF, "rounds.json");
  const rounds: Record<string, { at: string; changed: string[]; seen: string[]; numbers: typeof numbers; sheet: string; shot: string }> = existsSync(roundsFile) ? JSON.parse(readFileSync(roundsFile, "utf8")) : {};
  rounds[ROUND] = { at: new Date().toISOString(), changed: ROUNDS[ROUND].changed, seen: ROUNDS[ROUND].seen, numbers, sheet, shot: ours };
  writeFileSync(roundsFile, JSON.stringify(rounds, null, 2) + "\n");
  console.log("\n   Rounds of the rebuild (docs/proof/e2e/job3/rounds.json; a round is one run of this script, the sheet of each stays in the reference's folder):");
  for (const [n, r] of Object.entries(rounds)) {
    console.log(`   Round ${n} (${r.at}): ${JSON.stringify(r.numbers)}\n     sheet ${r.sheet}; our render ${r.shot}`);
    for (const c of ROUNDS[Number(n)]?.changed ?? r.changed) console.log("     changed for it: " + c);
    for (const s of ROUNDS[Number(n)]?.seen ?? r.seen) console.log("     seen on its sheet: " + s);
  }

  console.log("\n   The new facets against other facets (the guide: fix what only works in its own recipe):");
  await tool("farm_render", { show: "page:dashboard", recipe: "manual", widths: [1280, 390], out_dir: `${PROOF}/dashboard` });
  await tool("farm_render", { show: "page:dashboard", mix: { palette: "slate-indigo", depth: "lifted", shape: "capsule", type: "manrope", density: "roomy" }, widths: [1280], out_dir: `${PROOF}/mix-palette-on-lifted-capsule` });
  await tool("farm_render", { show: "page:dashboard", mix: { palette: "celadon", depth: "glass-still", shape: "steady", type: "plex", density: "compact" }, widths: [1280], out_dir: `${PROOF}/mix-shape-on-celadon-glass` });
  await tool("farm_render", { show: "page:dashboard", mix: { palette: "slate-indigo", depth: "neumorphic", shape: "steady", type: "system", density: "comfortable" }, widths: [1280], out_dir: `${PROOF}/mix-palette-on-neumorphic` });
  const night = await tool("farm_render", { show: "page:reference", recipe: "schematic-night", widths: [1360], height: 2000, out_dir: `${PROOF}/page-in-schematic-night` });
  console.log("   clipped: " + clippedOf(night) + "   (the rebuilt page and its three components in a dark look they were not made in)");

  note("7. Make it a language");
  if (await have(tool, "language", "manual")) console.log("   language manual is already built (an earlier run): farm_language_build never overwrites, so it is skipped.");
  else await tool("farm_language_build", { id: "manual", recipe: "manual", title: "Manual" });
  const languageFile = "kits/manual/LANGUAGE.md";
  const language = readFileSync(join(repo, languageFile), "utf8");
  const marker = /<!-- The agent that uses this language writes its rules here[^>]*-->/;
  if (marker.test(language)) {
    put(languageFile, language.replace(marker, RULES.trimEnd()));
    console.log("   wrote the Rules section of " + languageFile);
  } else console.log("   the Rules section of " + languageFile + " is already written.");
  const kitTokens = readFileSync(join(repo, "kits/manual/tokens.css"), "utf8");
  const shade = PALETTE.match(/--ds-shade: [^;]+;/)![0];
  if (!kitTokens.includes(shade)) {
    const was = kitTokens.match(/--ds-shade: [^;]+;/g) ?? [];
    if (was.length !== 1) throw new Error("kits/manual/tokens.css: expected one --ds-shade, found " + was.length);
    put("kits/manual/tokens.css", kitTokens.replace(was[0], shade));
    console.log(`   kits/manual/tokens.css: ${was[0]} brought up to the palette's ${shade} by hand (no tool refreshes a built language).`);
  }
  const kitNow = readFileSync(join(repo, "kits/manual/tokens.css"), "utf8");
  const paletteRoles = [...PALETTE.matchAll(/^\s*(--ds-[a-z0-9-]+: [^;]+;)/gm)].map((m) => m[1]);
  const behind = paletteRoles.filter((line) => !kitNow.includes(line));
  console.log("   kits/manual/tokens.css against the palette, role for role: " + (behind.length ? "BEHIND for " + behind.join(" ") : `all ${paletteRoles.length} palette roles are in it with the facet's values`));
  if (behind.length) throw new Error("the kit's tokens are behind the palette: " + behind.join(" "));
  const squeezed = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim();
  const kitCss = squeezed(readFileSync(join(repo, "kits/manual/components.css"), "utf8"));
  const stale = [...COMPONENTS.map((c) => ({ name: c.name, css: c.css })), { name: "Button link", css: ".ds-btn--link:hover { text-decoration: underline; text-underline-offset: 3px; }" }].filter((c) => !kitCss.includes(squeezed(c.css)));
  console.log("   kits/manual/components.css against the library, rule for rule: " + (stale.length ? "BEHIND for " + stale.map((c) => c.name).join(", ") : "SectionNav, DefinitionList, CodePane and Button link are in it as the library has them"));
  if (stale.length) throw new Error("the kit is behind the library for: " + stale.map((c) => c.name).join(", "));
  const kit = await tool("farm_get", { kind: "language", id: "manual" });
  console.log("   " + JSON.stringify(kit.data).slice(0, 400));
  await tool("farm_render", { target: "kits/manual/specimen.html", widths: [1280], out_dir: `${PROOF}/specimen` });
  console.log("   No dark partner: none was designed in this run (not done).");

  note("8. Record");
  const notesFile = `refs/${REF}/notes.md`;
  const before = readFileSync(join(repo, notesFile), "utf8");
  const cut = before.indexOf("\n## Harvest of 2026-11-20 (job 3");
  let kept = (cut < 0 ? before : before.slice(0, cut)).trimEnd();
  const earlier = "Earlier, partial use (kept as written): one idea was taken for the kit `kits/schematic-reference`. The full harvest is the section below.";
  if (!kept.includes(earlier)) kept = kept.replace(/\n\nHarvested 2026-11-20 for the kit/, `\n\n${earlier}\n\nHarvested 2026-11-20 for the kit`);
  const last = rounds[String(Math.max(...Object.keys(rounds).map(Number)))];
  put(notesFile, kept + `

## Harvest of 2026-11-20 (job 3, through the MCP; record in docs/proof/e2e/job3.md)

The whole look, split into facets, with the page rebuilt from library components (\`studio/rebuilds/Reference.tsx\`,
on the stage as \`page:reference\`). The rebuilt page takes the structure, proportions and design language; its content
is the farm's own (the reference page of \`farm_render\`), with no name, mark or text of the reference's owner.

### Measured

\`farm_measure_image\` on crops gave the flat fills exactly; thin text comes back as a blend, so the inks were read
per pixel (Pillow).

| what | value | role |
|---|---|---|
| paper | \`#ffffff\` | \`--ds-bg-app\`, \`--ds-bg-surface\` |
| every rule and edge | \`#d4dee9\` | \`--ds-border-default\` |
| ink (title, names, body) | \`#1a2c44\` | \`--ds-text-primary\`, \`--ds-ink\` |
| second ink (side list, tools, types) | \`#50617a\` | \`--ds-text-secondary\` |
| accent (links, the current page) | \`#533afd\` | \`--ds-bg-accent\`, \`--ds-text-accent\` |
| current page fill | \`#edebff\` | \`--ds-bg-accent-soft\` |
| code and field ground | \`#f4f7fa\` | \`--ds-bg-sunken\` |
| code pane head | \`#ecf1f6\` | \`--ds-bg-hover\`; in CodePane: sunken mixed 25% toward the rule colour, which gives the same value |
| code string, number, null | \`#217005\`, \`#b13600\`, \`#045ad0\` | \`--ds-text-success\`, \`--ds-text-warn\`, \`--ds-status-new\` |
| corners | 4 px, 8 px, pill | \`shape/steady\` xs, md and lg; the pill is the base role |
| geometry at 1360 | side 250, bar 56, two 478 px columns 42 apart, 56 px gutters, rows 85 px, lines 22 px | the page's CSS |

### Reused

depth \`flat\` (no shadow in the frame; one rule draws every edge), type \`system\` (the reference's face is a commercial
one, not a Google font; the capture is in the platform face), density \`comfortable\` (the 4 px grid at x1).
Components as they are: TopBar, SearchInput, Button, IconButton.

### Added

- \`palette/slate-indigo\` (43 roles), \`shape/steady\`, recipe \`manual\`, language \`kits/manual\`.
- Components: \`SectionNav\` (navigation), \`DefinitionList\` and \`CodePane\` (widgets).
- A variant: \`Button\` \`link\` (an action set as a link: accent label, no ground).

### Compared with the reference (round ${Object.keys(rounds).length}, at 1360 x 2000)

${JSON.stringify(last.numbers)}. The sheet is \`${last.sheet}\` (local, never committed).
All rounds: \`docs/proof/e2e/job3/rounds.json\`.

### Deviations (deliberate)

- \`--ds-bg-canvas\` is the sunken tone \`#f4f7fa\`, not white: the reference has no canvas behind its page, and the
  farm's framed pages need one that differs from the frame. The rebuilt page paints itself with \`--ds-bg-app\`.
- The reference has a second blue (\`#045ad0\`: the word null in code, a small flag link). The farm has no role for a
  second link colour, so both read \`--ds-text-accent\`; the value is kept in \`--ds-status-new\`.
- \`--ds-text-muted\` is \`#64748b\`, darker than the reference's lightest labels, so it holds 4.5:1 on white.
- Links in running text keep a quiet underline; the reference marks them by colour alone.
- The code pane's head is sentence case; the reference sets it in capitals.
- Danger, the soft grounds, the dashed border, hover and highlight are designed to sit with the measured values, not measured.

### Not done

No dark partner. The search field is the library's (36 px high, the reference's is 30). The registry's variant list
for Button does not name \`link\`: no tool writes a variant.
`);
  console.log("   wrote " + notesFile + " (the earlier text is kept and marked as the earlier, partial use)");

  note("Findings: what the farm's tools got wrong or left unclear for an agent (reported, not patched)");
  console.log(FINDINGS.map((f) => "- " + f).join("\n"));
  console.log("\n");
  const status = await tool("farm_status");
  if (status.data.drift.length) throw new Error("drift after the run: " + status.data.drift.join("; "));
});
