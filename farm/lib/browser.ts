/**
 * Screenshots: ONE headless Edge or Chrome for a whole list of shots, driven over the DevTools protocol with
 * nothing installed (global WebSocket and fetch of Node 24). The method is the one of hl-design's bench.mjs,
 * written here so the farm stands alone.
 *
 * shoot() runs the list behind the `browser` lock wrapper when it is on PATH (a worker process: this file,
 * started as `node farm/lib/browser.ts <job.json>`), else in this process. Every wait is bounded and the
 * browser is closed in a `finally`, also when a shot throws.
 */
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { FarmError } from "../ops.ts";

export type Shot = {
  url: string; width: number; height: number; out: string; fullPage?: boolean; scale?: number; waitFor?: string;
  probe?: string;
  noImage?: boolean;
};
/** A finished shot: the PNG's own pixel size (width and height times the scale) and its bytes. */
/** A box that scrolls inside the page (or a frame larger inside than outside): the PNG does not show `hidden` px of its height or `across` px of its width. */
export type Clipped = { what: string; hidden: number; across: number };
export type ShotResult = { out: string; width: number; height: number; bytes: number; clipped: Clipped[]; probe?: unknown };
export type ShootOptions = { root: string; /** false runs in this process, without the lock wrapper (the worker does). */ lock?: boolean;
  browser?: string };

export function loopbackBrowser(href: string): string {
  let u: URL;
  try { u = new URL(href); } catch { throw new FarmError(`"${href}" is not a valid browser address.`, "Give the DevTools address of a running browser, for example http://127.0.0.1:9555."); }
  if (!["http:", "https:", "ws:", "wss:"].includes(u.protocol) || !["127.0.0.1", "localhost", "[::1]"].includes(u.hostname))
    throw new FarmError(`${u.host || href} is not a loopback address.`, "browser takes only the DevTools port of a browser on this machine: http://127.0.0.1:<port>, http://localhost:<port> or http://[::1]:<port>.");
  return u.origin;
}

export async function browserSocketUrl(browser: string): Promise<string> {
  const origin = loopbackBrowser(browser);
  let info: { webSocketDebuggerUrl?: string };
  try {
    const res = await fetch(`${origin}/json/version`, { signal: AbortSignal.timeout(5000) });
    info = (await res.json()) as { webSocketDebuggerUrl?: string };
  } catch (e) {
    throw new FarmError(`No browser answered at ${origin}/json/version (${(e as Error).message}).`, "Start Edge or Chrome with --remote-debugging-port=<port> and give that port.");
  }
  if (!info.webSocketDebuggerUrl) throw new FarmError(`${origin}/json/version gave no webSocketDebuggerUrl.`, "Give the DevTools port of a Chromium browser started with --remote-debugging-port.");
  const ws = new URL(info.webSocketDebuggerUrl);
  loopbackBrowser(ws.href);
  return ws.href;
}

/** Run in the page: every visible box whose content is larger than the box and scrolls, and every same-origin frame like it. */
const CLIPPED = `(() => {
  const out = [];
  const name = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.classList[0] ? "." + el.classList[0] : "");
  for (const el of document.querySelectorAll("*")) {
    if (el === document.documentElement || el === document.body || !el.clientHeight) continue;
    let hidden = 0, across = 0;
    if (el.tagName === "IFRAME") {
      try { const d = el.contentDocument.documentElement; hidden = d.scrollHeight - el.contentWindow.innerHeight; across = d.scrollWidth - el.contentWindow.innerWidth; } catch { continue; }
    } else {
      const s = getComputedStyle(el);
      if (/auto|scroll/.test(s.overflowY)) hidden = el.scrollHeight - el.clientHeight;
      if (/auto|scroll/.test(s.overflowX)) across = el.scrollWidth - el.clientWidth;
    }
    if (hidden > 1 || across > 1) out.push({ what: name(el), hidden: Math.max(0, Math.round(hidden)), across: Math.max(0, Math.round(across)) });
  }
  return out.slice(0, 20);
})()`;

const LIMITS = { launchMs: 20000, sendMs: 30000, loadMs: 45000, waitForMs: 15000, fontsMs: 8000, idleMs: 8000, workerMs: 600000, memoryMs: 150000 };
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** A page is idle when no request is on the wire and none has started or ended for this long. */
const QUIET_MS = 250;

