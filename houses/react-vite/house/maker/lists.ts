import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { slashed, type Placed } from "./config.ts";

export interface Token { name: string; key: string }
export interface Pick { id: string; name: string; rest: number; options: { label: string; bits: Bit[] }[] }
export type Bit = { token: Token } | { pick: Pick } | { merged: Bit[] } | { when: [string, readonly string[]][]; bits: Bit[] };
export interface Unread { file: string; line: number; says: string; start?: string }
export interface Wearer { part: string; file: string; line: number; of: string; tags: ReadonlySet<string>; isAddition: boolean; bits: Bit[]; names: ReadonlySet<string>; unread: Unread[]; isHanded: boolean; families: ReadonlySet<string> }

interface Opened { file: string; source: ts.SourceFile; imports: Map<string, { from: string; name: string }> }
interface Found { node: ts.Node; opened: Opened }
type Way = { one: Found } | { name: string; rest: number; options: { label: string; found: Found }[] } | { handed: true } | { says: string };
interface Gather { unread: Unread[]; isHanded: boolean; families: Set<string> }

const MERGES = new Set(["cn", "twMerge"]);
const JOINS = new Set(["clsx", "cx", "classNames", "classnames", "twJoin"]);
const DEEP = 24;
const HANDED = /^(?:class|\w*className)$/i;
const ENDS = ["", ".tsx", ".ts", ".jsx", ".js", ".mts", ".mjs", "/index.tsx", "/index.ts", "/index.jsx", "/index.js"];
const MADE_OF: Readonly<Record<string, string>> = { Button: "button", Toggle: "button", Tab: "button", Trigger: "button", Close: "button", Input: "input", Textarea: "textarea", TextArea: "textarea", Title: "h2" };
const isClassed = (name: string): boolean => name === "class" || name === "className";

function bare(node: ts.Node): ts.Node {
  let at = node;
  while (ts.isParenthesizedExpression(at) || ts.isAsExpression(at) || ts.isSatisfiesExpression(at) || ts.isNonNullExpression(at) || ts.isTypeAssertionExpression(at)) at = at.expression;
  return ts.isCallExpression(at) && at.expression.getText() === "Object.freeze" && at.arguments.length === 1 ? bare(at.arguments[0]) : at;
}
const isFunction = (node: ts.Node): node is ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration => ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isFunctionDeclaration(node);
const nameIn = (name: ts.PropertyName): string | null => (ts.isIdentifier(name) || ts.isStringLiteralLike(name) || ts.isNumericLiteral(name) ? name.text : null);
const lastName = (node: ts.Expression): string => (ts.isPropertyAccessExpression(node) ? node.name.text : ts.isIdentifier(node) ? node.text : "");
const short = (node: ts.Node): string => { const text = node.getText().replace(/\s+/g, " "); return text.length > 48 ? `${text.slice(0, 47)}…` : text; };
const isNothing = (node: ts.Node): boolean => ts.isNumericLiteral(node) || [ts.SyntaxKind.NullKeyword, ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword].includes(node.kind) || (ts.isIdentifier(node) && node.text === "undefined");
const isPick = (way: Way): way is Extract<Way, { options: unknown }> => "options" in way;

function returnsOf(node: ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration): ts.Expression[] {
  if (!node.body) return [];
  if (!ts.isBlock(node.body)) return [node.body];
  const out: ts.Expression[] = [];
  const look = (one: ts.Node) => { if (ts.isReturnStatement(one)) { if (one.expression) out.push(one.expression); } else if (!isFunction(one)) ts.forEachChild(one, look); };
  ts.forEachChild(node.body, look);
  return out;
}

export function aliasesOf(placed: Placed): [string, string][] {
  const found = Object.entries(placed.house.take);
  for (const file of ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"]) {
    const at = path.join(placed.root, file);
    if (!fs.existsSync(at)) continue;
    const { config } = ts.parseConfigFileTextToJson(file, fs.readFileSync(at, "utf8")) as { config?: { compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> } } };
    const { baseUrl = ".", paths = {} } = config?.compilerOptions ?? {};
    for (const [name, ways] of Object.entries(paths)) for (const way of ways) found.push([name, path.posix.join(slashed(baseUrl), way)]);
  }
  return found;
}

export interface Reader { wearersIn(part: string, file: string): Wearer[]; idle(): Unread[] }

