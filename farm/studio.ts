/**
 * The Studio face: Vite's dev server on 127.0.0.1 (the app in studio/, built on ui/ and tokens/) plus one plugin
 * that adds the farm's read-only window:
 *   GET  /api/studio     { look, version, root, port }
 *   GET  /api/tools      the operation table as rows (what agents see)
 *   POST /api/<op>       a READ operation's result; a write or check operation answers 403 (the hands are the MCP and the CLI)
 *   GET  /api/events     server-sent events: "change" when the holdings change under the root
 *   GET  /farm/<path>    a read-only file from refs/ kits/ remix/ tokens/ guides/ shots/ of the root
 * Every /api and /farm request must carry a Host of 127.0.0.1:<port> or localhost:<port> (DNS rebinding).
 * `root` is the farm whose holdings are served; the app itself is always this code's own folder.
 */
import { existsSync, readFileSync, realpathSync, statSync, watch, createReadStream, type FSWatcher } from "node:fs";
import { createServer as netServer } from "node:net";
import { type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import * as z from "./lib/schema.ts";
import { createServer, type Plugin } from "vite";
import { call, FarmError, type Op } from "./ops.ts";
import { findOp, ops } from "./ops/index.ts";
import { DESK, pictureAt } from "./lib/desk.ts";
import { loadRegistry } from "./lib/registry.ts";

const CODE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_PORT = 5178;
const SERVED = ["refs", "kits", "remix", "tokens", "guides", "shots"];
const WATCHED = ["refs", "kits", "remix", "tokens", "ui", "guides"];
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".md": "text/markdown; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
};

export type Studio = { url: string; port: number; close(): Promise<void> };
export type StudioOptions = { root: string; port?: number; look?: string };

/** A port nothing listens on right now. */
export function freePort(): Promise<number> {
  return new Promise((ok, err) => {
    const s = netServer();
    s.once("error", err);
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address() as { port: number };
      s.close(() => ok(port));
    });
  });
}

const apiOffered = (op: Op) => (op.faces ?? ["api"]).includes("api");

function send(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(text);
}
const refuse = (res: ServerResponse, status: number, error: string, hint: string) => send(res, status, { ok: false, error, hint });

function readBody(req: IncomingMessage, limit = 1 << 20): Promise<string> {
  return new Promise((ok, err) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > limit) { err(new Error("the body is larger than 1 MB")); req.destroy(); } else chunks.push(c);
    });
    req.on("end", () => ok(Buffer.concat(chunks).toString("utf8")));
    req.on("error", err);
  });
}

/** The recipe the chrome wears: the flag, else ledger when it exists, else the first recipe. */
function lookOf(root: string, flag?: string): string {
  if (flag) return flag;
  const recipes = Object.keys(loadRegistry(root).recipes);
  return recipes.includes("ledger") ? "ledger" : recipes[0] ?? "";
}

/** The file for /farm/<rest>, or null: only the served folders, no listing, nothing that leaves the root. */
function farmFile(root: string, rawPath: string): string | null {
  let rest: string;
  try { rest = decodeURIComponent(rawPath.slice("/farm/".length)); } catch { return null; }
  const parts = rest.split("/");
  if (rest.includes("\0") || rest.includes("\\") || parts.some((p) => p === ".." || p === "." || p === "") || !SERVED.includes(parts[0])) return null;
  try {
    const real = realpathSync(join(root, ...parts));
    const base = realpathSync(root);
    if (real !== base && !real.startsWith(base + sep)) return null;
    return statSync(real).isFile() ? real : null;
  } catch {
    return null;
  }
}

