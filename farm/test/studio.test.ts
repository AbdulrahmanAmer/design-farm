/**
 * The Studio server over real HTTP, against a throwaway copy of the farm: the read-only API, the Host and
 * content-type guards, the /farm file rules (allow-list, no traversal, no junction out), the change event,
 * and that the server is gone after close().
 */
import { strict as assert } from "node:assert";
import { mkdirSync, readFileSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request, type IncomingHttpHeaders } from "node:http";
import { connect } from "node:net";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { ops } from "../ops/index.ts";
import { freePort, startStudio, type Studio } from "../studio.ts";
import { makeSandbox, repo } from "./sandbox.ts";

const sandbox = makeSandbox("studio");
let studio: Studio;
let closed = false;

type Reply = { status: number; headers: IncomingHttpHeaders; text: string; json(): any };
/** One raw request: the path is sent exactly as given (fetch would fold ".." away). */
function http(method: string, path: string, opts: { host?: string; headers?: Record<string, string>; body?: string } = {}): Promise<Reply> {
  return new Promise((ok, err) => {
    const req = request({ host: "127.0.0.1", port: studio.port, method, path, headers: { host: opts.host ?? `127.0.0.1:${studio.port}`, ...opts.headers }, timeout: 20000 }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => { const text = Buffer.concat(chunks).toString("utf8"); ok({ status: res.statusCode ?? 0, headers: res.headers, text, json: () => JSON.parse(text) }); });
    });
    req.on("error", err);
    req.on("timeout", () => req.destroy(new Error("request timed out")));
    req.end(opts.body);
  });
}
const post = (op: string, body: unknown, headers: Record<string, string> = { "content-type": "application/json" }) => http("POST", `/api/${op}`, { headers, body: JSON.stringify(body) });

// A junction inside an allowed folder that points out of the farm, and a file beyond it.
const outside = join(sandbox.root, "..", `${sandbox.root.split(/[\\/]/).pop()}-outside`);

before(async () => {
  mkdirSync(outside, { recursive: true });
  writeFileSync(join(outside, "secret.txt"), "not for the Studio");
  mkdirSync(join(sandbox.root, "kits"), { recursive: true });
  symlinkSync(outside, join(sandbox.root, "kits", "escape"), "junction");
  studio = await startStudio({ root: sandbox.root, port: await freePort() });
});
after(async () => {
  if (!closed) await studio?.close();
  rmdirSync(join(sandbox.root, "kits", "escape")); // the junction itself, never what it points at
  sandbox.dispose();
  rmSync(outside, { recursive: true, force: true });
});

test("/api/studio names the root, the port and a look", async () => {
  const res = await http("GET", "/api/studio");
  assert.equal(res.status, 200);
  const info = res.json();
  assert.equal(info.root, sandbox.root);
  assert.equal(info.port, studio.port);
  assert.match(info.version, /^\d+\.\d+\.\d+/);
  const recipes = (await post("list", { kind: "recipe" })).json().data.items.map((r: { id: string }) => r.id) as string[];
  assert.ok(recipes.includes(info.look), `the look "${info.look}" is a recipe of the farm`);
});

test("/api/tools lists every operation of the table, with its input schema", async () => {
  const rows = (await http("GET", "/api/tools")).json() as { name: string; kind: string; example: unknown; input: { type: string }; description: string }[];
  assert.deepEqual(rows.map((r) => r.name).sort(), ops.map((o) => o.name).sort());
  for (const r of rows) {
    assert.equal(r.input.type, "object", `${r.name}: input schema`);
    assert.ok(["read", "check", "write"].includes(r.kind));
  }
});

test("a read operation answers by POST in the one result shape", async () => {
  const res = await post("status", {});
  assert.equal(res.status, 200);
  const out = res.json();
  assert.equal(out.ok, true);
  assert.deepEqual(out.changed, []);
  const refusal = await post("get", { kind: "recipe", id: "no-such-recipe" });
  assert.equal(refusal.status, 200, "a refusal is HTTP 200 with ok false");
  assert.equal(refusal.json().ok, false);
  assert.ok(refusal.json().hint.length > 0);
  // Input that breaks the schema is refused by the table's own check, which names the field and the way to the inputs
  // (the MCP SDK checks its face itself; the Studio and the CLI have only this one).
  const bad = (await post("get", { kind: "planet", id: 7 })).json();
  assert.equal(bad.ok, false);
  assert.match(bad.error, /^get: kind: .*; id: /);
  assert.match(bad.hint, /farm get --help/);
});

test("a write operation over HTTP is refused with the way to run it", async () => {
  const write = ops.find((o) => o.kind === "write")!;
  const res = await post(write.name, write.example);
  assert.equal(res.status, 403);
  assert.match(res.json().hint, new RegExp(`farm_${write.name}`));
  const check = ops.find((o) => o.kind === "check")!;
  assert.equal((await post(check.name, check.example)).status, 403, "a check operation is not a read either");
});