export function readerOf(placed: Placed, partNames: ReadonlySet<string>): Reader {
  const files = new Map<string, Opened | null>();
  const aliases = aliasesOf(placed);
  const definitions = new Map<string, Unread>();
  const worn = new Set<string>();

  const lineOf = ({ source }: Opened, node: ts.Node): number => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  const keyOf = ({ opened, node }: Found): string => `${opened.file}:${node.getStart(opened.source)}`;
  const isCva = (node: ts.Node): boolean => ts.isCallExpression(node) && lastName(node.expression) === "cva";

  function open(file: string): Opened | null {
    const known = files.get(file);
    if (known !== undefined) return known;
    const at = path.join(placed.root, file);
    if (!fs.existsSync(at) || !fs.statSync(at).isFile()) { files.set(file, null); return null; }
    const text = fs.readFileSync(at, "utf8").replaceAll("\r\n", "\n");
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const imports = new Map<string, { from: string; name: string }>();
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const from = statement.moduleSpecifier.text;
      const { name, namedBindings } = statement.importClause ?? {};
      if (name) imports.set(name.text, { from, name: "default" });
      if (namedBindings && ts.isNamespaceImport(namedBindings)) imports.set(namedBindings.name.text, { from, name: "*" });
      else if (namedBindings && ts.isNamedImports(namedBindings)) for (const one of namedBindings.elements) imports.set(one.name.text, { from, name: (one.propertyName ?? one.name).text });
    }
    const opened = { file, source, imports };
    files.set(file, opened);
    return opened;
  }

  function moduleAt(from: string, by: string): Opened | null {
    const ways = from.startsWith(".") ? [path.posix.join(path.posix.dirname(by), from)] : aliases.flatMap(([name, way]) => {
      if (!name.includes("*")) return from === name ? [way] : [];
      const [head, tail] = name.split("*");
      return from.startsWith(head) && from.endsWith(tail) ? [way.replace("*", () => from.slice(head.length, from.length - tail.length))] : [];
    });
    for (const way of ways) for (const one of [way, way.replace(/\.[mc]?jsx?$/, "")]) for (const end of ENDS) if (/\.[mc]?[jt]sx?$/.test(one + end)) {
      const opened = open(path.posix.normalize(one + end));
      if (opened) return opened;
    }
    return null;
  }

  function given(opened: Opened, name: string, depth = 0): Found | null {
    if (depth > DEEP) return null;
    for (const statement of opened.source.statements) {
      if (ts.isVariableStatement(statement)) for (const one of statement.declarationList.declarations) if (ts.isIdentifier(one.name) && one.name.text === name && one.initializer) return { node: one.initializer, opened };
      if (ts.isFunctionDeclaration(statement) && (statement.name?.text === name || (name === "default" && statement.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.DefaultKeyword)))) return { node: statement, opened };
      if (ts.isExportAssignment(statement) && name === "default") return ts.isIdentifier(statement.expression) ? given(opened, statement.expression.text, depth + 1) : { node: statement.expression, opened };
      if (!ts.isExportDeclaration(statement)) continue;
      const to = statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier) ? moduleAt(statement.moduleSpecifier.text, opened.file) : opened;
      if (!to) continue;
      if (!statement.exportClause) { const found = given(to, name, depth + 1); if (found) return found; } else if (ts.isNamedExports(statement.exportClause)) {
        const one = statement.exportClause.elements.find((element) => element.name.text === name);
        const inner = one && (one.propertyName ?? one.name).text;
        if (inner && (to !== opened || inner !== name)) return given(to, inner, depth + 1);
      }
    }
    const taken = opened.imports.get(name);
    const from = taken && moduleAt(taken.from, opened.file);
    return from ? given(from, taken.name, depth + 1) : null;
  }

  type Meaning = { value: Found } | { given: ts.BindingElement | ts.ParameterDeclaration } | { import: { from: string; name: string } } | null;
  function meaning(name: string, from: ts.Node, opened: Opened): Meaning {
    for (let at: ts.Node | undefined = from; at; at = at.parent) {
      if (isFunction(at)) for (const parameter of at.parameters) {
        if (ts.isIdentifier(parameter.name) && parameter.name.text === name) return { given: parameter };
        if (ts.isObjectBindingPattern(parameter.name)) { const one = parameter.name.elements.find((element) => ts.isIdentifier(element.name) && element.name.text === name); if (one) return { given: one }; }
      }
      if (!ts.isBlock(at) && !ts.isSourceFile(at)) continue;
      for (const statement of at.statements) {
        if (ts.isFunctionDeclaration(statement) && statement.name?.text === name) return { value: { node: statement, opened } };
        if (!ts.isVariableStatement(statement)) continue;
        for (const one of statement.declarationList.declarations) {
          if (ts.isIdentifier(one.name) && one.name.text === name) return one.initializer && statement.declarationList.flags & ts.NodeFlags.Const ? { value: { node: one.initializer, opened } } : null;
          if (ts.isObjectBindingPattern(one.name)) { const element = one.name.elements.find((part) => ts.isIdentifier(part.name) && part.name.text === name); if (element) return { given: element }; }
        }
      }
    }
    const taken = opened.imports.get(name);
    return taken ? { import: taken } : null;
  }

  const literal = (node: ts.Node | undefined): string | null => { const one = node && bare(node); return !one ? null : ts.isStringLiteralLike(one) || ts.isNumericLiteral(one) ? one.text : one.kind === ts.SyntaxKind.TrueKeyword ? "true" : one.kind === ts.SyntaxKind.FalseKeyword ? "false" : null; };
  function restOf(node: ts.Node, opened: Opened): string | null {
    const one = bare(node);
    if (ts.isIdentifier(one)) { const what = meaning(one.text, one, opened); return what && "given" in what ? literal(what.given.initializer) : null; }
    if (ts.isBinaryExpression(one) && /^(?:\|\||\?\?)$/.test(one.operatorToken.getText())) return literal(one.right);
    return ts.isConditionalExpression(one) ? literal(one.whenFalse) : null;
  }

  function properties(object: ts.ObjectLiteralExpression, opened: Opened, depth: number): Map<string, Found> {
    const out = new Map<string, Found>();
    for (const one of object.properties) {
      if (ts.isSpreadAssignment(one)) { const way = find({ node: one.expression, opened }, depth + 1); if ("one" in way && ts.isObjectLiteralExpression(way.one.node)) for (const [name, found] of properties(way.one.node, way.one.opened, depth + 1)) out.set(name, found); }
      else if (ts.isPropertyAssignment(one)) { const name = nameIn(one.name); if (name !== null) out.set(name, { node: one.initializer, opened }); }
      else if (ts.isShorthandPropertyAssignment(one)) out.set(one.name.text, { node: one.name, opened });
    }
    return out;
  }

  function within(way: Way, key: string | null, by: Found, depth: number): Way {
    if (isPick(way)) {
      const options = way.options.flatMap(({ label, found }) => { const got = within({ one: found }, key, by, depth); return "one" in got ? [{ label, found: got.one }] : []; });
      return options.length ? { ...way, rest: Math.min(way.rest, options.length - 1), options } : { says: `${short(by.node)} leads nowhere` };
    }
    if (!("one" in way)) return way;
    const { node, opened } = way.one;
    const holder = bare(node);
    const all = ts.isObjectLiteralExpression(holder) ? properties(holder, opened, depth) : ts.isArrayLiteralExpression(holder) ? new Map(holder.elements.map((one, at): [string, Found] => [String(at), { node: one, opened }])) : null;
    if (!all?.size) return { says: `${short(by.node)} is worked out at run time` };
    if (key !== null) { const got = all.get(key); return got ? find(got, depth + 1) : { says: `${short(by.node)} leads nowhere` }; }
    const asked = ts.isElementAccessExpression(by.node) ? by.node.argumentExpression : by.node;
    const rest = restOf(asked, by.opened);
    return { name: short(asked), rest: Math.max(0, [...all.keys()].indexOf(rest ?? "")), options: [...all].map(([label, found]) => ({ label, found })) };
  }

  function find({ node: given0, opened }: Found, depth = 0): Way {
    const node = bare(given0);
    if (depth > DEEP) return { says: `${short(node)} goes round in a circle` };
    if (ts.isIdentifier(node)) {
      const what = meaning(node.text, node.parent, opened);
      if (what && "value" in what) return find(what.value, depth + 1);
      if (what && "given" in what) return HANDED.test(ts.isBindingElement(what.given) && what.given.propertyName ? what.given.propertyName.getText() : node.text) ? { handed: true } : { says: `${node.text} is given at run time` };
      if (!what) return { says: `${node.text} is set at run time` };
      const from = moduleAt(what.import.from, opened.file);
      if (from && what.import.name === "*") return { one: { node: from.source, opened: from } };
      const got = from && given(from, what.import.name);
      return got ? find(got, depth + 1) : { says: `${node.text} comes from ${what.import.from}, ${/\.(?:css|scss|less)$/.test(what.import.from) ? "whose names a build makes up" : "which was not found in the project"}` };
    }
    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const key = ts.isPropertyAccessExpression(node) ? node.name.text : literal(node.argumentExpression);
      const holder = find({ node: node.expression, opened }, depth + 1);
      if (key !== null && HANDED.test(key) && "says" in holder) return { handed: true };
      if ("one" in holder && ts.isSourceFile(holder.one.node)) { const got = key === null ? null : given(holder.one.opened, key); return got ? find(got, depth + 1) : { says: `${short(node)} leads nowhere` }; }
      return within(holder, key, { node, opened }, depth);
    }
    return { one: { node, opened } };
  }

  const wordsAt = (text: string, { node, opened }: Found, offset: number): Bit[] => [...text.matchAll(/\S+/g)].map(([name], at) => ({ token: { name, key: `${opened.file}:${node.getStart(opened.source)}:${offset}:${at}` } }));
  const unread = (into: Gather, { node, opened }: Found, says: string, start?: string): Bit[] => { into.unread.push({ file: opened.file, line: lineOf(opened, node), says, ...(start ? { start } : {}) }); return []; };

  function textsOf(found: Found, depth: number): { name: string; rest: number; texts: { label: string; text: string }[] } | null {
    const node = bare(found.node);
    const own = literal(node);
    if (own !== null) return { name: "", rest: 0, texts: [{ label: "", text: own }] };
    if (ts.isConditionalExpression(node)) {
      const [yes, no] = [node.whenTrue, node.whenFalse].map((one) => textsOf({ node: one, opened: found.opened }, depth + 1));
      return yes?.texts.length === 1 && no?.texts.length === 1 ? { name: "", rest: 1, texts: [{ label: short(node.condition), text: yes.texts[0].text }, { label: "", text: no.texts[0].text }] } : null;
    }
    if (depth > DEEP) return null;
    const way = find(found, depth + 1);
    if ("one" in way) return bare(way.one.node) === node ? null : textsOf(way.one, depth + 1);
    if (!isPick(way)) return null;
    const texts = way.options.map(({ label, found: one }) => ({ label, text: literal(one.node) }));
    return texts.every((one): one is { label: string; text: string } => one.text !== null) ? { name: way.name, rest: way.rest, texts } : null;
  }

  function glued(cells: (string | ts.Expression)[], whole: Found, into: Gather, depth: number): Bit[] {
    const out: Bit[] = [];
    let run: (string | ts.Expression)[] = [];
    let offset = 0;
    const settle = () => {
      const [only] = run;
      if (run.length === 1 && typeof only !== "string") out.push(...bitsOf({ node: only, opened: whole.opened }, into, depth + 1));
      else if (run.every((one) => typeof one === "string")) out.push(...wordsAt(run.join(""), whole, offset += 1));
      else {
        const read = run.map((one) => (typeof one === "string" ? { name: "", rest: 0, texts: [{ label: "", text: one }] } : textsOf({ node: one, opened: whole.opened }, depth + 1)));
        const open0 = read.filter((one) => one !== null && one.texts.length > 1);
        if (read.some((one) => one === null) || open0.length > 1) { unread(into, whole, `built at run time: ${run.map((one) => (typeof one === "string" ? one : `\${${short(one)}}`)).join("")}`, typeof only === "string" ? only : undefined); }
        else {
          const [many] = open0;
          const say = (at: number) => read.map((one) => one!.texts[one === many ? at : 0].text).join("");
          if (!many) out.push(...wordsAt(say(0), whole, offset += 1));
          else out.push({ pick: { id: `${keyOf(whole)}:${offset += 1}`, name: many.name, rest: many.rest, options: many.texts.map(({ label }, at) => ({ label, bits: wordsAt(say(at), whole, offset * 1000 + at) })) } });
        }
      }
      run = [];
    };
    for (const cell of cells) {
      if (typeof cell !== "string") { run.push(cell); continue; }
      const pieces = cell.split(/\s+/);
      pieces.forEach((piece, at) => { if (at > 0 && run.length) settle(); if (piece) run.push(piece); });
    }
    if (run.length) settle();
    return out;
  }

  const toPick = (way: Extract<Way, { options: unknown }>, by: Found, into: Gather, depth: number): Bit[] => [{ pick: { id: keyOf(by), name: way.name, rest: way.rest, options: way.options.map(({ label, found }) => ({ label, bits: bitsOf(found, into, depth + 1) })) } }];

  function fromCva(call: Found & { node: ts.CallExpression }, asked: ts.CallExpression | null, by: Opened, into: Gather, depth: number): Bit[] {
    const id = keyOf(call);
    into.families.add(id);
    worn.add(id);
    const [base, options] = call.node.arguments;
    const bits = base ? bitsOf({ node: base, opened: call.opened }, into, depth + 1) : [];
    const read = (found: Found | undefined): Map<string, Found> => { const way = found && find(found, depth + 1); return way && "one" in way && ts.isObjectLiteralExpression(way.one.node) ? properties(way.one.node, way.one.opened, depth + 1) : new Map(); };
    const config = read(options && { node: options, opened: call.opened });
    const usual = read(config.get("defaultVariants"));
    const wanted = read(asked?.arguments[0] && { node: asked.arguments[0], opened: by });
    const isOpen = asked === null || (asked.arguments[0] !== undefined && !ts.isObjectLiteralExpression(bare(asked.arguments[0])));
    for (const [name, found] of read(config.get("variants"))) {
      const values = [...read(found)];
      const wish = wanted.get(name);
      const fixed = wish ? literal(wish.node) : null;
      const normal = (wish ? restOf(wish.node, wish.opened) : null) ?? literal(usual.get(name)?.node);
      const labels = values.map(([label]) => label);
      const isAsked = isOpen || (wish !== undefined && fixed === null);
      const choice = fixed ?? normal;
      if (!isAsked && choice === null) continue;
      const isBoolean = labels.every((label) => label === "true" || label === "false");
      const every = isBoolean && !labels.includes("false") ? [...values, ["false", null] as const] : values;
      const all = every.map(([label, one]) => ({ label, bits: one ? bitsOf({ ...one }, into, depth + 1) : [] }));
      const rest = Math.max(0, all.findIndex(({ label }) => label === (choice ?? (isBoolean ? "false" : labels[0]))));
      bits.push({ pick: { id: `${id}:${name}`, name, rest: isAsked ? rest : 0, options: isAsked ? all : all.slice(rest, rest + 1) } });
    }
    const pairs = config.get("compoundVariants");
    const list = pairs && find(pairs, depth + 1);
    if (list && "one" in list && ts.isArrayLiteralExpression(list.one.node)) for (const element of list.one.node.elements) {
      const entry = read({ node: element, opened: list.one.opened });
      const when = [...entry].flatMap(([name, found]): [string, string[]][] => {
        if (isClassed(name)) return [];
        const value = bare(found.node);
        return [[`${id}:${name}`, (ts.isArrayLiteralExpression(value) ? value.elements.map(literal) : [literal(value)]).filter((one) => one !== null)]];
      });
      const worn0 = entry.get("className") ?? entry.get("class");
      if (worn0) bits.push({ when, bits: bitsOf(worn0, into, depth + 1) });
    }
    const more = wanted.get("className") ?? wanted.get("class");
    return more ? [...bits, ...bitsOf(more, into, depth + 1)] : bits;
  }

  function fromCall(node: ts.CallExpression, opened: Opened, into: Gather, depth: number): Bit[] {
    const name = lastName(node.expression);
    const each = () => node.arguments.flatMap((one) => bitsOf({ node: one, opened }, into, depth + 1));
    if (isCva(node)) return fromCva({ node, opened }, null, opened, into, depth);
    if (MERGES.has(name)) return [{ merged: each() }];
    if (JOINS.has(name)) return each();
    if (ts.isPropertyAccessExpression(node.expression) && /^(?:join|filter|trim|flat|toString)$/.test(name)) {
      const [by] = node.arguments;
      if (name !== "join" || (by && /^\s+$/.test(literal(by) ?? ""))) return bitsOf({ node: node.expression.expression, opened }, into, depth + 1);
    }
    const way = find({ node: node.expression, opened }, depth + 1);
    if ("one" in way) {
      const { node: made, opened: at } = way.one;
      if (isCva(made)) return fromCva({ node: made as ts.CallExpression, opened: at }, node, opened, into, depth);
      if (isFunction(made)) return fromFunction(made, at, node, into, depth);
    }
    return unread(into, { node, opened }, `${short(node)} is worked out at run time`);
  }

  function fromFunction(node: ts.ArrowFunction | ts.FunctionExpression | ts.FunctionDeclaration, opened: Opened, by: ts.Node, into: Gather, depth: number): Bit[] {
    const ends = returnsOf(node);
    const read = ends.map((one) => ({ label: short(one), bits: bitsOf({ node: one, opened }, into, depth + 1) }));
    if (read.length < 2) return read[0]?.bits ?? unread(into, { node: by, opened }, `${short(by)} gives nothing that can be read`);
    return [{ pick: { id: keyOf({ node, opened }), name: "", rest: read.length - 1, options: read } }];
  }

  function bitsOf(found: Found, into: Gather, depth = 0): Bit[] {
    const node = bare(found.node);
    const { opened } = found;
    const at = { node, opened };
    if (depth > DEEP) return unread(into, at, `${short(node)} goes round in a circle`);
    const inner = (one: ts.Node) => bitsOf({ node: one, opened }, into, depth + 1);
    const either = (name: string, on: Bit[], off: Bit[]): Bit[] => [{ pick: { id: keyOf(at), name: "", rest: 1, options: [{ label: name, bits: on }, { label: "", bits: off }] } }];
    if (ts.isStringLiteralLike(node)) return wordsAt(node.text, at, 0);
    if (ts.isTemplateExpression(node)) return glued([node.head.text, ...node.templateSpans.flatMap(({ expression, literal: { text } }) => [expression, text])], at, into, depth);
    if (isNothing(node)) return [];
    if (ts.isConditionalExpression(node)) return either(short(node.condition), inner(node.whenTrue), inner(node.whenFalse));
    if (ts.isBinaryExpression(node)) {
      const { left, right, operatorToken: { kind } } = node;
      if (kind === ts.SyntaxKind.AmpersandAmpersandToken) return either(short(left), inner(right), []);
      if (kind === ts.SyntaxKind.BarBarToken || kind === ts.SyntaxKind.QuestionQuestionToken) { const [first, second] = [inner(left), inner(right)]; return first.length ? either(short(left), first, second) : second; }
      if (kind === ts.SyntaxKind.PlusToken) {
        const cells = (one: ts.Expression): (string | ts.Expression)[] => { const plain = bare(one); return ts.isBinaryExpression(plain) && plain.operatorToken.kind === ts.SyntaxKind.PlusToken ? [...cells(plain.left), ...cells(plain.right)] : ts.isStringLiteralLike(plain) ? [plain.text] : [one]; };
        return glued(cells(node), at, into, depth);
      }
    }
    if (ts.isArrayLiteralExpression(node)) return node.elements.flatMap(inner);
    if (ts.isSpreadElement(node)) return inner(node.expression);
    if (ts.isObjectLiteralExpression(node)) return node.properties.flatMap((one): Bit[] => {
      const name = ts.isPropertyAssignment(one) ? nameIn(one.name) : null;
      if (name === null || !ts.isPropertyAssignment(one)) return unread(into, { node: one, opened }, `${short(one)} is worked out at run time`);
      return [{ pick: { id: keyOf({ node: one, opened }), name: "", rest: 1, options: [{ label: short(one.initializer), bits: wordsAt(name, { node: one, opened }, 0) }, { label: "", bits: [] }] } }];
    });
    if (isFunction(node)) return fromFunction(node, opened, node, into, depth);
    if (ts.isCallExpression(node)) return fromCall(node, opened, into, depth);
    if (ts.isIdentifier(node) || ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const way = find(at, depth + 1);
      if ("one" in way) return way.one.node === node ? unread(into, at, `${short(node)} is worked out at run time`) : bitsOf(way.one, into, depth + 1);
      if (isPick(way)) return toPick(way, at, into, depth);
      if ("handed" in way) { into.isHanded = true; return []; }
      return unread(into, at, way.says);
    }
    return unread(into, at, `${short(node)} is worked out at run time`);
  }

  function componentOf(node: ts.Node, file: string): string {
    for (let at: ts.Node | undefined = node; at; at = at.parent) {
      const name = ts.isFunctionDeclaration(at) || ts.isClassDeclaration(at) ? at.name?.text : ts.isVariableDeclaration(at) && ts.isIdentifier(at.name) ? at.name.text : undefined;
      if (name && /^[A-Z]/.test(name)) return name;
    }
    return path.posix.basename(file).replace(/\.\w+$/, "");
  }

  function tagsOf(tag: ts.JsxTagNameExpression, opened: Opened): { tags: Set<string>; isAddition: boolean } {
    const text = tag.getText();
    const tags = new Set([text, ...(/\.[a-z]\w*$/.test(text) ? [text.replace(/^.*\./, "")] : [])]);
    const [holder, ...inner] = text.split(".");
    const taken = opened.imports.get(holder);
    if (taken && moduleAt(taken.from, opened.file) === null) { const made = /^(?:Select|Combobox)\w*\.Trigger$/.test(text) ? "select" : MADE_OF[inner.at(-1) ?? taken.name]; if (made) tags.add(made); }
    if (!ts.isIdentifier(tag) || /^[a-z]/.test(text)) return { tags, isAddition: false };
    if (partNames.has(text)) return { tags, isAddition: true };
    const what = meaning(text, tag.parent, opened);
    if (what && "given" in what) { const usual = literal(what.given.initializer); if (usual) tags.add(usual); }
    if (what && "import" in what) { const from = moduleAt(what.import.from, opened.file); return { tags, isAddition: from !== null && given(from, what.import.name) !== null }; }
    if (!what || !("value" in what)) return { tags, isAddition: false };
    const made = bare(what.value.node);
    if (isFunction(made) || (ts.isCallExpression(made) && made.arguments.some((one) => isFunction(bare(one))))) return { tags, isAddition: true };
    const look = (one: ts.Node) => { if (ts.isStringLiteralLike(one)) tags.add(one.text); ts.forEachChild(one, look); };
    look(made);
    return { tags, isAddition: false };
  }

  function wearersIn(part: string, file: string): Wearer[] {
    const opened = open(file);
    if (!opened) return [];
    const out: Wearer[] = [];
    const put = (found: Found, at: ts.Node, way: Way | null, { tags, isAddition }: ReturnType<typeof tagsOf>) => {
      const into: Gather = { unread: [], isHanded: false, families: new Set() };
      const bits = way && isPick(way) ? toPick(way, found, into, 0) : bitsOf(found, into);
      const own = `${opened.file}:${at.getStart(opened.source)}`;
      if (!bits.length && !into.unread.length) return;
      const [tag] = tags;
      out.push({ part, file, line: lineOf(opened, at), of: `${componentOf(at, file)} <${tag}>`, tags, isAddition, bits, names: new Set(tokensIn(bits).map(({ name }) => name)), unread: into.unread, isHanded: into.isHanded, families: into.families.size ? into.families : new Set([own]) });
    };
    const look = (node: ts.Node) => {
      if (isCva(node)) definitions.set(keyOf({ node, opened }), { file, line: lineOf(opened, node), says: `${short(node.parent && ts.isVariableDeclaration(node.parent) ? node.parent.name : node)} is worn by no element of a part` });
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        let last: { found: Found; way: Way | null } | null = null;
        for (const one of node.attributes.properties) {
          if (ts.isJsxAttribute(one)) {
            const name = one.name.getText();
            if (!one.initializer || !HANDED.test(name)) continue;
            const found = { node: ts.isJsxExpression(one.initializer) ? one.initializer.expression ?? one.initializer : one.initializer, opened };
            if (isClassed(name)) last = { found, way: null };
            else put(found, one, null, { tags: new Set([node.tagName.getText()]), isAddition: true });
          }
          else {
            const way = find({ node: one.expression, opened });
            const at = "one" in way || isPick(way) ? within(way, "className", { node: one.expression, opened }, 0) : null;
            if (at && "one" in at) last = { found: at.one, way: null };
            else if (at && isPick(at)) last = { found: { node: one.expression, opened }, way: at };
          }
        }
        if (last) put(last.found, node, last.way, tagsOf(node.tagName, opened));
      }
      if (ts.isCallExpression(node) && /^(?:createElement|cloneElement)$/.test(lastName(node.expression)) && node.arguments[1]) {
        const way = find({ node: node.arguments[1], opened });
        const worn0 = "one" in way && ts.isObjectLiteralExpression(way.one.node) ? properties(way.one.node, way.one.opened, 0).get("className") : undefined;
        if (worn0) put(worn0, node, null, { tags: new Set([literal(node.arguments[0]) ?? short(node.arguments[0])]), isAddition: false });
      }
      if (ts.isCallExpression(node) && lastName(node.expression) === "mergeProps") for (const one of node.arguments) {
        const given0 = bare(one);
        const worn0 = ts.isObjectLiteralExpression(given0) ? properties(given0, opened, 0).get("className") : undefined;
        const [kind] = node.typeArguments ?? [];
        if (worn0) put(worn0, one, null, { tags: new Set([kind && ts.isLiteralTypeNode(kind) && ts.isStringLiteral(kind.literal) ? kind.literal.text : "mergeProps"]), isAddition: false });
      }
      ts.forEachChild(node, look);
    };
    look(opened.source);
    return out;
  }

  return { wearersIn, idle: () => [...definitions].filter(([key]) => !worn.has(key)).map(([, one]) => one) };
}

