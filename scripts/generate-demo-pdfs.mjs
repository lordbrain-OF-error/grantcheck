import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(root, "..", "public", "demo");
const fontPath = "/System/Library/Fonts/Supplemental/Arial Unicode.ttf";

const documents = [
  {
    fileName: "grant-vyzva.pdf",
    title: "Výzva Místní knihovna 2027",
    paragraphs: [
      "Tato výzva stanoví podmínky pro žádosti o podporu komunitních knihoven.",
      "Žadatel musí být registrovaná nezisková organizace.",
      "Projekt musí zahrnovat veřejné čtení pro děti.",
      "Žadatel musí doložit rozpočet s položkou na překlady odborných textů.",
      "Projekt může začít v průběhu kalendářního roku 2027 po podpisu smlouvy.",
    ],
  },
  {
    fileName: "grant-zadost.pdf",
    title: "Žádost o grant Místní knihovna 2027",
    paragraphs: [
      "Žádost podává spolek Knihovna U Lípy se sídlem v modelovém městě.",
      "Žadatel je registrovaná nezisková organizace Knihovna U Lípy.",
      "Projekt zahrnuje veřejné čtení, kroužek je ale určen dospělým.",
      "Harmonogram zmiňuje průběh roku bez pevného data.",
    ],
  },
  {
    fileName: "pojistne-podminky.pdf",
    title: "Pojistné podmínky Domácnost 2027",
    paragraphs: [
      "Tyto podmínky popisují postup při hlášení škody na vybavení bytu.",
      "Pojistník musí nahlásit škodu do 15 dnů od události.",
      "Hlášení musí obsahovat fotografie poškozeného majetku.",
      "Pojistník musí doložit doklad o pořízení odcizené věci.",
      "Škoda může vzniknout i při krátkodobé nepřítomnosti.",
    ],
  },
  {
    fileName: "hlaseni-skody.pdf",
    title: "Hlášení škody Domácnost 2027",
    paragraphs: [
      "Hlášení podává pojistník ke smlouvě Domácnost 2027.",
      "Pojistník nahlásil škodu do 15 dnů od události.",
      "K hlášení jsou přiloženy fotografie poškozené kuchyně.",
      "Událost nastala při krátkodobé nepřítomnosti v bytě.",
    ],
  },
];

await mkdir(outDir, { recursive: true });
const fontBytes = await readFile(fontPath);

for (const document of documents) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(fontBytes);
  const page = pdf.addPage([595, 842]);
  const margin = 56;
  let y = 780;

  page.drawText(document.title, {
    x: margin,
    y,
    size: 16,
    font,
    color: rgb(0.12, 0.16, 0.22),
  });
  y -= 36;

  document.paragraphs.forEach((paragraph, index) => {
    const label = `${index + 1}. ${paragraph}`;
    const lines = wrap(label, 78);
    for (const line of lines) {
      page.drawText(line, {
        x: margin,
        y,
        size: 12,
        font,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= 18;
    }
    y -= 10;
  });

  const bytes = await pdf.save();
  await writeFile(path.join(outDir, document.fileName), bytes);
  console.log(`wrote ${document.fileName}`);
}

function wrap(text, width) {
  const words = text.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current.length === 0 ? word : `${current} ${word}`;
    if (next.length > width) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current.length > 0) {
    lines.push(current);
  }
  return lines;
}
