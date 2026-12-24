export interface Choice { does: "take" | "keep" | "wait" | "back"; what: string; piece: string; labels: readonly string[]; only: boolean }

const NOT = /\b(?:not|never|no|nor|without|cannot|\w+n['’]?t)\b[^,.;]*$/i;
const LEAD = /\b(?:take|pick|choose|use|approve|want|yes|go with|go for)\b[\s,:]*/gi;
const FILLER = /^(?:(?:the|number|nr\.?|no\.?|candidate|option|letter|#)\s*)*/i;
const ITEM = /^([a-z0-9][a-z0-9-]*)(?=\s*(?:$|[,.;!)]|(?:and|please|for|thanks)\b|&|\+))/i;
const JOIN = /^\s*(?:,\s*and\b|,|and\b|&|\+)\s*/i;

const sentencesOf = (text: string): string[] => text.split(/\n+|;|(?<=[.!?])\s+/).map((one) => one.trim()).filter((one) => one && !one.endsWith("?"));
const nameOf = (piece: string): string => (piece.startsWith("style-") ? "style" : piece.replaceAll("-", "[ -]"));
const escaped = (text: string): string => text.replace(/[^\w]/g, "\\$&");

function listAt(text: string): { named: string[]; rest: string } {
  const named: string[] = [];
  let rest = text;
  for (;;) {
    const from = rest.replace(FILLER, "");
    const item = ITEM.exec(from);
    if (!item) return { named, rest };
    named.push(item[1].toLowerCase());
    rest = from.slice(item[0].length);
    const join = JOIN.exec(rest);
    if (!join) return { named, rest };
    rest = rest.slice(join[0].length);
  }
}

function takenIn(sentence: string, isFirst: boolean): string[] {
  const named = [...sentence.matchAll(LEAD)].filter(({ index }) => !NOT.test(sentence.slice(0, index))).flatMap(({ 0: lead, index }) => listAt(sentence.slice(index + lead.length)).named);
  const start = isFirst ? listAt(sentence) : { named: [], rest: "" };
  return [...named, ...(/^\s*[.!]?\s*$/.test(start.rest) ? start.named : [])];
}

function saysVerb(sentence: string, verb: string): boolean {
  const found = new RegExp(`\\b${verb}\\b`, "i").exec(sentence);
  return found !== null && !NOT.test(sentence.slice(0, found.index));
}

export function namesChoice(text: string, { does, what, piece, labels, only }: Choice): boolean {
  const name = new RegExp(`\\b${nameOf(piece)}s?\\b`, "i");
  const isNumbered = /^\s*\w+[.)]\s+\S/.test(text);
  return sentencesOf(text).some((sentence, at) => {
    if (does === "take") {
      const taken = takenIn(sentence, at === 0 && !isNumbered);
      return taken.some((one) => labels.includes(one)) || (only && saysVerb(sentence, `take (?:the )?(?:new )?${nameOf(piece)}(?=\\s*(?:$|[,.!]))`));
    }
    if (does === "keep") return saysVerb(sentence, "keep") && (name.test(sentence) || /\btoday(?:['’]?s)?\b/i.test(sentence));
    if (does === "wait") return /\bnot yet\b/i.test(sentence) || saysVerb(sentence, "wait") || name.test(sentence);
    return saysVerb(sentence, "back") && name.test(sentence) && new RegExp(`(?:\\bversion |\\bv|\\bnumber |\\bnr\\.? |#|${nameOf(piece)} )${escaped(what)}\\b`, "i").test(sentence);
  });
}
