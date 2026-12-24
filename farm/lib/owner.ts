import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { userInfo } from "node:os";
import { join } from "node:path";

export interface Said { session: string; at: string; text: string }
const TAIL = 24 * 1024 * 1024;
const COARSE = 1000;
const folder = (): string => process.env.FARM_TRANSCRIPTS || join(userInfo().homedir, ".claude", "projects");
const plain = (text: string): string => text.toLowerCase().replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

function endOf(file: string): string {
  const { size } = statSync(file);
  const length = Math.min(size, TAIL);
  const bytes = Buffer.alloc(length);
  const handle = openSync(file, "r");
  try { readSync(handle, bytes, 0, length, size - length); } finally { closeSync(handle); }
  return bytes.toString("utf8");
}

interface Line { type?: string; isSidechain?: boolean; isMeta?: boolean; entrypoint?: string; timestamp?: string; sessionId?: string; origin?: { kind?: string }; message?: { role?: string; content?: string | { type: string; text?: string }[] } }

function typedIn(file: string, after: number): Said[] {
  return endOf(file).split("\n").filter((line) => line.includes('"kind":"human"') && !line.includes('"tool_result"')).flatMap((raw): Said[] => {
    let line: Line;
    try { line = JSON.parse(raw) as Line; } catch { return []; }
    const isHis = line.type === "user" && line.origin?.kind === "human" && line.message?.role === "user" && !line.isSidechain && !line.isMeta && !/^sdk/.test(line.entrypoint ?? "");
    if (!isHis || !line.timestamp || Date.parse(line.timestamp) < after) return [];
    const { content } = line.message!;
    const text = typeof content === "string" ? content : (content ?? []).flatMap((one) => one.text ?? []).join("\n");
    return [{ session: line.sessionId ?? "", at: line.timestamp, text }];
  });
}

export function whereHeSaid(words: string, after: string, session?: string, isMeant: (text: string) => boolean = () => true): Said | null {
  const asked = plain(words);
  if (!asked) return null;
  const isShort = asked.split(" ").length < 3;
  if (isShort && !session) return null;
  const since = Date.parse(after);
  const root = folder();
  if (!existsSync(root)) return null;
  const files = readdirSync(root, { withFileTypes: true }).filter((one) => one.isDirectory()).flatMap(({ name }) => readdirSync(join(root, name)).filter((file) => file.endsWith(".jsonl") && (!session || file === `${session}.jsonl`)).map((file) => join(root, name, file)))
    .filter((file) => statSync(file).mtimeMs >= since - COARSE);
  for (const file of files) for (const said of typedIn(file, since)) {
    const text = plain(said.text);
    if (Date.parse(said.at) <= Date.now() + 6e4 && (text === asked || ` ${text} `.includes(` ${asked} `) || (!isShort && text.includes(asked))) && isMeant(said.text)) return said;
  }
  return null;
}
