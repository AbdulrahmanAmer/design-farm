import { WORDS, type Lang, type Word } from "../made/words";

const langs = Object.keys(WORDS) as Lang[];
let spoken: Lang = langs[0];

export function speak(asked: string | null): Lang {
  spoken = langs.find((lang) => lang === asked) ?? langs[0];
  return spoken;
}
export const t = (word: Word): string => (WORDS[spoken] as Readonly<Record<string, string>>)[word];
