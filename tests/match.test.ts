import { describe, expect, it } from "vitest";
import { evaluatePair } from "../src/domain/evaluate.ts";
import type { SourceDocument } from "../src/domain/types.ts";

const grantRules: SourceDocument = {
  name: "vyzva-knihovna.pdf",
  role: "rules",
  pages: [
    {
      page: 1,
      text: [
        "Výzva Místní knihovna 2027.",
        "Žadatel musí být registrovaná nezisková organizace.",
        "Projekt musí zahrnovat veřejné čtení pro děti.",
        "Žadatel musí doložit rozpočet s položkou na překlady odborných textů.",
        "Projekt může začít v průběhu kalendářního roku 2027 po podpisu smlouvy.",
      ].join(" "),
    },
  ],
};

const grantApplication: SourceDocument = {
  name: "zadost-knihovna.pdf",
  role: "submission",
  pages: [
    {
      page: 1,
      text: [
        "Žádost o grant Místní knihovna 2027.",
        "Žadatel je registrovaná nezisková organizace Knihovna U Lípy.",
        "Projekt zahrnuje veřejné čtení, kroužek je ale určen dospělým.",
        "Harmonogram zmiňuje průběh roku bez pevného data.",
      ].join(" "),
    },
  ],
};

const insuranceRules: SourceDocument = {
  name: "pojistne-podminky.pdf",
  role: "rules",
  pages: [
    {
      page: 1,
      text: [
        "Pojistné podmínky Domácnost 2027.",
        "Pojistník musí nahlásit škodu do 15 dnů od události.",
        "Hlášení musí obsahovat fotografie poškozeného majetku.",
        "Pojistník musí doložit doklad o pořízení odcizené věci.",
        "Škoda může vzniknout i při krátkodobé nepřítomnosti.",
      ].join(" "),
    },
  ],
};

const insuranceClaim: SourceDocument = {
  name: "hlaseni-skody.pdf",
  role: "submission",
  pages: [
    {
      page: 1,
      text: [
        "Hlášení škody k pojistce Domácnost 2027.",
        "Pojistník nahlásil škodu do 15 dnů od události.",
        "K hlášení jsou přiloženy fotografie poškozené kuchyně.",
        "Událost nastala při krátkodobé nepřítomnosti v bytě.",
      ].join(" "),
    },
  ],
};

describe("evaluatePair", () => {
  it("extracts grant conditions and returns all four statuses with citations", () => {
    const findings = evaluatePair(grantRules, grantApplication);
    const statuses = new Set(findings.map((finding) => finding.proposedStatus));

    expect(findings.length).toBeGreaterThanOrEqual(4);
    expect(statuses.has("splněno")).toBe(true);
    expect(statuses.has("částečně")).toBe(true);
    expect(statuses.has("chybí")).toBe(true);
    expect(statuses.has("nejasné")).toBe(true);

    for (const finding of findings) {
      expect(finding.conditionCitation.sentence.length).toBeGreaterThan(0);
      expect(finding.conditionCitation.page).toBeGreaterThan(0);
      if (finding.proposedStatus === "splněno") {
        expect(finding.evidenceCitation).not.toBeNull();
        expect(finding.evidenceCitation?.sentence.length).toBeGreaterThan(0);
      }
    }
  });

  it("runs the same evaluator on an insurance pair", () => {
    const findings = evaluatePair(insuranceRules, insuranceClaim);
    expect(findings.length).toBeGreaterThanOrEqual(3);
    expect(findings.some((finding) => finding.proposedStatus === "splněno")).toBe(
      true,
    );
    expect(findings.some((finding) => finding.proposedStatus === "chybí")).toBe(
      true,
    );
    for (const finding of findings) {
      expect(finding.conditionCitation.documentName).toBe("pojistne-podminky.pdf");
    }
  });
});
