export const CHECK_STATUSES = [
  "splněno",
  "částečně",
  "chybí",
  "nejasné",
] as const;

export type CheckStatus = (typeof CHECK_STATUSES)[number];

export type DocumentRole = "rules" | "submission";

export type PageText = {
  page: number;
  text: string;
};

export type SourceDocument = {
  name: string;
  role: DocumentRole;
  pages: PageText[];
};

export type Citation = {
  documentName: string;
  documentRole: DocumentRole;
  page: number;
  paragraph: number;
  sentence: string;
};

export type FindingDraft = {
  id: string;
  conditionText: string;
  conditionCitation: Citation;
  proposedStatus: CheckStatus;
  evidenceCitation: Citation | null;
};

export type ReviewState =
  | { kind: "pending" }
  | { kind: "confirmed"; status: CheckStatus; citation: Citation }
  | { kind: "corrected"; status: CheckStatus; citation: Citation };

export type Finding = FindingDraft & {
  review: ReviewState;
};

export type ReviewSession = {
  findings: Finding[];
};

export type ExportRow = {
  condition: string;
  status: CheckStatus;
  documentName: string;
  page: number;
  paragraph: number;
  sentence: string;
};

export type DemoPack = {
  id: string;
  title: string;
  summary: string;
  rulesLabel: string;
  submissionLabel: string;
  rulesPath: string;
  submissionPath: string;
  rulesFileName: string;
  submissionFileName: string;
};

export function isCheckStatus(value: string): value is CheckStatus {
  return (CHECK_STATUSES as readonly string[]).includes(value);
}
