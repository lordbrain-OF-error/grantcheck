import { strToU8, zipSync } from "fflate";
import type { ExportRow } from "./types.ts";

const HEADER = [
  "podmínka",
  "stav",
  "dokument",
  "strana",
  "odstavec",
  "věta",
] as const;

export function toCsv(rows: ExportRow[]): string {
  const lines = [
    HEADER.join(","),
    ...rows.map((row) =>
      [
        csvCell(row.condition),
        csvCell(row.status),
        csvCell(row.documentName),
        String(row.page),
        String(row.paragraph),
        csvCell(row.sentence),
      ].join(","),
    ),
  ];
  return `${lines.join("\n")}\n`;
}

export function toXlsx(rows: ExportRow[]): Uint8Array {
  const sheetRows = [
    HEADER.map((cell) => cell),
    ...rows.map((row) => [
      row.condition,
      row.status,
      row.documentName,
      String(row.page),
      String(row.paragraph),
      row.sentence,
    ]),
  ];

  const sheetData = sheetRows
    .map((cells, rowIndex) => {
      const xmlCells = cells
        .map((cell, columnIndex) => {
          const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
          const isNumber = rowIndex > 0 && (columnIndex === 3 || columnIndex === 4);
          if (isNumber) {
            return `<c r="${ref}"><v>${xml(cell)}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${xml(cell)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowIndex + 1}">${xmlCells}</row>`;
    })
    .join("");

  const files = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="GrantCheck" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`,
    "xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetData}</sheetData></worksheet>`,
  };

  const zipped: Record<string, Uint8Array> = {};
  for (const [name, content] of Object.entries(files)) {
    zipped[name] = strToU8(content);
  }
  return zipSync(zipped);
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

function columnName(index: number): string {
  return String.fromCharCode(65 + index);
}

function xml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
