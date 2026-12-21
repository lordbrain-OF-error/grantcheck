import type { Citation, PageText, SourceDocument } from "./types.ts";

const STOPWORDS = new Set([
  "aby",
  "ale",
  "ani",
  "bez",
  "byt",
  "bude",
  "budou",
  "do",
  "jeho",
  "jako",
  "jen",
  "jsou",
  "kdyz",
  "ktera",
  "ktere",
  "ktery",
  "mezi",
  "mit",
  "muze",
  "musi",
  "nebo",
  "neni",
  "podle",
  "pro",
  "pred",
  "pri",
  "tak",
  "take",
  "tato",
  "tento",
  "toto",
  "jsem",
  "jsme",
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "must",
  "shall",
  "should",
]);

const CONDITION_CUES = [
  "musi",
  "muze",
  "povinen",
  "povinna",
  "pozaduje",
  "vyzaduje",
  "podminka",
  "must",
  "shall",
  "required",
];

export type LocatedSentence = Citation;

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export function locateSentences(document: SourceDocument): LocatedSentence[] {
  const located: LocatedSentence[] = [];

  for (const page of document.pages) {
    let paragraph = 0;
    for (const block of splitParagraphs(page)) {
      for (const sentence of splitSentences(block)) {
        paragraph += 1;
        located.push({
          documentName: document.name,
          documentRole: document.role,
          page: page.page,
          paragraph,
          sentence,
        });
      }
    }
  }

  return located;
}

export function extractConditions(document: SourceDocument): LocatedSentence[] {
  return locateSentences(document).filter((item) => isConditionSentence(item.sentence));
}

export function isConditionSentence(sentence: string): boolean {
  const normalized = normalize(sentence);
  return CONDITION_CUES.some((cue) => normalized.includes(cue));
}

export function contentTokens(text: string): string[] {
  return normalize(text)
    .split(/[^a-z0-9]+/)
    .map(stem)
    .filter(
      (token) =>
        token.length >= 4 && !STOPWORDS.has(token) && !/^\d+$/.test(token),
    );
}

export function tokensMatch(left: string, right: string): boolean {
  if (left === right) {
    return true;
  }
  const shorter = left.length <= right.length ? left : right;
  const longer = left.length <= right.length ? right : left;
  return shorter.length >= 5 && longer.startsWith(shorter);
}

function splitParagraphs(page: PageText): string[] {
  const joined = page.text.replace(/\s+/g, " ").trim();
  return joined.length > 0 ? [joined] : [];
}

function stem(token: string): string {
  const withoutVerb = stripSuffix(token, /(ovat|uje|aji|il|it|at|et)$/u);
  return stripSuffix(withoutVerb, /(atech|eti|emi|ymi|ama|ata|ech|em|im|ou|um|am|mi|a|e|i|y|u)$/u);
}

function stripSuffix(token: string, pattern: RegExp): string {
  const match = pattern.exec(token);
  if (match === null || match.index < 4) {
    return token;
  }
  return token.slice(0, match.index);
}

