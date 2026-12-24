#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const FARM = resolve(HERE, "..");
export const WATCHED = ["remix", "ui", "studio", "kits"];
const SHEETS = [".css", ".scss", ".less"];
const CODE = [".tsx", ".jsx"];
const PAGES = [".html", ".htm"];
const BUDGET_MS = 4000;
const SHOW_MAX = 12;
const HOUSE = "house.json";
const TRIAL = /house:\s*trial/;
export const STOP = "stop: this is a default; redirect to the reference's measured geometry (guides/standards.md) and the farm's facets.";
const MAKER = ["houses", "react-vite", "house", "maker"];

const slashed = (file) => file.split(sep).join("/");
const relIn = (root, file) => { const rel = slashed(relative(root, file)); return rel.startsWith("../") || rel === ".." || isAbsolute(rel) ? null : rel; };
const from = (root, ...way) => import(pathToFileURL(join(root, ...way)).href);

export function watchedPath(file, root = FARM) {
  if (typeof file !== "string" || !file) return null;
  const abs = isAbsolute(file) ? file : resolve(root, file);
  if (![".css", ...PAGES].includes(extname(abs).toLowerCase())) return null;
  const rel = relIn(root, abs);
  return rel && WATCHED.includes(rel.split("/")[0].toLowerCase()) ? rel : null;
}

export function before(input, after) {
  const res = input.tool_response ?? {};
  if (typeof res.originalFile === "string") return res.originalFile;
  const t = input.tool_input ?? {};
  const edits = input.tool_name === "MultiEdit" ? t.edits : input.tool_name === "Edit" ? [t] : null;
  if (!Array.isArray(edits)) return null;
  let text = after;
  for (const e of [...edits].reverse()) {
    if (typeof e?.new_string !== "string" || typeof e?.old_string !== "string") return null;
    if (!e.new_string || !text.includes(e.new_string)) return null;
    text = e.replace_all ? text.split(e.new_string).join(e.old_string) : text.replace(e.new_string, () => e.old_string);
  }
  return text;
}

export function introduced(after, prior, keyOf = (one) => `${one.rule}\u0000${one.found}`) {
  const seen = new Map();
  for (const one of prior) seen.set(keyOf(one), (seen.get(keyOf(one)) ?? 0) + 1);
  return after.filter((one) => {
    const left = seen.get(keyOf(one)) ?? 0;
    if (left > 0) seen.set(keyOf(one), left - 1);
    return left <= 0;
  });
}

const slopLines = (rel, findings) => findings.map((f) => `- ${rel}:${f.line} [${f.sign}/${f.rule}] ${f.found}\n  fix: ${f.fix}`);
const cut = (lines, more) => (lines.length > SHOW_MAX ? [...lines.slice(0, SHOW_MAX), `- and ${lines.length - SHOW_MAX} more${more}`] : lines);

export function reasonOf(rel, findings) {
  const defaults = findings.filter((f) => f.sign === "defaults").length;
  return [
    `design-guard, ${rel}: ${findings.length} finding(s) this write introduced, ${defaults} of them your own design defaults.`,
    STOP,
    ...cut(slopLines(rel, findings), ` (node bin/farm.mjs slop_audit --path ${rel})`),
    "Rewrite these from the reference's measured numbers and the farm's roles (farm_search, farm_tokens), then check the render with farm_geometry.",
  ].join("\n");
}

async function slopFresh(root, rel, text, prior) {
  const { auditText } = await from(root, "farm", "lib", "slop.ts");
  const now = auditText(text, rel);
  return now.length && prior !== null ? introduced(now, auditText(prior, rel)) : now;
}

function closedRun(root, rel) {
  const [, run] = /^remix\/([^/]+)\//.exec(rel) ?? [];
  const file = run ? join(root, "remix", run, "contract.json") : "";
  if (!file || !existsSync(file)) return null;
  const { banked, house, trial } = JSON.parse(readFileSync(file, "utf8"));
  return { run, banked, house, trial };
}

async function inFarm(input, root, abs) {
  const rel = watchedPath(abs, root);
  if (!rel || !existsSync(abs)) return null;
  const run = closedRun(root, rel);
  if (run?.banked) return { decision: "block", reason: `design-guard, ${rel}: the choice of ${run.run} is made (${run.banked}); its pages are closed. Into the house now: farm_round_try${run.house ? ` with project ${run.house}` : " with the project's folder"}, a candidate of the real part.` };
  const text = readFileSync(abs, "utf8");
  if (run?.trial && PAGES.includes(extname(abs).toLowerCase()) && !TRIAL.test(text.slice(0, 600))) return { decision: "block", reason: `design-guard, ${rel}: a page drawn before the choice says so at its top: <!-- house: trial -->. It is for choosing a direction; nothing is built from it.` };
  const added = await slopFresh(root, rel, text, before(input, text));
  return added.length ? { decision: "block", reason: reasonOf(rel, added) } : null;
}

const hint = (text) => ({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: text } });

function once(input, what) {
  const id = String(input.session_id ?? "").replace(/[^\w-]/g, "");
  if (!id) return false;
  const file = join(process.env.DESIGN_GUARD_STATE || join(tmpdir(), "design-guard"), `${id}-${what.replace(/[^\w-]/g, "_").slice(-60)}`);
  if (existsSync(file)) return false;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, "");
  return true;
}