function farmPlugin(root: string, getPort: () => number, flagLook: string | undefined, close: { fns: (() => void)[] }): Plugin {
  const version = (JSON.parse(readFileSync(join(CODE, "package.json"), "utf8")) as { version: string }).version;
  return {
    name: "design-farm-api",
    configureServer(server) {
      const clients = new Set<ServerResponse>();
      const watchers = new Map<string, FSWatcher>();
      let timer: NodeJS.Timeout | undefined;
      const changed = () => {
        clearTimeout(timer);
        timer = setTimeout(() => { for (const c of clients) c.write("event: change\ndata: {}\n\n"); }, 150);
      };
      const watchDir = (name: string) => {
        const dir = join(root, name);
        if (watchers.has(name) || !existsSync(dir)) return;
        try { watchers.set(name, watch(dir, { recursive: true }, changed)); } catch { /* not watchable here */ }
      };
      // The root itself (not recursive): registry.json, and a watched folder that appears later (kits/ on the first language).
      try {
        watchers.set(".", watch(root, (_event, file) => {
          const name = String(file ?? "");
          if (name.startsWith("registry.json")) changed();
          else if (WATCHED.includes(name)) { watchDir(name); changed(); }
        }));
      } catch { /* not watchable here */ }
      WATCHED.forEach(watchDir);
      const heartbeat = setInterval(() => { for (const c of clients) c.write(": still here\n\n"); }, 25000);
      heartbeat.unref();
      close.fns.push(() => {
        clearInterval(heartbeat);
        clearTimeout(timer);
        for (const w of watchers.values()) w.close();
        watchers.clear();
        for (const c of clients) c.end();
        clients.clear();
      });

      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "/";
        const path = url.split("?")[0];
        // Every request, not only /api and /farm: Vite's own routes (/@fs/, the app's files) read the disk too, and
        // Vite 5.4.11 checks neither the Host nor the Origin (CVE-2025-24010) and lets /@fs/<any file>?import&raw??
        // past server.fs (CVE-2025-30208). So: our Host only (DNS rebinding), and no request a browser marks as
        // coming from another site (a page the owner has open elsewhere).
        const port = getPort();
        const host = String(req.headers.host ?? "").toLowerCase();
        if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`)
          return refuse(res, 403, `Host "${host}" is not allowed.`, `The Studio answers only to 127.0.0.1:${port} and localhost:${port}.`);
        const origin = req.headers.origin;
        const site = req.headers["sec-fetch-site"];
        if ((origin !== undefined && origin !== `http://127.0.0.1:${port}` && origin !== `http://localhost:${port}`) || (site !== undefined && site !== "same-origin" && site !== "none"))
          return refuse(res, 403, `A request from ${origin ?? "another site"} is not allowed.`, "The Studio answers only to its own pages and to local tools.");
        if (!["/api/", "/farm/", "/house/"].some((start) => path.startsWith(start))) return next();
        try {
          if (path.startsWith("/farm/") || path.startsWith("/house/")) {
            const isRead = req.method === "GET" || req.method === "HEAD";
            const file = !isRead ? null : path.startsWith("/house/") ? pictureAt(path) : farmFile(root, path);
            if (!file) return refuse(res, 404, "No such file.", `Only files under ${SERVED.join("/ ")}/ of the farm are served, read-only.`);
            res.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", "content-length": statSync(file).size, "cache-control": "no-store", "x-content-type-options": "nosniff" });
            return req.method === "HEAD" ? void res.end() : void createReadStream(file).pipe(res);
          }
          if (path === "/api/studio") return send(res, 200, { look: lookOf(root, flagLook), version, root, port });
          if (path === "/api/tools")
            return send(res, 200, ops.map((op) => ({
              name: op.name, title: op.title, description: op.description, kind: op.kind, jobs: op.jobs,
              faces: op.faces ?? ["cli", "mcp", "api"], example: op.example, input: z.toJSONSchema(op.input, { io: "input" }),
            })));
          if (path === "/api/events") {
            res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
            res.write("retry: 1000\n: connected\n\n");
            clients.add(res);
            req.on("close", () => clients.delete(res));
            return;
          }
          const desk = DESK[path.slice("/api/".length)];
          if (desk) {
            if (req.method !== "POST" || !String(req.headers["content-type"] ?? "").toLowerCase().startsWith("application/json")) return refuse(res, 405, "A decision is a POST with a JSON body.", "The Studio's own page sends it.");
            try { return send(res, 200, { ok: true, data: desk(JSON.parse((await readBody(req)) || "{}") as Record<string, unknown>, root) }); } catch (e) {
              if (!(e instanceof FarmError)) throw e;
              return send(res, 200, { ok: false, error: e.message, hint: e.hint });
            }
          }
          const op = findOp(path.slice("/api/".length));
          if (!op || !apiOffered(op)) return refuse(res, 404, `No operation "${path.slice(5)}".`, "GET /api/tools lists the operations.");
          if (op.kind !== "read")
            return refuse(res, 403, `${op.name} is a ${op.kind} operation; the Studio is read-only.`, `Use the MCP tool farm_${op.name} or the command: farm ${op.name} --help.`);
          if (req.method !== "POST") return refuse(res, 405, "Operations are called with POST.", "POST a JSON body to /api/<operation>.");
          if (!String(req.headers["content-type"] ?? "").toLowerCase().startsWith("application/json"))
            return refuse(res, 415, "The body must be JSON.", "Send the header content-type: application/json.");
          let input: unknown;
          try { const text = await readBody(req); input = text ? JSON.parse(text) : {}; } catch (e) { return refuse(res, 400, `The body is not valid JSON: ${(e as Error).message}`, "Send one JSON object."); }
          return send(res, 200, await call(op, input, { root }));
        } catch (e) {
          return refuse(res, 500, `The Studio failed: ${(e as Error).message}`, "This is a fault in the farm; see the terminal that runs farm serve.");
        }
      });
    },
  };
}

