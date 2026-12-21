import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { PageText, SourceDocument } from "../domain/types.ts";

GlobalWorkerOptions.workerSrc = workerSrc;

export async function extractPdf(
  file: File,
  role: SourceDocument["role"],
): Promise<SourceDocument> {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Nahrajte soubor PDF.");
  }

  const data = new Uint8Array(await file.arrayBuffer());
  if (data.byteLength === 0) {
    throw new Error("Soubor je prázdný.");
  }

  const pdf = await getDocument({ data }).promise;
  const pages: PageText[] = [];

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
      .replace(/\n{2,}/g, "\n")
      .trim();
    pages.push({ page: pageNumber, text });
  }

  const combined = pages.map((page) => page.text).join(" ").trim();
  if (combined.length === 0) {
    throw new Error("Z PDF se nepodařilo přečíst žádný text.");
  }

  return {
    name: file.name,
    role,
    pages,
  };
}

export async function loadDemoPdf(
  path: string,
  fileName: string,
  role: SourceDocument["role"],
): Promise<SourceDocument> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Demo soubor ${fileName} se nepodařilo načíst.`);
  }
  const blob = await response.blob();
  const file = new File([blob], fileName, { type: "application/pdf" });
  return extractPdf(file, role);
}