async function inHouse(input, root, file, abs) {
  const { placeOf, readHouse } = await from(root, ...MAKER, "config.ts");
  const placed = readHouse(file);
  const rel = relIn(placed.root, abs);
  const kind = extname(abs).toLowerCase();
  const place = placeOf(placed.house, rel);
  if (place === "free") return null;
  const text = readFileSync(abs, "utf8");
  const prior = before(input, text);
  const isIn = place === "part" || place === "inside";
  const lines = [];
  const judge = async (faultsOf) => {
    const rules = await from(root, ...MAKER, "rules.ts");
    const shown = ({ kind: one }) => ["look", "copy", "alike"].includes(one);
    const now = faultsOf(rules, text).filter(shown);
    const fresh = now.length && prior !== null ? introduced(now, faultsOf(rules, prior).filter(shown), ({ says }) => says) : now;
    lines.push(...fresh.map(({ line, says }) => `- ${rel}:${line} ${says}`));
  };
  if (SHEETS.includes(kind) && !isIn) lines.push(`- ${rel}: a look outside the house. It belongs into the sheet of a part (${placed.house.parts[0]}/<name>/<name>.css) or into the tokens.`);
  else if (PAGES.includes(kind) && !isIn && rel !== "index.html" && /<style\b|\sstyle\s*=/i.test(text) && !TRIAL.test(text.slice(0, 600))) lines.push(`- ${rel}: a drawn page with its own style. This project has a house: draw in its warehouse (farm_round_try). Directions before a choice live in the farm's remix/.`);
  else if (kind === ".css" && isIn) {
    lines.push(...slopLines(rel, await slopFresh(root, rel, text, prior)));
    if (place === "part") {
      const { partsOf } = await from(root, ...MAKER, "tree.ts");
      const parts = partsOf(placed);
      const mine = parts.find(({ files }) => files.includes(rel));
      if (mine) await judge(({ sheetFaults }, css) => sheetFaults(css, mine.worn, parts.filter((part) => part !== mine)));
    }
  } else if (CODE.includes(kind) && place === "part" && !/(?:^|\/)states\.[jt]sx$|\.(?:test|spec|stories)\.[jt]sx$/.test(rel)) {
    const { partsOf } = await from(root, ...MAKER, "tree.ts");
    const parts = partsOf(placed);
    const mine = parts.find(({ files }) => files.includes(rel));
    await judge(({ partFaults, exportsOf }, code) => [
      ...partFaults(code, mine?.sheets.map((sheet) => sheet.text).join("\n") ?? "", mine?.states?.text ?? ""),
      ...exportsOf(code).flatMap((name) => { const other = parts.find((part) => part !== mine && part.exports.includes(name)); return other ? [{ kind: "copy", line: 1, says: `a second ${name}, ${other.name} has one` }] : []; }),
    ]);
  } else if (CODE.includes(kind) && place === "page" && !/\.(?:test|spec|stories)\.[jt]sx$/.test(rel)) {
    const { partsOf } = await from(root, ...MAKER, "tree.ts");
    const names = new Set(partsOf(placed).flatMap((part) => part.exports));
    await judge(({ pageFaults }, code) => pageFaults(code, { file: rel, house: placed.house.house, names, words: false }));
  }
  if (!lines.length) return null;
  const reason = [`design-guard, ${placed.house.name}: ${lines.length} thing(s) this write brought that its house refuses.`, ...cut(lines, ""), "A look lives in the house once: change or add a part there, and let the page take it (farm_house, farm_round_try)."].join("\n");
  return placed.house.guard === "block" ? { decision: "block", reason } : hint(reason);
}

function projectAbove(file, name) {
  for (let at = dirname(file); ; at = dirname(at)) {
    if (existsSync(join(at, name))) return join(at, name);
    if (dirname(at) === at) return null;
  }
}

export async function decide(input, root = FARM) {
  if (!input || !["Write", "Edit", "MultiEdit"].includes(input.tool_name)) return null;
  const file = input.tool_input?.file_path;
  if (typeof file !== "string" || !file) return null;
  const abs = isAbsolute(file) ? file : resolve(input.cwd ?? root, file);
  if (relIn(root, abs) !== null) return inFarm(input, root, abs);
  const kind = extname(abs).toLowerCase();
  if (![...SHEETS, ...CODE, ...PAGES].includes(kind) || /[\\/](?:node_modules|dist)[\\/]/.test(abs) || !existsSync(abs)) return null;
  const house = projectAbove(abs, HOUSE);
  if (house) return inHouse(input, root, house, abs);
  const app = projectAbove(abs, "package.json");
  if (!app || !once(input, dirname(app))) return null;
  return hint(`design-guard: ${slashed(dirname(app))} has no house: its look lies wherever it is written. One place for it starts with house.json (${slashed(join(root, "docs", "house.md"))}). This is said once.`);
}

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

async function main() {
  const timer = setTimeout(() => process.exit(0), BUDGET_MS);
  try {
    const out = await decide(JSON.parse(await readStdin()), process.env.DESIGN_GUARD_ROOT ? resolve(process.env.DESIGN_GUARD_ROOT) : FARM);
    if (out) process.stdout.write(JSON.stringify(out));
  } catch (e) {
    if (process.env.DESIGN_GUARD_DEBUG) process.stderr.write(`design-guard failed open: ${e?.stack ?? e}\n`);
  } finally {
    clearTimeout(timer);
  }
}

const isMain = (() => { try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (isMain) await main().catch(() => {});