export type Chosen = ReadonlyMap<string, number>;
export interface Choice { label: string; chosen: Chosen }

function picksIn(bits: readonly Bit[], chosen: Chosen): Pick[] {
  return bits.flatMap((bit): Pick[] => {
    if ("pick" in bit) return [bit.pick, ...picksIn(bit.pick.options[chosen.get(bit.pick.id) ?? bit.pick.rest]?.bits ?? [], chosen)];
    return "merged" in bit ? picksIn(bit.merged, chosen) : [];
  });
}
const whensIn = (bits: readonly Bit[]): Extract<Bit, { when: unknown }>[] => bits.flatMap((bit) => ("when" in bit ? [bit] : "merged" in bit ? whensIn(bit.merged) : "pick" in bit ? bit.pick.options.flatMap((option) => whensIn(option.bits)) : []));
const said = ({ name, options }: Pick, at: number): string => { const label = options[at]?.label ?? ""; return name && label ? `${name}=${label}` : label; };

export function choicesOf(bits: readonly Bit[]): Choice[] {
  const start: Chosen = new Map();
  const first = picksIn(bits, start);
  const out: Choice[] = [{ label: first.filter(({ name }) => name).map((pick) => said(pick, pick.rest)).join(" "), chosen: start }];
  const seen = new Set<string>();
  const turn = (picks: readonly Pick[], chosen: Chosen, before: string) => {
    for (const pick of picks) for (let at = 0; at < pick.options.length; at += 1) {
      if (at === pick.rest || seen.has(`${pick.id} ${at}`)) continue;
      seen.add(`${pick.id} ${at}`);
      const next = new Map([...chosen, [pick.id, at]]);
      const label = [before, said(pick, at)].filter(Boolean).join(" ");
      out.push({ label, chosen: next });
      turn(picksIn(bits, next).filter((one) => !picks.includes(one)), next, label);
    }
  };
  turn(first, start, "");
  const byId = new Map(first.map((pick) => [pick.id, pick]));
  for (const { when } of whensIn(bits)) {
    const at = when.map(([id, labels]): [string, number] => [id, byId.get(id)?.options.findIndex(({ label }) => labels.includes(label)) ?? -1]);
    if (at.some(([, one]) => one < 0) || at.filter(([id, one]) => byId.get(id)!.rest !== one).length < 2) continue;
    out.push({ label: at.map(([id, one]) => said(byId.get(id)!, one)).join(" "), chosen: new Map(at) });
  }
  return out;
}

