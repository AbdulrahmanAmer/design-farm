import { createHash } from "node:crypto";
import { constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, type Stats, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { FarmError } from "../ops.ts";
import { leaves } from "./root.ts";

export const MARK = ".farm-result.json";
type Mark = { command: string; files: Record<string, string> };
export type Destination = { work: string; shown(path: string): string; publish(): void; dispose(): void };

const stat = (path: string): Stats | undefined => lstatSync(path, { throwIfNoEntry: false });
const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const choose = "Give a new or empty folder, or the folder an earlier run of this command wrote.";

function realOf(path: string): string {
  if (!stat(path)) {
    const up = dirname(path);
    return up === path ? path : join(realOf(up), basename(path));
  }
  try { return realpathSync.native(path); } catch { throw new FarmError(`${path} is a link that leads nowhere.`, choose); }
}

function markOf(dir: string, command: string): Mark | undefined {
  const file = join(dir, MARK);
  if (!stat(file)?.isFile()) return undefined;
  try {
    const mark = JSON.parse(readFileSync(file, "utf8")) as Mark;
    return mark.command === command && mark.files ? mark : undefined;
  } catch { return undefined; }
}

function claim(dir: string, command: string): Mark {
  const there = stat(dir);
  if (there && !there.isDirectory()) throw new FarmError(`${dir} is not a folder.`, choose);
  const mark = markOf(dir, command);
  if (mark) return mark;
  if (there && readdirSync(dir).length) throw new FarmError(`${dir} lies outside the farm and holds files that ${command} did not write.`, choose);
  return { command, files: {} };
}

function filesIn(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(join(dir, e.name)).map((f) => `${e.name}/${f}`) : [e.name]));
}

function mayWrite(dir: string, name: string, mark: Mark): void {
  const parts = name.split("/");
  for (let i = 1; i <= parts.length; i++) {
    const path = join(dir, ...parts.slice(0, i));
    const there = stat(path);
    if (!there) return;
    const ours = i < parts.length ? there.isDirectory() : there.isFile() && sha(path) === mark.files[name];
    if (!ours) throw new FarmError(`${path} is already there and is not what ${mark.command} wrote.`, choose);
  }
}

export function destination(root: string, out: string, command: string): Destination {
  const dir = realOf(resolve(root, out));
  const home = realOf(resolve(root));
  if (!leaves(home, dir)) {
    const work = resolve(root, out);
    return { work, shown: (path) => path, publish: () => {}, dispose: () => {} };
  }
  if (!isAbsolute(out)) throw new FarmError(`${resolve(root, out)} is outside the farm.`, "Give a folder inside the farm root, or the full path of a new or empty folder.");
  claim(dir, command);
  const work = mkdtempSync(join(tmpdir(), "farm-out-"));
  return {
    work,
    shown: (path) => join(dir, relative(work, path)),
    publish: () => {
      const mark = claim(dir, command);
      const names = filesIn(work);
      for (const name of names) mayWrite(dir, name, mark);
      try {
        for (const name of names) {
          const to = join(dir, name);
          mayWrite(dir, name, mark);
          mkdirSync(dirname(to), { recursive: true });
          if (mark.files[name]) rmSync(to, { force: true });
          copyFileSync(join(work, name), to, constants.COPYFILE_EXCL);
          mark.files[name] = sha(to);
        }
      } finally {
        rmSync(join(dir, MARK), { force: true });
        writeFileSync(join(dir, MARK), JSON.stringify(mark, null, 1), { flag: "wx" });
      }
    },
    dispose: () => rmSync(work, { recursive: true, force: true }),
  };
}
