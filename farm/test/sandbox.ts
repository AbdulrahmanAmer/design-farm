/**
 * A throwaway copy of the farm for tests: every tracked file except vendor/, on the same drive as the repo.
 * Write operations are tested against the copy, never against the farm itself.
 */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function makeSandbox(name: string): { root: string; dispose(): void } {
  const base = process.env.FARM_TEST_TMP ?? join(repo, "..", ".farm-test");
  const root = join(base, `${name}-${process.pid}-${Date.now()}`);
  mkdirSync(root, { recursive: true });
  const files = execFileSync("git", ["-C", repo, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", timeout: 30000, maxBuffer: 64 << 20 })
    .split("\0").filter((f) => f && !f.startsWith("vendor/") && !f.startsWith("farm/test/"));
  for (const f of files) {
    try { cpSync(join(repo, f), join(root, f), { recursive: false }); } catch { /* deleted but not yet staged */ }
  }
  return { root, dispose: () => rmSync(root, { recursive: true, force: true }) };
}
