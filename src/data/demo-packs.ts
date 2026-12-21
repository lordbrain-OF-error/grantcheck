import type { DemoPack } from "../domain/types.ts";

export const DEMO_PACKS: DemoPack[] = [
  {
    id: "grant-library",
    title: "Grantová výzva a žádost",
    summary:
      "Fiktivní výzva Místní knihovna 2027 a žádost spolku Knihovna U Lípy.",
    rulesLabel: "Výzva",
    submissionLabel: "Žádost",
    rulesPath: "/demo/grant-vyzva.pdf",
    submissionPath: "/demo/grant-zadost.pdf",
    rulesFileName: "grant-vyzva.pdf",
    submissionFileName: "grant-zadost.pdf",
  },
  {
    id: "insurance-claim",
    title: "Pojistné podmínky a hlášení škody",
    summary:
      "Fiktivní podmínky Domácnost 2027 a hlášení škody k téže smlouvě.",
    rulesLabel: "Podmínky",
    submissionLabel: "Hlášení",
    rulesPath: "/demo/pojistne-podminky.pdf",
    submissionPath: "/demo/hlaseni-skody.pdf",
    rulesFileName: "pojistne-podminky.pdf",
    submissionFileName: "hlaseni-skody.pdf",
  },
];
