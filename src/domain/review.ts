import type {
  CheckStatus,
  Citation,
  ExportRow,
  Finding,
  FindingDraft,
  ReviewSession,
} from "./types.ts";

export function createReviewSession(drafts: FindingDraft[]): ReviewSession {
  return {
    findings: drafts.map((draft) => {
      assertCanStore(draft.proposedStatus, draft.evidenceCitation);
      return {
        ...draft,
        review: { kind: "pending" },
      };
    }),
  };
}

export function confirmFinding(
  session: ReviewSession,
  findingId: string,
): ReviewSession {
  return updateFinding(session, findingId, (finding) => {
    const citation = citationFor(finding);
    assertCanStore(finding.proposedStatus, finding.evidenceCitation);
    return {
      ...finding,
      review: {
        kind: "confirmed",
        status: finding.proposedStatus,
        citation,
      },
    };
  });
}

export function correctFinding(
  session: ReviewSession,
  findingId: string,
  correction: { status: CheckStatus; evidenceCitation: Citation | null },
): ReviewSession {
  return updateFinding(session, findingId, (finding) => {
    const next: Finding = {
      ...finding,
      evidenceCitation: correction.evidenceCitation,
    };
    const citation = citationFor({
      ...next,
      proposedStatus: correction.status,
    });
    assertCanStore(correction.status, correction.evidenceCitation);
    return {
      ...next,
      proposedStatus: correction.status,
      review: {
        kind: "corrected",
        status: correction.status,
        citation,
      },
    };
  });
}

export function exportRows(session: ReviewSession): ExportRow[] {
  if (session.findings.some((finding) => finding.review.kind === "pending")) {
    throw new Error("Export je dostupný až po revizi všech řádků.");
  }

  return session.findings.map((finding) => {
    if (finding.review.kind === "pending") {
      throw new Error("Export je dostupný až po revizi všech řádků.");
    }
    return {
      condition: finding.conditionText,
      status: finding.review.status,
      documentName: finding.review.citation.documentName,
      page: finding.review.citation.page,
      paragraph: finding.review.citation.paragraph,
      sentence: finding.review.citation.sentence,
    };
  });
}

export function reviewedCount(session: ReviewSession): number {
  return session.findings.filter((finding) => finding.review.kind !== "pending")
    .length;
}

function citationFor(finding: {
  proposedStatus: CheckStatus;
  conditionCitation: Citation;
  evidenceCitation: Citation | null;
}): Citation {
  if (finding.evidenceCitation !== null) {
    return finding.evidenceCitation;
  }
  return finding.conditionCitation;
}

function assertCanStore(status: CheckStatus, citation: Citation | null): void {
  if (status === "splněno" && (citation === null || citation.sentence.trim() === "")) {
    throw new Error("Stav splněno nelze uložit bez citace.");
  }
}

function updateFinding(
  session: ReviewSession,
  findingId: string,
  update: (finding: Finding) => Finding,
): ReviewSession {
  let found = false;
  const findings = session.findings.map((finding) => {
    if (finding.id !== findingId) {
      return finding;
    }
    found = true;
    return update(finding);
  });

  if (!found) {
    throw new Error(`Řádek ${findingId} v relaci není.`);
  }

  return { findings };
}
