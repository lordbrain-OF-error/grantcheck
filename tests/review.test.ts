import { describe, expect, it } from "vitest";
import {
  confirmFinding,
  correctFinding,
  createReviewSession,
  exportRows,
} from "../src/domain/review.ts";
import type { Citation, FindingDraft } from "../src/domain/types.ts";

const callCitation: Citation = {
  documentName: "vyzva.pdf",
  documentRole: "rules",
  page: 1,
  paragraph: 2,
  sentence: "Žadatel musí být registrovaná nezisková organizace.",
};

const applicationCitation: Citation = {
  documentName: "zadost.pdf",
  documentRole: "submission",
  page: 1,
  paragraph: 1,
  sentence: "Žadatel je registrovaná nezisková organizace Knihovna U Lípy.",
};

function draft(overrides: Partial<FindingDraft> = {}): FindingDraft {
  return {
    id: "c1",
    conditionText: callCitation.sentence,
    conditionCitation: callCitation,
    proposedStatus: "splněno",
    evidenceCitation: applicationCitation,
    ...overrides,
  };
}

describe("review session", () => {
  it("refuses to store splněno when the finding has no citation", () => {
    expect(() =>
      createReviewSession([
        draft({
          proposedStatus: "splněno",
          evidenceCitation: null,
        }),
      ]),
    ).toThrow(/citac/i);
  });

  it("keeps a proposed status unconfirmed until a person confirms it", () => {
    const session = createReviewSession([draft()]);
    expect(session.findings[0]?.review.kind).toBe("pending");
    expect(() => exportRows(session)).toThrow(/reviz/i);
  });

  it("exports only after every finding is confirmed or corrected", () => {
    let session = createReviewSession([
      draft({ id: "c1" }),
      draft({
        id: "c2",
        proposedStatus: "chybí",
        evidenceCitation: null,
      }),
    ]);

    session = confirmFinding(session, "c1");
    expect(() => exportRows(session)).toThrow(/reviz/i);

    session = correctFinding(session, "c2", {
      status: "nejasné",
      evidenceCitation: applicationCitation,
    });

    const rows = exportRows(session);
    expect(rows).toHaveLength(2);
    expect(rows[0]?.status).toBe("splněno");
    expect(rows[1]?.status).toBe("nejasné");
    expect(rows[1]?.sentence).toBe(applicationCitation.sentence);
  });

  it("refuses to confirm splněno after a correction that drops the citation", () => {
    const session = createReviewSession([
      draft({
        proposedStatus: "částečně",
        evidenceCitation: applicationCitation,
      }),
    ]);

    expect(() =>
      correctFinding(session, "c1", {
        status: "splněno",
        evidenceCitation: null,
      }),
    ).toThrow(/citac/i);
  });
});