export function findBrowser(): string | undefined {
  const candidates = [
    process.env.FARM_BROWSER,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((p) => p && existsSync(p));
}

/** A tiny DevTools client: one browser-level socket, one flat session per page. */
class Cdp {
  proc?: ChildProcess;
  ws!: WebSocket;
  attached = false;
  profile: string;
  ownsProfile: boolean;
  port = 0;
  private id = 0;
  private pending = new Map<number, { ok: (v: any) => void; err: (e: Error) => void }>();
  private listeners: ((m: { method: string; params: any; sessionId?: string }) => void)[] = [];

  constructor(proc: ChildProcess | undefined, profile: string, ownsProfile: boolean) {
    this.proc = proc;
    this.profile = profile;
    this.ownsProfile = ownsProfile;
  }

  /** Start the browser on a port of its own choosing (--remote-debugging-port=0) and connect. */
  static async launch(root: string): Promise<Cdp> {
    const bin = findBrowser();
    if (!bin) throw new FarmError("No Edge or Chrome was found.", "Install Microsoft Edge or Google Chrome, or set FARM_BROWSER to the path of msedge.exe or chrome.exe.");
    // Behind the lock wrapper the profile folder is the wrapper's (already seeded); alone it is ours, removed afterwards.
    const shared = process.env.HL_BROWSER_PROFILE;
    const profile = shared || join(root, "shots", `.profile-${process.pid}`);
    mkdirSync(profile, { recursive: true });
    if (!shared) {
      // A fresh profile makes one failed Windows logon on a machine whose account has a password; this seed (the lock wrapper's recipe) avoids it.
      const filetime = (BigInt(Date.now()) + 11644473600000n) * 1000n;
      if (!existsSync(join(profile, "Local State"))) writeFileSync(join(profile, "Local State"), JSON.stringify({ password_manager: { os_password_blank: false, os_password_last_changed: filetime.toString() } }));
    }
    rmSync(join(profile, "DevToolsActivePort"), { force: true });
    const proc = spawn(bin, [
      "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--headless=new", "--mute-audio", "--disable-gpu", "--no-first-run",
      "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
      "--hide-scrollbars", "--force-device-scale-factor=1", "--disable-lcd-text", "about:blank", // grey text edges: coloured ones measure as accents
    ], { stdio: "ignore", windowsHide: true });
    const cdp = new Cdp(proc, profile, !shared);
    try {
      let wsUrl = "";
      for (let t0 = Date.now(); Date.now() - t0 < LIMITS.launchMs && !wsUrl; await sleep(25)) {
        try {
          const [port, path] = readFileSync(join(profile, "DevToolsActivePort"), "utf8").trim().split("\n");
          if (port && path) { wsUrl = `ws://127.0.0.1:${port}${path}`; cdp.port = Number(port); }
        } catch { /* not written yet */ }
        // Not a break on proc.exitCode: Edge's first process can end at once and hand the work to another one.
      }
      if (!wsUrl) throw new FarmError("The browser did not start.", `Try again; if it repeats, close other Edge or Chrome windows. Browser: ${bin}.`);
      await cdp.connect(wsUrl);
      return cdp;
    } catch (e) {
      await cdp.close();
      throw e;
    }
  }

  static async attach(browser: string): Promise<Cdp> {
    const url = await browserSocketUrl(browser);
    const cdp = new Cdp(undefined, "", false);
    cdp.attached = true;
    try { await cdp.connect(url); } catch (e) { throw new FarmError(`Could not connect to the browser at ${url}: ${(e as Error).message}`, "Check that the browser is still running and that no other tool holds its DevTools socket."); }
    return cdp;
  }

  /** Does the browser's debugging port still answer? */
  private async alive(): Promise<boolean> {
    if (!this.port) return false;
    try { await fetch(`http://127.0.0.1:${this.port}/json/version`, { signal: AbortSignal.timeout(500) }); return true; } catch { return false; }
  }

  /** End every browser process whose command line holds this profile folder (the folder is unique to one run). */
  private killByProfile(): void {
    if (process.platform === "win32") {
      const script = `Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${this.profile.replace(/'/g, "''")}*' } | ForEach-Object { taskkill.exe /T /F /PID $_.ProcessId 2>&1 | Out-Null }`;
      spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", script], { stdio: "ignore", windowsHide: true, timeout: 30000 });
    } else {
      spawnSync("pkill", ["-9", "-f", `--user-data-dir=${this.profile}`], { stdio: "ignore", timeout: 10000 });
    }
  }

  private connect(url: string): Promise<void> {
    return new Promise((ok, err) => {
      const timer = setTimeout(() => err(new Error("the DevTools socket did not open")), LIMITS.sendMs);
      this.ws = new WebSocket(url);
      this.ws.onopen = () => { clearTimeout(timer); ok(); };
      this.ws.onerror = () => { clearTimeout(timer); err(new Error("the DevTools socket failed")); };
      // A closed socket answers nothing more: end every wait now, or its timer keeps the process alive.
      this.ws.onclose = () => { for (const waiting of [...this.pending.values()]) waiting.err(new Error("the DevTools socket closed")); this.pending.clear(); };
      this.ws.onmessage = (m) => {
        const msg = JSON.parse(String(m.data));
        const waiting = msg.id ? this.pending.get(msg.id) : undefined;
        if (waiting) {
          this.pending.delete(msg.id);
          msg.error ? waiting.err(new Error(msg.error.message)) : waiting.ok(msg.result);
        } else if (msg.method) for (const l of this.listeners) l(msg);
      };
    });
  }

  send<T = any>(method: string, params: object = {}, sessionId?: string, ms = LIMITS.sendMs): Promise<T> {
    const id = ++this.id;
    return new Promise<T>((ok, err) => {
      const timer = setTimeout(() => { this.pending.delete(id); err(new Error(`timeout in ${method}`)); }, ms);
      this.pending.set(id, { ok: (v) => { clearTimeout(timer); ok(v); }, err: (e) => { clearTimeout(timer); err(e); } });
      this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  }

  on(fn: (m: { method: string; params: any; sessionId?: string }) => void): () => void {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter((l) => l !== fn); };
  }

  /** Ask the browser to quit, then end its process tree, then remove a profile that is ours. Safe to call twice. */
  async close(): Promise<void> {
    if (this.attached) { try { this.ws?.close(); } catch { /* already closed */ } return; }
    if (this.ws?.readyState === 1) {
      // No second timer beside send's own: one left running held the worker open for 2 s after every shot.
      try { await this.send("Browser.close", {}, undefined, 2000); } catch { /* closed before it answered, or late: the kills follow */ }
    }
    try { this.ws?.close(); } catch { /* already closed */ }
    // The process we started is not always the browser that keeps running (Edge hands off), so "gone" means the
    // debugging port no longer answers; if it still does after a moment, end every browser that holds our profile.
    for (let i = 0; i < 25 && (await this.alive()); i++) await sleep(100);
    if (!this.port || (await this.alive())) this.killByProfile();
    if (this.ownsProfile) {
      for (let i = 0; i < 10; i++) {
        try { rmSync(this.profile, { recursive: true, force: true }); return; } catch { await sleep(300); }
      }
    }
  }
}

/** A file URL, or http(s) on 127.0.0.1 or localhost: the only places a shot may show. */
export function isLocal(href: string): boolean {
  try {
    const u = new URL(href);
    return u.protocol === "file:" || (["http:", "https:"].includes(u.protocol) && ["127.0.0.1", "localhost"].includes(u.hostname));
  } catch {
    return false;
  }
}

const pngSize = (png: Buffer) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) });