export interface Placing { name: string; key: string; index: number }
export function wornBy(bits: readonly Bit[], chosen: Chosen): Placing[] {
  const labels = new Map(picksIn(bits, chosen).map((pick) => [pick.id, pick.options[chosen.get(pick.id) ?? pick.rest]?.label]));
  const out: Placing[] = [];
  let count = 0;
  const walk = (all: readonly Bit[], isMerged: boolean) => {
    for (const bit of all) {
      if ("token" in bit) out.push({ ...bit.token, index: isMerged ? (count += 1) : 0 });
      else if ("merged" in bit) walk(bit.merged, true);
      else if ("pick" in bit) walk(bit.pick.options[chosen.get(bit.pick.id) ?? bit.pick.rest]?.bits ?? [], isMerged);
      else if (bit.when.every(([id, wanted]) => wanted.includes(labels.get(id) ?? ""))) walk(bit.bits, isMerged);
    }
  };
  walk(bits, false);
  return out;
}

export const tokensIn = (bits: readonly Bit[]): Token[] => bits.flatMap((bit) => ("token" in bit ? [bit.token] : "merged" in bit ? tokensIn(bit.merged) : "pick" in bit ? bit.pick.options.flatMap((option) => tokensIn(option.bits)) : tokensIn(bit.bits)));
