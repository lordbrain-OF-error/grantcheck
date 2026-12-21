import { describe, expect, it } from "vitest";
import { toCsv } from "../src/domain/export.ts";
import type { ExportRow } from "../src/domain/types.ts";

describe("toCsv", () => {
  it("writes a header and one reviewed row with the citation sentence", () => {
    const rows: ExportRow[] = [
      {
        condition: "Žadatel musí být registrovaná nezisková organizace.",
        status: "splněno",
        documentName: "zadost.pdf",
        page: 1,
        paragraph: 1,
        sentence: "Žadatel je registrovaná nezisková organizace Knihovna U Lípy.",
      },
    ];

    const csv = toCsv(rows);
    expect(csv.split("\n")[0]).toBe(
      "podmínka,stav,dokument,strana,odstavec,věta",
    );
    expect(csv).toContain("splněno");
    expect(csv).toContain("Knihovna U Lípy");
  });
});
