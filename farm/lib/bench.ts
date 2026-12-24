import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createReadStream, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { FarmError } from "../ops.ts";
import { packageAt, tailwindOf } from "./tailwind.ts";
import { FILE, under, type Placed } from "../../houses/react-vite/house/maker/config.ts";
import { aliasesOf } from "../../houses/react-vite/house/maker/lists.ts";
import { undrawnIn, type Undrawn } from "../../houses/react-vite/house/maker/seen.ts";
import { finishedFiles, treeOf } from "../../houses/react-vite/house/maker/tree.ts";
import { HISTORY, ROUNDS } from "../../houses/react-vite/house/maker/versions.ts";

const NEVER = /(?:^|\/)(?:node_modules|dist|\.git|\.env[^/]*|android|ios|coverage)(?:\/|$)/;
export type Bytes = ReadonlyMap<string, Buffer>;

const git = (root: string, args: string[]): Buffer => execFileSync("git", ["-C", root, ...args], { timeout: 30000, maxBuffer: 1 << 28, windowsHide: true, stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
export const headOf = (root: string): string | null => { try { return git(root, ["rev-parse", "HEAD"]).toString().trim(); } catch { return null; } };
export const isInGit = (root: string, blob: string): boolean => { try { git(root, ["cat-file", "-e", blob]); return true; } catch { return false; } };
export function fromGit(root: string, blob: string): Buffer {
  try { return git(root, ["cat-file", "blob", blob]); } catch { throw new FarmError(`git does not hold the file ${blob.slice(0, 10)}.`, "That version was never committed, so only its picture is left."); }
}

function projectFiles({ root, house }: Placed): string[] {
  const own = [`${house.house}/${ROUNDS}/`, `${house.house}/${HISTORY}/`];
  let files: string[];
  try { files = git(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "."]).toString().split("\0").filter(Boolean); }
  catch { files = readdirSync(root, { recursive: true, encoding: "utf8" }).map((file) => file.replaceAll("\\", "/")).filter((file) => !NEVER.test(file)); }
  return files.filter((file) => !NEVER.test(file) && !own.some((folder) => file.startsWith(folder)) && existsSync(join(root, file)) && lstatSync(join(root, file)).isFile());
}

export function clear(dir: string): void {
  const link = join(dir, "node_modules");
  try { if (lstatSync(link).isSymbolicLink()) unlinkSync(link); } catch { rmSync(link, { force: true, recursive: false, maxRetries: 0 }); }
  if (existsSync(link)) throw new FarmError(`${link} could not be let go.`, "Remove that link by hand; its folder is somebody else's.");
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

export function copyOf(placed: Placed, dir: string, folder: string, swap: Bytes | null): void {
  if (existsSync(dir)) clear(dir);
  const isTested = (file: string) => /\.(?:test|spec)\.\w+$/.test(file);
  for (const file of projectFiles(placed)) {
    const isOld = swap !== null && (swap.has(file) || (folder !== "" && file.startsWith(`${folder}/`) && !isTested(file)));
    if (isOld) continue;
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    cpSync(join(placed.root, file), join(dir, file));
  }
  for (const file of finishedFiles(placed)) if (!existsSync(join(dir, file))) { mkdirSync(dirname(join(dir, file)), { recursive: true }); cpSync(join(placed.root, file), join(dir, file)); }
  for (const [file, bytes] of swap ?? []) { mkdirSync(dirname(join(dir, file)), { recursive: true }); writeFileSync(join(dir, file), bytes); }
  writeFileSync(join(dir, FILE), JSON.stringify(placed.house));
  for (let at = placed.root; ; at = dirname(at)) {
    if (existsSync(join(at, "node_modules"))) { symlinkSync(realpathSync(join(at, "node_modules")), join(dir, "node_modules"), "junction"); return; }
    if (dirname(at) === at) throw new FarmError(`${placed.root} has no node_modules.`, "Install the project's packages first (npm install), then call again.");
  }
}

function configsIn(dir: string): string[] {
  const file = join(dir, "tsconfig.json");
  if (!existsSync(file)) return [];
  const { config = {} } = ts.parseConfigFileTextToJson(file, readFileSync(file, "utf8")) as { config?: { files?: string[]; include?: string[]; references?: { path: string }[] } };
  const isOnlyList = config.files?.length === 0 && !config.include;
  return [...(isOnlyList ? [] : [file]), ...(config.references ?? []).map(({ path }) => join(dir, path)).map((at) => (at.endsWith(".json") ? at : join(at, "tsconfig.json")))];
}

const FAULT = /^(?:(\S.*?)\((\d+),\d+\): )?error TS\d+: (.*)$/;
function typeFaults(placed: Placed, dir: string): string[] {
  const configs = configsIn(dir);
  const home = configs.length ? packageAt(placed.root, "typescript") : null;
  if (configs.length && !home) throw new Error("the project has a tsconfig.json and no typescript package");
  return configs.flatMap((config, at) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(home!, "bin", "tsc"), "-p", config, "--noEmit", "--pretty", "false", "--incremental", "--tsBuildInfoFile", join(dir, ".farm-cache", `types-${at}.json`)], { cwd: dir, encoding: "utf8", timeout: LONGEST, maxBuffer: 1 << 26, windowsHide: true });
    const found = stdout.split(/\r?\n/).flatMap((line) => { const fault = FAULT.exec(line); return fault ? [fault] : []; });
    if (status !== 0 && !found.length) throw new Error(`tsc gave ${status}: ${(stderr || stdout).trim().slice(0, 400)}`);
    return found.flatMap(([, file = "tsconfig.json", line = "0", says]) => (file.includes("node_modules") ? [] : [`${file.replaceAll("\\", "/")}:${line} ${says}`]));
  });
}