/** Take one shot on a fresh tab of an open browser. */
async function shootOne(cdp: Cdp, shot: Shot, attached = false): Promise<ShotResult> {
  const { targetId } = await cdp.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" });
  try {
    const { sessionId } = await cdp.send<{ sessionId: string }>("Target.attachToTarget", { targetId, flatten: true });
    const page = <T = any>(method: string, params: object = {}, ms?: number) => cdp.send<T>(method, params, sessionId, ms);
    const run = async <T>(expression: string, awaitPromise = false, ms?: number) => {
      const r = await page<{ result: { value: T }; exceptionDetails?: { text: string } }>("Runtime.evaluate", { expression, returnByValue: true, awaitPromise }, ms);
      if (r.exceptionDetails) throw new Error(`in the page: ${r.exceptionDetails.text}`);
      return r.result.value;
    };
    await page("Page.enable");
    await page("Network.enable");
    // Requests still on the wire. A stream that never ends by design (server-sent events) is not counted,
    // or a live page would never look idle.
    const inflightIds = new Set<string>();
    let lastActivity = Date.now();
    const off = cdp.on((m) => {
      if (m.sessionId !== sessionId) return;
      const p = (m.params ?? {}) as { requestId?: string; type?: string };
      if (m.method === "Network.requestWillBeSent") { if (p.type === "EventSource" || !p.requestId) return; inflightIds.add(p.requestId); }
      else if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") { if (!p.requestId || !inflightIds.delete(p.requestId)) return; }
      else return;
      lastActivity = Date.now();
    });
    try {
      const scale = shot.scale ?? 1;
      await page("Emulation.setDeviceMetricsOverride", { width: shot.width, height: shot.height, deviceScaleFactor: scale, mobile: false });
      await page("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      const nav = await page<{ errorText?: string }>("Page.navigate", { url: shot.url });
      if (nav.errorText) throw new Error(`${shot.url} did not load (${nav.errorText})`);
      for (const t0 = Date.now(); ; await sleep(50)) {
        if ((await run<string>("document.readyState")) === "complete" && (await run<string>("location.href")) !== "about:blank") break;
        if (Date.now() - t0 > LIMITS.loadMs) throw new Error(`${shot.url} did not finish loading in ${LIMITS.loadMs / 1000} s`);
      }
      if (shot.waitFor) {
        for (const t0 = Date.now(); !(await run<boolean>(`!!document.querySelector(${JSON.stringify(shot.waitFor)})`)); await sleep(100))
          if (Date.now() - t0 > LIMITS.waitForMs) throw new Error(`"${shot.waitFor}" did not appear in ${shot.url} within ${LIMITS.waitForMs / 1000} s`);
      }
      await run(`Promise.race([document.fonts ? document.fonts.ready.then(() => true) : true, new Promise((r) => setTimeout(r, ${LIMITS.fontsMs}))])`, true, LIMITS.fontsMs + 5000);
      const settle = async () => {
        for (const t0 = Date.now(); (inflightIds.size > 0 || Date.now() - lastActivity < QUIET_MS) && Date.now() - t0 < LIMITS.idleMs; ) await sleep(25);
        await sleep(50); // one more frame painted
      };
      await settle();
      const params: Record<string, unknown> = { format: "png" };
      if (shot.fullPage) {
        // Beyond the viewport, not a taller viewport: a page sized in viewport units would grow with it.
        // A background fixed to the window ends where the window ends and leaves a seam: in this picture it scrolls.
        await run(`(() => { const s = document.createElement("style"); s.textContent = "html, body { background-attachment: scroll !important; }"; document.head.append(s); })()`);
        const m = await page<{ cssContentSize: { height: number } }>("Page.getLayoutMetrics");
        const height = Math.min(16000, Math.max(shot.height, Math.ceil(m.cssContentSize.height)));
        Object.assign(params, { captureBeyondViewport: true, clip: { x: 0, y: 0, width: shot.width, height, scale: 1 } });
      }
      // The target was checked before the browser started; a page can still send the browser elsewhere (a
      // redirect, location.replace, a meta refresh). What is photographed must be local too.
      const at = await run<string>("location.href");
      if (!attached && !isLocal(at)) throw new FarmError(`${shot.url} went on to ${at}, which is not local; nothing was written.`, "farm_render photographs local work only: remove the redirect from the page, or render the page it goes to if that is local.");
      const clipped = await run<Clipped[]>(CLIPPED);
      const probe = shot.probe ? await run<unknown>(shot.probe, true, LIMITS.loadMs) : undefined;
      if (shot.noImage) return { out: "", width: shot.width, height: shot.height, bytes: 0, clipped, probe };
      const { data } = await page<{ data: string }>("Page.captureScreenshot", params);
      const png = Buffer.from(data, "base64");
      mkdirSync(dirname(resolve(shot.out)), { recursive: true });
      writeFileSync(shot.out, png);
      return { out: shot.out, ...pngSize(png), bytes: png.length, clipped, probe };
    } finally {
      off();
    }
  } finally {
    try { await cdp.send("Target.closeTarget", { targetId }, undefined, 5000); } catch { /* the browser closes next */ }
  }
}

/** The whole list in this process: one browser, shots in order, the browser closed at the end whatever happens. */
export async function shootHere(shots: Shot[], root: string, browser?: string): Promise<ShotResult[]> {
  const cdp = browser ? await Cdp.attach(browser) : await Cdp.launch(root);
  try {
    const out: ShotResult[] = [];
    for (const shot of shots) out.push(await shootOne(cdp, shot, Boolean(browser)));
    return out;
  } finally {
    await cdp.close();
  }
}

/** The `browser.mjs` of the lock wrapper when a `browser` launcher is on PATH; none when this process already runs under
 * the lock (the wrapper gives its command HL_BROWSER_PROFILE): taking it again from inside would wait for itself. */
export function findLockWrapper(env: NodeJS.ProcessEnv = process.env): string | undefined {
  if (env.HL_BROWSER_PROFILE) return undefined;
  for (const dir of (env.PATH ?? env.Path ?? "").split(delimiter).filter(Boolean)) {
    const mjs = join(dir, "browser.mjs");
    if (existsSync(mjs) && (existsSync(join(dir, "browser")) || existsSync(join(dir, "browser.cmd")))) return mjs;
  }
  return undefined;
}

/** End a process and everything it started (the wrapper does not pass a kill on to its child). */
function killTree(pid: number | undefined): void {
  if (!pid) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/T", "/F", "/PID", String(pid)], { stdio: "ignore", timeout: 10000 });
  else try { process.kill(pid, "SIGKILL"); } catch { /* gone */ }
}

const REFUSAL = "Try again when the other browser has ended or memory is free (the browser lock allows one headless browser at a time).";

/**
 * Take the shots. Behind the `browser` lock wrapper when it exists: the worker runs as
 * `browser run --name farm -- node farm/lib/browser.ts <job.json>`, and a refusal of the wrapper (memory floor,
 * a lock held too long) comes back as a FarmError that repeats the wrapper's own message.
 */
export async function shoot(shots: Shot[], { root, lock = true, browser }: ShootOptions): Promise<ShotResult[]> {
  if (!shots.length) return [];
  if (browser) { try { return await shootHere(shots, root, browser); } catch (e) { throw asFarmError(e); } }
  const wrapper = lock ? findLockWrapper() : undefined;
  if (!wrapper) {
    try { return await shootHere(shots, root); } catch (e) { throw asFarmError(e); }
  }
  const dir = join(root, "shots");
  mkdirSync(dir, { recursive: true });
  const job = join(dir, `.job-${process.pid}-${Date.now()}.json`);
  const result = job.replace(/\.json$/, ".result.json");
  writeFileSync(job, JSON.stringify({ shots, root }));
  try {
    const attempt = () => new Promise<string>((ok) => {
      const child = spawn(process.execPath, [wrapper, "run", "--name", "farm", "--", process.execPath, fileURLToPath(import.meta.url), job], { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
      let text = "";
      child.stderr.on("data", (d) => { text += d; });
      const timer = setTimeout(() => { killTree(child.pid); text += "\nthe browser worker did not finish in time and was ended"; }, LIMITS.workerMs);
      child.on("close", () => { clearTimeout(timer); ok(text); });
      child.on("error", (e) => { clearTimeout(timer); ok(String(e)); });
    });
    let stderr = await attempt();
    for (const until = Date.now() + LIMITS.memoryMs; !existsSync(result) && /refused: \d+ MB free/.test(stderr) && Date.now() < until; stderr = await attempt()) await sleep(10000);
    if (!existsSync(result)) {
      const why = stderr.trim().split("\n").filter(Boolean).slice(-2).join(" ") || "no message";
      throw new FarmError(`The browser did not run: ${why}`, REFUSAL);
    }
    const answer = JSON.parse(readFileSync(result, "utf8")) as { files?: ShotResult[]; error?: string; hint?: string };
    if (answer.error) throw new FarmError(answer.error, answer.hint ?? "Check that the page loads, then try again.");
    return answer.files ?? [];
  } finally {
    rmSync(job, { force: true });
    rmSync(result, { force: true });
  }
}

function asFarmError(e: unknown): FarmError {
  if (e instanceof FarmError) return e;
  return new FarmError(`The render failed: ${(e as Error).message}`, "Check that the page loads in a browser, then try again.");
}

/** Worker entry: node farm/lib/browser.ts <job.json> writes <job>.result.json and exits. */
async function worker(job: string): Promise<void> {
  const { shots, root } = JSON.parse(readFileSync(job, "utf8")) as { shots: Shot[]; root: string };
  const result = job.replace(/\.json$/, ".result.json");
  try {
    writeFileSync(result, JSON.stringify({ files: await shootHere(shots, root) }));
  } catch (e) {
    const err = asFarmError(e);
    writeFileSync(result, JSON.stringify({ error: err.message, hint: err.hint }));
  }
}

const isMain = (() => {
  try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
})();
if (isMain) {
  if (!process.argv[2]) { console.error("usage: node farm/lib/browser.ts <job.json>"); process.exitCode = 2; }
  else await worker(process.argv[2]);
}
