import path from "node:path/posix";
import postcss from "postcss";
import ts from "typescript";

export type Kind = "look" | "copy" | "naked" | "alike" | "words" | "note";
export interface Fault { kind: Kind; line: number; says: string }

const COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/i;
const COLOUR_WORD = /(?:^|[\s,(])(?:white|black|red|green|blue|gr[ae]y|orange|yellow|purple|pink)(?=$|[\s,)])/i;
const SIZE = /^(?:-?[\d.]+(?:px|rem|em|vh|vw|dvh|dvw|%)?\s*)+$/;
const UNIT = /\d(?:px|rem|em|vh|vw|dvh|dvw)\b/;
const PICTURE = /\.(?:css|scss|less|svg|png|jpe?g|webp|gif|avif)(?:\?.*)?$/;
const READ_BY_A_TOOL = /^\/[/*]+\s*(?:@ts-|eslint|@vite|@vitest|prettier|<reference|#region|#endregion|@license)/;
const STATE = /^(?:is|has)?(?:off|busy|loading|open|closed|current|selected|checked|disabled|active|pressed|here|expanded|invalid|required|readonly|dragging)$/i;
const TOKEN: Readonly<Record<string, RegExp>> = {
  "font-size": /^(?:var\(.+\)|inherit)$/,
  "font-weight": /^(?:var\(.+\)|inherit)$/,
  "font-family": /^(?:var\(.+\)|inherit)$/,
  "border-radius": /^(?:0|50%|inherit|(?:(?:var|calc|max|min)\(.*var\(.*\)|var\(.+\)|0|50%)(?:\s+(?:var\(.+\)|0|50%))*)$/,
  "box-shadow": /^(?:none|inherit|.*var\(.*)$/,
};
const TIME = /(?:^|[\s,])\d*\.?\d+m?s\b/;

const parse = (text: string): ts.SourceFile => ts.createSourceFile("one.tsx", text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function walk(node: ts.Node, visit: (node: ts.Node) => void): void { visit(node); ts.forEachChild(node, (child) => walk(child, visit)); }
const isRaw = (node: ts.JsxOpeningElement | ts.JsxSelfClosingElement): boolean => /^[a-z]/.test(node.tagName.getText());
const inSvg = (node: ts.Node): boolean => { for (let at = node.parent; at; at = at.parent) if (ts.isJsxElement(at) && at.openingElement !== node && at.openingElement.tagName.getText() === "svg") return true; return false; };
const nameOf = (attribute: ts.JsxAttribute): string => attribute.name.getText();
const classed = (name: string): boolean => /^(?:class|className)$/.test(name);

export function noteRanges(text: string): ts.CommentRange[] {
  const source = parse(text);
  const seen = new Map<number, ts.CommentRange>();
  const look = (node: ts.Node) => {
    if (node.kind !== ts.SyntaxKind.JsxText) {
      for (const range of ts.getLeadingCommentRanges(text, node.getFullStart()) ?? []) seen.set(range.pos, range);
      if (node.parent?.kind !== ts.SyntaxKind.JsxElement) for (const range of ts.getTrailingCommentRanges(text, node.getEnd()) ?? []) seen.set(range.pos, range);
    }
    node.getChildren(source).forEach(look);
  };
  look(source);
  return [...seen.values()].filter(({ pos, end }) => !READ_BY_A_TOOL.test(text.slice(pos, end))).sort((a, b) => a.pos - b.pos);
}

export function exportsOf(text: string): string[] {
  const names = [...text.matchAll(/^export (?:default )?(?:async )?(?:const|function|class) ([A-Z]\w*)/gm)].map(([, name]) => name);
  if (/^export\s*(?:\{|default\s+[A-Z])/m.test(text)) {
    const { statements } = parse(text);
    const made = new Set(statements.flatMap((one) => (ts.isVariableStatement(one) ? one.declarationList.declarations.map(({ name }) => name.getText()) : (ts.isFunctionDeclaration(one) || ts.isClassDeclaration(one)) && one.name ? [one.name.text] : [])));
    for (const one of statements) {
      if (ts.isExportAssignment(one) && ts.isIdentifier(one.expression) && made.has(one.expression.text)) names.push(one.expression.text);
      if (ts.isExportDeclaration(one) && !one.moduleSpecifier && !one.isTypeOnly && one.exportClause && ts.isNamedExports(one.exportClause)) for (const { name, propertyName, isTypeOnly } of one.exportClause.elements) if (!isTypeOnly && made.has((propertyName ?? name).text) && /^[A-Z]/.test(name.text)) names.push(name.text);
    }
  }
  return [...new Set(names.filter((name) => !/^[A-Z0-9_]+$/.test(name) || name.length === 1))];
}

export interface PageAsks { file: string; house: string; names: ReadonlySet<string>; words: boolean }

export function pageFaults(text: string, { file, house, names, words }: PageAsks): Fault[] {
  const source = parse(text);
  const faults: Fault[] = [];
  const add = (kind: Kind, node: ts.Node, says: string) => faults.push({ kind, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, says });
  const steer = (node: ts.Node): boolean => { for (let at = node.parent; at; at = at.parent) if (ts.isJsxAttribute(at)) return /^(?:to|href|id|key|src|path)$/.test(nameOf(at)); return false; };
  walk(source, (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      const from = node.moduleSpecifier.text;
      const to = from.startsWith(".") ? path.normalize(path.join(path.dirname(file), from)) : from;
      if (PICTURE.test(from)) add("look", node, `brings its own ${from}`);
      else if (from.startsWith(".") && (to === house || to.startsWith(`${house}/`))) add("look", node, `goes into the house by a side door: ${from}`);
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      if (tag === "svg") add("look", node, "draws its own <svg>");
      else if (tag === "style") add("look", node, "writes its own <style>");
      else if (isRaw(node) && !inSvg(node)) add("naked", node, `raw element <${tag}>`);
    }
    if (ts.isJsxAttribute(node)) {
      const name = nameOf(node);
      if (classed(name) || name === "style" || name === "dangerouslySetInnerHTML") add("look", node, `${name} on a page`);
      else if (/^(?:width|height|size|gap|padding|margin|radius)$/i.test(name) && node.initializer && ts.isJsxExpression(node.initializer) && node.initializer.expression && ts.isNumericLiteral(node.initializer.expression)) add("look", node, `a size of its own: ${name}=${node.initializer.expression.text}`);
    }
    if (ts.isJsxSpreadAttribute(node)) add("naked", node, "properties handed on as a bundle");
    if (ts.isIdentifier(node) && (node.text === "createElement" || node.text === "cloneElement")) add("naked", node, `${node.text} on a page`);
    if ((ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) && !steer(node)) {
      if (COLOUR.test(node.text)) add("look", node, `a colour: ${node.text.trim().slice(0, 40)}`);
      else if (SIZE.test(node.text) && UNIT.test(node.text)) add("look", node, `a size: ${node.text.trim()}`);
    }
    if ((ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node) || ts.isClassDeclaration(node)) && node.name && ts.isIdentifier(node.name) && names.has(node.name.text)) add("copy", node, `a second ${node.name.text}, the house has one`);
    if (words && ts.isJsxText(node) && /\p{L}/u.test(node.text)) add("words", node, `words on a page: ${node.text.trim().slice(0, 40)}`);
  });
  for (const { pos } of noteRanges(text)) faults.push({ kind: "note", line: source.getLineAndCharacterOfPosition(pos).line + 1, says: "a note in the code" });
  return faults;
}

export function wordsIn(text: string): Set<string> {
  const words = new Set<string>();
  walk(parse(text), (node) => { if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) for (const [word] of node.text.matchAll(/\S+/g)) words.add(word); });
  return words;
}

export interface Worn { exact: Set<string>; begun: Set<string>; tags: Map<string, Set<string>> }

export function wornIn(text: string): Worn {
  const worn: Worn = { exact: new Set(), begun: new Set(), tags: new Map() };
  const put = (raw: string, tag: string, isOpen: boolean) => {
    const names = raw.split(/\s+/);
    names.forEach((name, at) => {
      if (!name) return;
      const begun = isOpen && at === names.length - 1;
      (begun ? worn.begun : worn.exact).add(name);
      const tags = worn.tags.get(name) ?? new Set();
      worn.tags.set(name, tags.add(tag));
    });
  };
  walk(parse(text), (node) => {
    if (!ts.isJsxAttribute(node) || !classed(nameOf(node)) || !node.initializer) return;
    const holder = node.parent.parent as ts.JsxOpeningElement | ts.JsxSelfClosingElement;
    const tag = holder.tagName.getText();
    walk(node.initializer, (inner) => {
      const parent = inner.parent;
      if (parent && ts.isBinaryExpression(parent) && /^[!=]==?$/.test(parent.operatorToken.getText())) return;
      if (ts.isStringLiteralLike(inner)) put(inner.text, tag, ts.isBinaryExpression(parent) && parent.operatorToken.kind === ts.SyntaxKind.PlusToken);
      else if (ts.isTemplateHead(inner) || ts.isTemplateMiddle(inner)) put(inner.text, tag, !/\s$/.test(inner.text));
      else if (ts.isTemplateTail(inner)) put(inner.text.replace(/^\S+/, ""), tag, false);
    });
  });
  return worn;
}

export const wears = (worn: Worn, name: string): boolean => worn.exact.has(name) || [...worn.begun].some((start) => start.length > 1 && name.startsWith(start));
export const blockOf = (name: string): string => name.replace(/(?:__|--).*$/, "");
export const classesIn = (selector: string): string[] => [...selector.matchAll(/\.(-?[a-z_][\w-]*)/gi)].map(([, name]) => name);

function subjectOf(selector: string): string {
  let plain = selector;
  for (let before = ""; before !== plain;) { before = plain; plain = plain.replace(/:(?:has|not|is|where)\([^()]*\)/g, ""); }
  return plain.trim().split(/\s*[>+~]\s*|\s+/).at(-1) ?? "";
}

export function sheetFaults(css: string, mine: Worn, others: readonly { name: string; worn: Worn }[]): Fault[] {
  const faults: Fault[] = [];
  const add = (kind: Kind, node: postcss.Node, says: string) => faults.push({ kind, line: node.source?.start?.line ?? 1, says });
  const own = new Set([...mine.exact, ...mine.begun].map(blockOf));
  postcss.parse(css).walk((node) => {
    if (node.type === "comment") add("note", node, "a note in the sheet");
    if (node.type === "rule" && (node.parent as { name?: string } | undefined)?.name !== "keyframes") for (const selector of node.selectors) for (const name of classesIn(subjectOf(selector))) {
      if (/^(?:is|has|on)-/.test(name) || own.has(blockOf(name)) || wears(mine, name)) continue;
      const holder = others.find(({ worn }) => wears(worn, name));
      if (holder) add("copy", node, `${selector} dresses .${name}, which ${holder.name} wears`);
    }
    if (node.type === "decl" && !node.prop.startsWith("--")) {
      const bare = node.value.replace(/\b(?:hsla?|rgba?)\(\s*var\([^()]*\)[^()]*\)/g, "").replaceAll("color-mix(", "").replace(/url\([^)]*\)/g, "");
      if (COLOUR.test(bare) || (/color|background|border|shadow|fill|stroke|outline/.test(node.prop) && COLOUR_WORD.test(bare))) add("look", node, `a colour that is no token: ${node.prop}: ${node.value}`);
      const prop = /^border-.*radius$/.test(node.prop) ? "border-radius" : node.prop;
      if (TOKEN[prop] && !TOKEN[prop].test(node.value)) add("look", node, `bare, no token: ${node.prop}: ${node.value}`);
      if (/^(?:transition|animation)(?:-duration)?$/.test(node.prop) && TIME.test(node.value) && !/^0m?s$/.test(node.value)) add("look", node, `bare, no token: ${node.prop}: ${node.value}`);
    }
  });
  return faults;
}

export function partFaults(code: string, sheet: string, states: string, isDressed = false): Fault[] {
  const source = parse(code);
  const faults: Fault[] = [];
  const add = (kind: Kind, at: number, says: string) => faults.push({ kind, line: source.getLineAndCharacterOfPosition(at).line + 1, says });
  const given = exportsOf(code);
  if (!given.length) add("naked", 0, "holds no part");
  for (const name of given) if (!new RegExp(`<${name}\\b`).test(states)) add("naked", 0, `naked: ${name} has no drawn state`);
  const rules = new Set(classesIn(sheet));
  const worn = wornIn(code);
  const blocks = new Set([...rules].map(blockOf));
  for (const name of worn.exact) if (blocks.has(blockOf(name)) && !rules.has(name)) add("naked", 0, `naked: .${name} has no rule`);
  let raw = 0;
  walk(source, (node) => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && isRaw(node) && !inSvg(node)) raw += 1;
    if (ts.isJsxAttribute(node) && nameOf(node) === "style" && node.initializer && !/^\{\s*(?:\{\s*\[?\s*["'`]--|\w+\s*\})/.test(node.initializer.getText())) add("look", node.getStart(), "style in place");
    if (ts.isStringLiteralLike(node) && COLOUR.test(node.text)) add("look", node.getStart(), `a colour in the code: ${node.text.slice(0, 40)}`);
  });
  if (raw && !rules.size && !isDressed) add("naked", 0, "naked: no style");
  faults.push(...mixedKinds(source).map(({ at, says }) => ({ kind: "alike" as const, line: source.getLineAndCharacterOfPosition(at).line + 1, says })));
  for (const { pos } of noteRanges(code)) add("note", pos, "a note in the code");
  return faults;
}

function mixedKinds(source: ts.SourceFile): { at: number; says: string }[] {
  const out: { at: number; says: string }[] = [];
  walk(source, (node) => {
    if (!ts.isArrowFunction(node) && !ts.isFunctionDeclaration(node)) return;
    const [first] = node.parameters;
    if (!first || !ts.isObjectBindingPattern(first.name) || !node.body) return;
    const given = new Set(first.name.elements.flatMap(({ name }) => (ts.isIdentifier(name) ? [name.text] : [])));
    const kinds = new Set<string>();
    const looks = new Map<string, number>();
    walk(node.body, (one) => {
      if (!ts.isJsxAttribute(one) || !classed(nameOf(one)) || !one.initializer) return;
      walk(one.initializer, (inner) => {
        if (ts.isTemplateSpan(inner) && ts.isIdentifier(inner.expression) && given.has(inner.expression.text)) kinds.add(inner.expression.text);
        const asked = ts.isConditionalExpression(inner) ? inner.condition : ts.isBinaryExpression(inner) && inner.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken ? inner.left : null;
        const puts = ts.isConditionalExpression(inner) ? inner.whenTrue : ts.isBinaryExpression(inner) ? inner.right : null;
        if (asked && puts && ts.isStringLiteralLike(puts) && ts.isIdentifier(asked) && given.has(asked.text) && !STATE.test(asked.text)) looks.set(asked.text, inner.getStart());
      });
    });
    if (kinds.size) for (const [name, at] of looks) out.push({ at, says: `${name} is a yes/no look beside the kind ${[...kinds].join(", ")}: make it a kind` });
  });
  return out;
}