const NAMES = "farm-states";
export interface Drawn extends Undrawn { isFresh: boolean }
const drawnIn = (out: string): string[] => under(join(out, "stage"), (file) => file.endsWith(".css")).map((file) => readFileSync(join(out, "stage", file), "utf8"));
async function build(placed: Placed, dir: string, parts: readonly string[], out: string, withApp: boolean): Promise<Drawn> {
  const { build: viteBuild } = await import("vite");
  const { default: react } = await import("@vitejs/plugin-react");
  const { house } = placed;
  if (!house.stage) throw new FarmError(`${house.name} has no stage.`, "Say in house.json where the stage is (docs/house.md): without it nothing can be shown.");
  const copy: Placed = { ...placed, root: dir };
  const tree = treeOf(copy);
  const stated = tree.parts.filter((part) => part.states && parts.includes(part.name));
  const stage = join(dir, house.stage);
  writeFileSync(join(stage, `${NAMES}.ts`), `${stated.map(({ states }, at) => `import { states as s${at} } from "${join(dir, states!.file).replaceAll("\\", "/")}";\n`).join("")}(window as unknown as { farmStates: unknown }).farmStates = { ${stated.map(({ name }, at) => `${JSON.stringify(name)}: s${at}.map(({ name }) => name)`).join(", ")} };\n`);
  writeFileSync(join(stage, `${NAMES}.html`), `<!doctype html><title>states</title><script type="module" src="./${NAMES}.ts"></script>`);
  const empty = join(dir, ".farm-no-env");
  mkdirSync(empty, { recursive: true });
  const alias = aliasesOf(copy).filter(([name, file]) => name !== "*" && !/(?:^|\/)node_modules\/|\.d\.ts$/.test(file)).map(([name, file]) => ({ find: new RegExp(`^${name.replace(/[^\w*]/g, "\\$&").replace("*", "(.*)")}$`), replacement: join(dir, file).replaceAll("\\", "/").replaceAll("$", "$$$$").replace("*", "$$1") }));
  let isFresh = false;
  const common = { configFile: false as const, logLevel: "error" as const, envDir: empty, cacheDir: join(dir, ".farm-cache"), plugins: [...tailwindOf(placed.root, dir, () => { isFresh = true; }), react()], resolve: { alias, dedupe: ["react", "react-dom"] } };
  await viteBuild({ ...common, root: stage, base: "./", build: { outDir: join(out, "stage"), emptyOutDir: true, minify: false, rollupOptions: { input: [join(stage, "index.html"), join(stage, `${NAMES}.html`)] } } });
  if (withApp) await viteBuild({ ...common, root: dir, base: "/", build: { outDir: join(out, "app"), emptyOutDir: true, minify: false } });
  return { ...undrawnIn(tree, parts.length ? parts : tree.parts.filter(({ states }) => states).map(({ name }) => name), drawnIn(out)), isFresh };
}
const some = (names: readonly string[]): string => `${names.slice(0, 6).join(", ")}${names.length > 6 ? ` and ${names.length - 6} more` : ""}`;
export const undrawnText = ({ lost }: Drawn): string => `the stage draws it without ${lost.length} of its classes (${some(lost)})`;
export function mustDraw(placed: Placed, drawn: Drawn): void {
  if (drawn.lost.length) throw new FarmError(`${placed.house.name} cannot be drawn as it looks: ${undrawnText(drawn)}, so its pictures would show another look than the app.`, "Import the project's style sheet in the stage (docs/house.md). A Tailwind 4 sheet is compiled by the farm; of any other build the stage needs the finished sheet.");
}
export function wearDrawn(placed: Placed, dir: string, out: string): void {
  const { classes } = placed.house;
  if (!classes) return;
  for (const file of finishedFiles({ ...placed, root: dir })) rmSync(join(dir, file), { force: true });
  const to = join(dir, classes.endsWith(".css") ? classes : `${classes}/stage.css`);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, drawnIn(out).join("\n"));
}
export const NAMES_PAGE = `${NAMES}.html`;

