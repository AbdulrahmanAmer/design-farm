/**
 * The Python that reads pixels (measure/*.py, Pillow). One place starts it, with a time limit.
 * FARM_PYTHON names the interpreter; the default is `python`.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { FarmError } from "../ops.ts";

export type PyRun = { code: number; stdout: string; stderr: string };

export function py(root: string, script: "palette.py" | "remix.py" | "zoom.py", args: string[], timeoutMs = 120000): PyRun {
  const r = spawnSync(process.env.FARM_PYTHON || "python", ["-I", "-X", "utf8", join(root, "measure", script), ...args], {
    cwd: root, encoding: "utf8", timeout: timeoutMs, maxBuffer: 64 << 20, windowsHide: true,
  });
  if (r.error) {
    const missing = (r.error as NodeJS.ErrnoException).code === "ENOENT";
    throw new FarmError(
      missing ? "Python was not found." : `measure/${script} did not finish: ${r.error.message}`,
      missing ? "Install Python 3 and Pillow (pip install -r requirements.txt), or set FARM_PYTHON to the interpreter." : "Try a smaller image or a narrower crop.",
    );
  }
  if (/No module named 'PIL'/.test(r.stderr)) throw new FarmError("Pillow is not installed.", "Run: pip install -r requirements.txt");
  return { code: r.status ?? -1, stdout: r.stdout, stderr: r.stderr };
}

/** Run a command that prints JSON on stdout. Exit codes 0 and 1 both carry a result (1 = a check failed). */
export function pyJson<T>(root: string, script: "palette.py" | "remix.py" | "zoom.py", args: string[], timeoutMs?: number): { code: number; value: T } {
  const r = py(root, script, args, timeoutMs);
  try {
    return { code: r.code, value: JSON.parse(r.stdout) as T };
  } catch {
    throw new FarmError(`measure/${script} ${args[0] ?? ""} failed: ${(r.stderr || r.stdout).trim().split("\n").at(-1)}`, "Check that the paths exist and are images or CSS files the tool can read.");
  }
}