test("an unknown operation is 404, a wrong body type is 415, a GET to an operation is 405", async () => {
  assert.equal((await post("no_such_operation", {})).status, 404);
  assert.equal((await post("status", {}, { "content-type": "text/plain" })).status, 415);
  assert.equal((await http("GET", "/api/status")).status, 405);
});

test("a foreign Host is refused on /api and /farm (DNS rebinding)", async () => {
  for (const path of ["/api/studio", "/api/tools", "/farm/refs/"]) {
    const res = await http("GET", path, { host: "evil.example" });
    assert.equal(res.status, 403, path);
  }
  const res = await http("GET", "/api/studio", { host: `evil.example:${studio.port}` });
  assert.equal(res.status, 403);
  assert.equal((await http("GET", "/api/studio", { host: `localhost:${studio.port}` })).status, 200, "localhost is allowed");
});

test("Vite's own routes are guarded too: a foreign Host or another site's page reads nothing, and no CORS header is given", async () => {
  const pkg = `/@fs/${repo.replace(/\\/g, "/")}/package.json`; // the app's folder: server.fs.allow
  const winIni = "/@fs/C:/Windows/win.ini?import&raw??"; // CVE-2025-30208 in Vite 5.4.11: past server.fs.allow
  assert.equal((await http("GET", pkg)).status, 200, "the control: the Studio's own origin still reads its files");
  for (const path of [pkg, winIni, "/"]) {
    assert.equal((await http("GET", path, { host: `evil.example:${studio.port}` })).status, 403, `foreign Host on ${path}`);
    const cross = await http("GET", path, { headers: { origin: "http://evil.example", "sec-fetch-site": "cross-site" } });
    assert.equal(cross.status, 403, `another site's page on ${path}`);
    assert.equal(cross.headers["access-control-allow-origin"], undefined, path);
  }
  assert.equal((await http("GET", pkg, { headers: { origin: `http://127.0.0.1:${studio.port}`, "sec-fetch-site": "same-origin" } })).status, 200, "the Studio's own pages are allowed");
});

test("/farm serves files of the allowed folders, read-only, with a content type", async () => {
  const ref = (await post("list", { kind: "reference" })).json().data.items[0].id as string;
  const notes = await http("GET", `/farm/refs/${ref}/notes.md`);
  assert.equal(notes.status, 200);
  assert.match(String(notes.headers["content-type"]), /markdown/);
  const css = await http("GET", "/farm/tokens/base.css");
  assert.match(String(css.headers["content-type"]), /text\/css/);
  assert.equal((await http("POST", "/farm/tokens/base.css", { body: "x" })).status, 404, "no writing");
});

test("/farm refuses traversal, other folders, listings and a junction that leaves the root", async () => {
  const refused = [
    "/farm/../package.json", "/farm/%2e%2e/package.json", "/farm/refs/../../package.json", "/farm/refs/%2e%2e/registry.json",
    "/farm/registry.json", "/farm/farm/ops.ts", "/farm/ui/components/primitives/Badge.tsx", "/farm/tokens/", "/farm/refs", "/farm/refs/", "/farm/",
    "/farm/kits/escape/secret.txt", "/farm/tokens/%5c..%5cpackage.json", "/farm/tokens/base.css%00.png",
  ];
  for (const path of refused) assert.equal((await http("GET", path)).status, 404, path);
});

test("a change event follows a touch of registry.json", async () => {
  // Events left over from copying the sandbox are let to settle first; only an event AFTER the touch counts.
  const seen = await new Promise<string>((ok, err) => {
    const timer = setTimeout(() => { req.destroy(); err(new Error("no change event within 6 s of the touch")); }, 8000);
    let armed = false;
    const req = request({ host: "127.0.0.1", port: studio.port, path: "/api/events", headers: { host: `127.0.0.1:${studio.port}` } }, (res) => {
      assert.match(String(res.headers["content-type"]), /text\/event-stream/);
      setTimeout(() => {
        armed = true;
        const file = join(sandbox.root, "registry.json");
        writeFileSync(file, readFileSync(file, "utf8")); // same content, new write: a touch
      }, 1200);
      res.on("data", (c: Buffer) => {
        if (armed && String(c).includes("event: change")) { clearTimeout(timer); req.destroy(); ok(String(c)); }
      });
    });
    req.on("error", () => { /* destroyed on purpose */ });
    req.end();
  });
  assert.match(seen, /event: change/);
});

test("the server is gone after close()", async () => {
  const { port } = studio;
  await studio.close();
  closed = true;
  const code = await new Promise<string>((ok) => {
    const s = connect({ host: "127.0.0.1", port });
    s.once("connect", () => { s.destroy(); ok("connected"); });
    s.once("error", (e: NodeJS.ErrnoException) => ok(e.code ?? "error"));
  });
  assert.equal(code, "ECONNREFUSED");
});