/** Start the Studio for the farm at `root`. Resolves when it listens; close() ends the server and every watcher. */
export async function startStudio({ root, port = DEFAULT_PORT, look }: StudioOptions): Promise<Studio> {
  const actual = port === 0 ? await freePort() : port;
  const close = { fns: [] as (() => void)[] };
  const server = await createServer({
    configFile: join(CODE, "studio", "vite.config.ts"),
    clearScreen: false,
    logLevel: "error",
    plugins: [farmPlugin(resolve(root), () => actual, look, close)],
    server: { host: "127.0.0.1", port: actual, strictPort: true, cors: false }, // no Access-Control-Allow-Origin: * on anything
  });
  try {
    await server.listen();
  } catch (e) {
    await server.close();
    throw new Error(`The Studio could not listen on 127.0.0.1:${actual}: ${(e as Error).message}`);
  }
  let closed = false;
  return {
    url: `http://127.0.0.1:${actual}`,
    port: actual,
    async close() {
      if (closed) return;
      closed = true;
      for (const fn of close.fns) fn();
      await server.close();
    },
  };
}

/** `farm serve [--port 5178] [--look <recipe>]`: print the URL, run until SIGINT. */
export async function serve(argv: string[]): Promise<void> {
  const flag = (name: string) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
  const port = flag("port") === undefined ? DEFAULT_PORT : Number(flag("port"));
  if (!Number.isInteger(port) || port < 0 || port > 65535) return void (console.error(`farm serve: "${flag("port")}" is not a port.`), (process.exitCode = 1));
  const { farmRoot } = await import("./lib/root.ts");
  try {
    const studio = await startStudio({ root: farmRoot(), port, look: flag("look") });
    console.log(`Studio on ${studio.url}  (Ctrl+C to stop)`);
    // The languages' files are build output: a fresh copy has none. Built after the Studio answers, not before.
    void import("./ops/language.ts").then((m) => m.buildLanguages(farmRoot())).then(
      (built) => built.length && console.log(`Built ${built.map((b) => b.id).join(", ")} (kits/<id>/: build output, not committed)`),
      (e) => console.error(`farm serve: the languages were not built: ${(e as Error).message}`),
    );
    process.once("SIGINT", () => void studio.close().then(() => process.exit(0)));
  } catch (e) {
    console.error(`farm serve: ${(e as Error).message}`);
    process.exitCode = 1;
  }
}
