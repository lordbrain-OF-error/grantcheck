import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { evaluatePair } from "../src/domain/evaluate.ts";
import type { SourceDocument } from "../src/domain/types.ts";

async function readPdf(fileName: string, role: SourceDocument["role"]): Promise<SourceDocument> {
  const filePath = path.join(process.cwd(), "public", "demo", fileName);
  const data = new Uint8Array(await readFile(filePath));
  const pdf = await getDocument({ data }).promise;
  const pages = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => {
        if (!("str" in item)) {
          return "";
        }
        return item.hasEOL ? `${item.str}\n` : `${item.str} `;
      })
      .join("")
      .replace(/[^\S\n]+/g, " ")
      .trim();
    pages.push({ page: pageNumber, text });
  }

  return { name: fileName, role, pages };
}

describe("demo PDFs", () => {
  it("extracts the grant pair into all four statuses", async () => {
    const rules = await readPdf("grant-vyzva.pdf", "rules");
    const submission = await readPdf("grant-zadost.pdf", "submission");
    const findings = evaluatePair(rules, submission);
    const statuses = new Set(findings.map((finding) => finding.proposedStatus));

    expect(findings.length).toBeGreaterThanOrEqual(4);
    expect(statuses.has("splněno")).toBe(true);
    expect(statuses.has("částečně")).toBe(true);
    expect(statuses.has("chybí")).toBe(true);
    expect(statuses.has("nejasné")).toBe(true);
  });

  it("extracts the insurance pair with the same evaluator", async () => {
    const rules = await readPdf("pojistne-podminky.pdf", "rules");
    const submission = await readPdf("hlaseni-skody.pdf", "submission");
    const findings = evaluatePair(rules, submission);

    expect(findings.length).toBeGreaterThanOrEqual(3);
    expect(findings.some((finding) => finding.proposedStatus === "splněno")).toBe(
      true,
    );
    expect(findings.some((finding) => finding.conditionCitation.sentence.length > 0)).toBe(
      true,
    );
  });
});
