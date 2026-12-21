import { contentTokens, extractConditions, locateSentences, tokensMatch } from "./text.ts";
import type {
  CheckStatus,
  Citation,
  FindingDraft,
  SourceDocument,
} from "./types.ts";

const SPLNENO_MIN = 0.85;
const CASTECNE_MIN = 0.4;
const NEJASNE_MIN = 0.18;

export function evaluatePair(
  rules: SourceDocument,
  submission: SourceDocument,
): FindingDraft[] {
  const conditions = extractConditions(rules);
  const submissionSentences = locateSentences(submission);

  return conditions.map((condition, index) => {
    const match = bestMatch(condition.sentence, submissionSentences);
    const proposedStatus = statusFromCoverage(match.coverage, match.citation);
    return {
      id: `c${index + 1}`,
      conditionText: condition.sentence,
      conditionCitation: condition,
      proposedStatus,
      evidenceCitation: match.citation,
    };
  });
}

function bestMatch(
  condition: string,
  sentences: Citation[],
): { coverage: number; citation: Citation | null } {
  const conditionTokens = contentTokens(condition);
  if (conditionTokens.length === 0 || sentences.length === 0) {
    return { coverage: 0, citation: null };
  }

  let bestCoverage = 0;
  let bestHits = 0;
  let bestCitation: Citation | null = null;

  for (const sentence of sentences) {
    const sentenceTokens = contentTokens(sentence.sentence);
    const hits = hitCount(conditionTokens, sentenceTokens);
    const coverage = hits / conditionTokens.length;
    if (coverage > bestCoverage) {
      bestCoverage = coverage;
      bestHits = hits;
      bestCitation = sentence;
    }
  }

  if (bestHits < 2 || bestCoverage < NEJASNE_MIN) {
    return { coverage: bestCoverage, citation: null };
  }

  return { coverage: bestCoverage, citation: bestCitation };
}

function hitCount(conditionTokens: string[], sentenceTokens: string[]): number {
  let hits = 0;
  for (const token of conditionTokens) {
    if (sentenceTokens.some((candidate) => tokensMatch(token, candidate))) {
      hits += 1;
    }
  }
  return hits;
}

function statusFromCoverage(
  coverage: number,
  citation: Citation | null,
): CheckStatus {
  if (citation === null || coverage < NEJASNE_MIN) {
    return "chybí";
  }
  if (coverage >= SPLNENO_MIN) {
    return "splněno";
  }
  if (coverage >= CASTECNE_MIN) {
    return "částečně";
  }
  return "nejasné";
}