const TYPES: Readonly<Record<string, string>> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json" };
export async function serveFolder(dir: string): Promise<{ origin: string; close(): Promise<void> }> {
  const base = resolve(dir);
  const server = createServer((request, response) => {
    let file = "";
    try { file = resolve(base, `.${decodeURIComponent(new URL(request.url ?? "/", "http://x").pathname)}`); } catch { file = ""; }
    const isMine = file === base || file.startsWith(base + sep);
    const found = isMine && existsSync(file) && statSync(file).isFile() ? file : extname(file) ? null : join(base, "index.html");
    if (!found || !existsSync(found)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { "content-type": TYPES[extname(found)] ?? "application/octet-stream" });
    createReadStream(found).pipe(response);
  });
  await new Promise<void>((done, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", done); });
  const { port } = server.address() as { port: number };
  return { origin: `http://127.0.0.1:${port}`, close: () => new Promise((done) => { server.closeAllConnections(); server.close(() => done()); }) };
}

export const bytesOf = (root: string, files: readonly string[]): Map<string, Buffer> => new Map(files.map((file) => [file, readFileSync(join(root, file))]));

interface Job { placed: Placed; dir: string; parts: readonly string[]; out: string; withApp: boolean; does: "types" | "build" }
const LONGEST = 240000;
function apart<T>(job: Job): Promise<T> {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url)], { stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    let said = "";
    let cried = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), LONGEST);
    child.stdout.on("data", (text) => { said += text; });
    child.stderr.on("data", (text) => { cried += text; });
    child.on("error", fail);
    child.on("close", (code) => {
      clearTimeout(timer);
      const line = said.split("\n").find((one) => one.startsWith("{"));
      const answer = line ? JSON.parse(line) as { got: T; fault?: string } : null;
      if (code === 0 && answer && answer.fault === undefined) done(answer.got);
      else fail(new FarmError(`${job.does === "types" ? "The type check" : "The build"} did not finish: ${(answer?.fault ?? cried.trim().split("\n").slice(-6).join(" ")).slice(0, 700) || `code ${code}`}`, "Build the project itself once: the same fault shows there."));
    });
    child.stdin.end(JSON.stringify(job));
  });
}
export const typesOf = (placed: Placed, dir: string): Promise<string[]> => apart({ placed, dir, parts: [], out: "", withApp: false, does: "types" });
export const buildApart = (placed: Placed, dir: string, parts: readonly string[], out: string, withApp: boolean): Promise<Drawn> => apart({ placed, dir, parts, out, withApp, does: "build" });

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { placed, dir, parts, out, withApp, does } = JSON.parse(readFileSync(0, "utf8")) as Job;
  let answer: { got: unknown } | { fault: string };
  try { answer = { got: does === "types" ? typeFaults(placed, dir) : await build(placed, dir, parts, out, withApp) }; } catch (error) { answer = { fault: (error as Error).message }; }
  process.stdout.write(`\n${JSON.stringify(answer)}\n`);
}
