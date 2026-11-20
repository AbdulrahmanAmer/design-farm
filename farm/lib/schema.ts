/**
 * The input checker of the operation table: the few shapes the farm's inputs take, under the names zod gives
 * them, so an operation reads `z.strictObject({ id: z.string().min(1).describe("…") })`.
 * It is written here because loading zod costs about 100 ms, and the command line would pay that on every call.
 * One description of an input does three things: checks a call (safeParse), types run() (input, output), and
 * becomes the JSON Schema the help, the Studio and the MCP tool list show (toJSONSchema). The MCP face, which
 * loads zod anyway for its SDK, turns that JSON Schema back into zod (mcp.ts).
 */
type Flag = "req" | "opt" | "def";
type Json = Record<string, unknown>;
type Path = (string | number)[];
export type Issue = { path: Path; message: string };
export type Parsed<O> = { success: true; data: O } | { success: false; error: { issues: Issue[] } };

const kindOf = (v: unknown): string => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v === "number" && !Number.isFinite(v) ? String(v) : typeof v);
const wrong = (issues: Issue[], path: Path, expected: string, v: unknown) => void issues.push({ path, message: `Invalid input: expected ${expected}, received ${kindOf(v)}` });

/** One shape. O is what run() receives, I what a caller may send, F whether its key may be left out. */
export abstract class Type<O = unknown, I = O, F extends Flag = "req"> {
  declare readonly _o: O;
  declare readonly _i: I;
  declare readonly _f: F;
  text?: string;
  /** A changed copy: a shape shared by two inputs is never altered under one of them. */
  protected with(change: (copy: this) => void): this {
    const copy = Object.assign(Object.create(Object.getPrototypeOf(this)), this) as this;
    change(copy);
    return copy;
  }
  describe(text: string): this { return this.with((c) => void (c.text = text)); }
  optional(): Optional<O, I> { return new Optional<O, I>(this); }
  default(value: O): Default<O, I> { return new Default<O, I>(this, value); }
  /** The checked value; every fault is pushed to issues. */
  abstract check(v: unknown, path: Path, issues: Issue[]): unknown;
  protected abstract schema(): Json;
  json(): Json { return { ...this.schema(), ...(this.text ? { description: this.text } : {}) }; }
  safeParse(v: unknown): Parsed<O> {
    const issues: Issue[] = [];
    const data = this.check(v, [], issues) as O;
    return issues.length ? { success: false, error: { issues } } : { success: true, data };
  }
}

class Optional<O, I> extends Type<O, I, "opt"> {
  inner: Type<O, I, Flag>;
  constructor(inner: Type<O, I, Flag>) { super(); this.inner = inner; this.text = inner.text; }
  check(v: unknown, path: Path, issues: Issue[]): unknown { return v === undefined ? undefined : this.inner.check(v, path, issues); }
  protected schema(): Json { const { description: _d, ...rest } = this.inner.json(); return rest; }
}

class Default<O, I> extends Type<O, I, "def"> {
  inner: Type<O, I, Flag>;
  value: O;
  constructor(inner: Type<O, I, Flag>, value: O) { super(); this.inner = inner; this.value = value; this.text = inner.text; }
  check(v: unknown, path: Path, issues: Issue[]): unknown { return v === undefined ? structuredClone(this.value) : this.inner.check(v, path, issues); }
  protected schema(): Json { const { description: _d, ...rest } = this.inner.json(); return { ...rest, default: this.value }; }
}

class Str extends Type<string> {
  least?: number;
  most?: number;
  patterns: { re: RegExp; message?: string }[] = [];
  trimmed = false;
  min(n: number): this { return this.with((c) => void (c.least = n)); }
  max(n: number): this { return this.with((c) => void (c.most = n)); }
  regex(re: RegExp, message?: string): this { return this.with((c) => void (c.patterns = [...c.patterns, { re, message }])); }
  trim(): this { return this.with((c) => void (c.trimmed = true)); }
  check(v: unknown, path: Path, issues: Issue[]): unknown {
    if (typeof v !== "string") return wrong(issues, path, "string", v);
    const s = this.trimmed ? v.trim() : v;
    if (this.least !== undefined && s.length < this.least) issues.push({ path, message: `Too small: expected string to have >=${this.least} characters` });
    if (this.most !== undefined && s.length > this.most) issues.push({ path, message: `Too big: expected string to have <=${this.most} characters` });
    for (const p of this.patterns) if (!p.re.test(s)) issues.push({ path, message: p.message ?? `Invalid string: must match pattern ${p.re}` });
    return s;
  }
  protected schema(): Json {
    return { type: "string", ...(this.least !== undefined ? { minLength: this.least } : {}), ...(this.most !== undefined ? { maxLength: this.most } : {}), ...(this.patterns.length ? { pattern: this.patterns[0].re.source } : {}) };
  }
}

class Num extends Type<number> {
  whole = false;
  least?: number;
  most?: number;
  above?: number;
  int(): this { return this.with((c) => void (c.whole = true)); }
  min(n: number): this { return this.with((c) => void (c.least = n)); }
  max(n: number): this { return this.with((c) => void (c.most = n)); }
  positive(): this { return this.with((c) => void (c.above = 0)); }
  check(v: unknown, path: Path, issues: Issue[]): unknown {
    if (typeof v !== "number" || !Number.isFinite(v)) return wrong(issues, path, "number", v);
    if (this.whole && !Number.isSafeInteger(v)) issues.push({ path, message: "Invalid input: expected int, received number" });
    if (this.least !== undefined && v < this.least) issues.push({ path, message: `Too small: expected number to be >=${this.least}` });
    if (this.most !== undefined && v > this.most) issues.push({ path, message: `Too big: expected number to be <=${this.most}` });
    if (this.above !== undefined && v <= this.above) issues.push({ path, message: `Too small: expected number to be >${this.above}` });
    return v;
  }
  protected schema(): Json {
    return { type: this.whole ? "integer" : "number", ...(this.least !== undefined ? { minimum: this.least } : {}), ...(this.most !== undefined ? { maximum: this.most } : {}), ...(this.above !== undefined ? { exclusiveMinimum: this.above } : {}) };
  }
}

