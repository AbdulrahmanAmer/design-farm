/**
 * Job 1: fix AI slop in an existing screen. The screen is the farm's own slop fixture (a "Flowly" team
 * dashboard, farm/test/fixtures/slop/before.html); the fixed screen is job1/after.html. The run follows
 * guides/unslop.md: look, audit, size, direction, the passes, check. Runs any number of times.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { repo, run } from "./client.ts";

const DIR = "docs/proof/e2e/job1";

await run("job 1, fix AI slop in an existing screen", async (tool, note) => {
  const guide = await tool("farm_guide", { job: "unslop" });
  console.log("   guide steps: " + (guide.data.guide.match(/^\d+\. \*\*[^*]+\*\*/gm) ?? []).join(" "));
  mkdirSync(join(repo, DIR), { recursive: true });
  copyFileSync(join(repo, "farm/test/fixtures/slop/before.html"), join(repo, DIR, "before.html"));

  note("1. Look, 2. Audit, 3. Size the job");
  await tool("farm_render", { target: DIR + "/before.html", widths: [1280, 390], out_dir: DIR + "/before" });
  const before = await tool("farm_slop_audit", { path: DIR + "/before.html", limit: 100 });
  console.log("   verdict " + before.data.verdict + "; by sign: " + JSON.stringify(before.data.by_sign));

  note("4. Direction, in five lines");
  console.log([
    "Product: Flowly shows a delivery team what it shipped this week and how much of it went out on time.",
    "Character: punctual, plain-spoken, inked.",
    "World: a dispatch office: paper slips, a ruled timetable, one stamp colour.",
    "Moments: the on-time figure (the number the team is judged by), and the velocity bars on their ruler.",
    "Signature: the ruler under the bars, 0 to 100 with ticks, so a bar reads as a measure and not as decoration.",
  ].map((l) => "   " + l).join("\n"));

  note("5. The passes. What the farm holds is asked first: scales from a quiet flat look");
  const hits = await tool("farm_search", { query: "flat crisp quiet light", kinds: ["recipe"], limit: 5 });
  console.log("   recipes: " + hits.data.hits.map((h: { id: string }) => h.id).join(", "));
  const tokens = await tool("farm_tokens", { recipe: "schematic" });
  const roles = tokens.data.roles as Record<string, string>;
  console.log("   taken from the farm: the 4 px spacing step (--ds-space-1 " + roles["--ds-space-1"] + "), radii " + roles["--ds-radius-xs"] + " and " + roles["--ds-radius-sm"] + ", weights " + roles["--ds-weight-regular"] + " and " + roles["--ds-weight-semibold"] + ". The colours are the screen's own (its direction), not a farm palette.");
  writeFileSync(join(repo, DIR, "after.html"), readFileSync(join(repo, "farm/e2e/job1.after.html"), "utf8"));
  console.log([
    "spacing: every value on the 4 px grid; one rail width (224), one page measure (960).",
    "colour: one neutral ramp (paper, surface, sunken; three inks), one petrol accent on the lead figure, the first bar, the primary action and the current section; no gradient, glow, blob or glass.",
    "icons: five line icons of one set, 16 px, stroke 1.5, in place of emoji.",
    "copy: 'Supercharge your workflow with seamless, AI-powered insights...' became what the screen shows; no exclamation marks; 'AI Assistant' is 'Assistant'; the footer states its number plainly; the headline names the screen ('This week\'s delivery') instead of greeting (the first fix kept 'Welcome back, Sarah.' and the audit named it: greeting-headline).",
    "type: one family, weights 400 and 600, sentence case, tabular numbers; sizes 12, 14, 16, 20, 28, 72.",
    "layout: left-aligned app page; three equal glowing cards became one lead figure and a two-line ledger; one primary action, the other two are links.",
    "details: radii 2 and 4 only; no shadow; the pink 'New' pill is gone (the first fix kept it as an outline tag and the audit named it again: new-badge).",
    "visuals: the three bars sit on a ruler with their values; the original gives them no names, none were invented.",
    "motion: one 120 ms background fade on the rail links; the pulse, the hover scaling and the bouncing bar are gone.",
  ].map((l) => "   " + l).join("\n"));

  note("6. Check");
  const after = await tool("farm_slop_audit", { path: DIR + "/after.html", limit: 100 });
  if (after.data.total !== 0) console.log("   left: " + after.data.findings.map((f: { rule: string; line: number; text?: string }) => `${f.rule}@${f.line}`).join(", "));
  await tool("farm_render", { target: DIR + "/after.html", widths: [1280, 390], out_dir: DIR + "/after" });
  const far = await tool("farm_compare", { a: DIR + "/before/shot-1280.png", b: DIR + "/after/shot-1280.png" });
  console.log("   " + JSON.stringify(far.data).slice(0, 400));
  if (after.data.total !== 0) throw new Error(`the audit still finds ${after.data.total} sign(s) in the fixed screen`);
  console.log("\n## 7. Report\nBefore: " + before.data.total + " findings, verdict " + before.data.verdict + ". After: " + after.data.total + ", verdict " + after.data.verdict + ".\nUNPROVEN: the last test of the guide (swap in another product's name) was judged by the author only; the bars' meaning is not in the original, so they carry values and no names.");
});