class Bool extends Type<boolean> {
  check(v: unknown, path: Path, issues: Issue[]): unknown { return typeof v === "boolean" ? v : wrong(issues, path, "boolean", v); }
  protected schema(): Json { return { type: "boolean" }; }
}

class Enum<T extends string> extends Type<T> {
  values: readonly T[];
  constructor(values: readonly T[]) { super(); this.values = values; }
  check(v: unknown, path: Path, issues: Issue[]): unknown {
    if (typeof v === "string" && (this.values as readonly string[]).includes(v)) return v;
    return void issues.push({ path, message: `Invalid option: expected one of ${this.values.map((x) => JSON.stringify(x)).join("|")}` });
  }
  protected schema(): Json { return { type: "string", enum: [...this.values] }; }
}

class Arr<O, I> extends Type<O[], I[]> {
  item: Type<O, I, Flag>;
  least?: number;
  most?: number;
  constructor(item: Type<O, I, Flag>) { super(); this.item = item; }
  min(n: number): this { return this.with((c) => void (c.least = n)); }
  max(n: number): this { return this.with((c) => void (c.most = n)); }
  check(v: unknown, path: Path, issues: Issue[]): unknown {
    if (!Array.isArray(v)) return wrong(issues, path, "array", v);
    if (this.least !== undefined && v.length < this.least) issues.push({ path, message: `Too small: expected array to have >=${this.least} items` });
    if (this.most !== undefined && v.length > this.most) issues.push({ path, message: `Too big: expected array to have <=${this.most} items` });
    return v.map((x, i) => this.item.check(x, [...path, i], issues));
  }
  protected schema(): Json {
    return { type: "array", items: this.item.json(), ...(this.least !== undefined ? { minItems: this.least } : {}), ...(this.most !== undefined ? { maxItems: this.most } : {}) };
  }
}

const plain = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

class Rec<O, I> extends Type<Record<string, O>, Record<string, I>> {
  value: Type<O, I, Flag>;
  constructor(value: Type<O, I, Flag>) { super(); this.value = value; }
  check(v: unknown, path: Path, issues: Issue[]): unknown {
    if (!plain(v)) return wrong(issues, path, "record", v);
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, this.value.check(x, [...path, k], issues)]));
  }
  protected schema(): Json { return { type: "object", additionalProperties: this.value.json() }; }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Type<any, any, Flag>;
type Shape = Record<string, Any>;
type Keys<S extends Shape, Fl extends Flag> = { [K in keyof S]: S[K]["_f"] extends Fl ? K : never }[keyof S];
type Flat<T> = { [K in keyof T]: T[K] } & {};
type OutOf<S extends Shape> = Flat<{ [K in Keys<S, "req" | "def">]: S[K]["_o"] } & { [K in Keys<S, "opt">]?: S[K]["_o"] }>;
type InOf<S extends Shape> = Flat<{ [K in Keys<S, "req">]: S[K]["_i"] } & { [K in Keys<S, "opt" | "def">]?: S[K]["_i"] }>;

/** An object that takes its own keys and no others. */
class Obj<S extends Shape> extends Type<OutOf<S>, InOf<S>> {
  shape: S;
  constructor(shape: S) { super(); this.shape = shape; }
  check(v: unknown, path: Path, issues: Issue[]): unknown {
    if (!plain(v)) return wrong(issues, path, "object", v);
    for (const key of Object.keys(v)) if (!Object.hasOwn(this.shape, key)) issues.push({ path, message: `Unrecognized key: "${key}"` });
    const out: Record<string, unknown> = {};
    for (const [key, type] of Object.entries(this.shape)) {
      const value = type.check(v[key], [...path, key], issues);
      if (value !== undefined) out[key] = value;
    }
    return out;
  }
  protected schema(): Json {
    const required = Object.entries(this.shape).filter(([, t]) => !(t instanceof Optional) && !(t instanceof Default)).map(([k]) => k);
    return { type: "object", properties: Object.fromEntries(Object.entries(this.shape).map(([k, t]) => [k, t.json()])), ...(required.length ? { required } : {}), additionalProperties: false };
  }
}

export const string = (): Str => new Str();
export const number = (): Num => new Num();
export const boolean = (): Bool => new Bool();
const oneOf = <const T extends readonly string[]>(values: T): Enum<T[number]> => new Enum(values);
export { oneOf as enum };
export const array = <E extends Any>(item: E): Arr<E["_o"], E["_i"]> => new Arr(item);
export const record = <V extends Any>(_key: Str, value: V): Rec<V["_o"], V["_i"]> => new Rec(value);
export const strictObject = <S extends Shape>(shape: S): Obj<S> => new Obj(shape);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ZodObject = Obj<any>;
export type input<T extends Any> = T["_i"];
export type output<T extends Any> = T["_o"];
/** The JSON Schema (draft 2020-12) of what a caller may send. */
export const toJSONSchema = (type: Any, _opts?: { io?: "input" }): Json => ({ $schema: "https://json-schema.org/draft/2020-12/schema", ...type.json() });
