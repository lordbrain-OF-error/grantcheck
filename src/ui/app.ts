import { DEMO_PACKS } from "../data/demo-packs.ts";
import { evaluatePair } from "../domain/evaluate.ts";
import { toCsv, toXlsx } from "../domain/export.ts";
import {
  confirmFinding,
  correctFinding,
  createReviewSession,
  exportRows,
  reviewedCount,
} from "../domain/review.ts";
import {
  CHECK_STATUSES,
  isCheckStatus,
  type CheckStatus,
  type Citation,
  type DemoPack,
  type Finding,
  type ReviewSession,
  type SourceDocument,
} from "../domain/types.ts";
import { extractPdf, loadDemoPdf } from "../pdf/extract-pdf.ts";

type AppState =
  | { kind: "empty" }
  | { kind: "loading"; message: string }
  | { kind: "error"; message: string }
  | {
      kind: "review";
      rules: SourceDocument;
      submission: SourceDocument;
      session: ReviewSession;
      selectedId: string | null;
      notice: string | null;
    }
  | {
      kind: "export";
      rules: SourceDocument;
      submission: SourceDocument;
      session: ReviewSession;
    };

export function mountApp(root: HTMLElement): void {
  let state: AppState = { kind: "empty" };
  let rulesFile: File | null = null;
  let submissionFile: File | null = null;

  const render = (): void => {
    root.innerHTML = view(state);
    bind();
  };

  const bind = (): void => {
    root.querySelector("#rules-file")?.addEventListener("change", (event) => {
      rulesFile = fileFrom(event);
    });
    root.querySelector("#submission-file")?.addEventListener("change", (event) => {
      submissionFile = fileFrom(event);
    });
    root.querySelector("#run-upload")?.addEventListener("click", () => {
      void runUpload();
    });
    root.querySelectorAll<HTMLButtonElement>("[data-demo]").forEach((button) => {
      button.addEventListener("click", () => {
        const pack = DEMO_PACKS.find((item) => item.id === button.dataset.demo);
        if (pack) {
          void runDemo(pack);
        }
      });
    });
    root.querySelector("#reset")?.addEventListener("click", () => {
      state = { kind: "empty" };
      rulesFile = null;
      submissionFile = null;
      render();
    });
    root.querySelectorAll<HTMLButtonElement>("[data-open]").forEach((button) => {
      button.addEventListener("click", () => {
        if (state.kind !== "review") {
          return;
        }
        state = { ...state, selectedId: button.dataset.open ?? null, notice: null };
        render();
      });
    });
    root.querySelector("#close-detail")?.addEventListener("click", () => {
      if (state.kind !== "review") {
        return;
      }
      state = { ...state, selectedId: null };
      render();
    });
    root.querySelectorAll<HTMLButtonElement>("[data-confirm]").forEach((button) => {
      button.addEventListener("click", () => {
        if (state.kind !== "review" || !button.dataset.confirm) {
          return;
        }
        try {
          state = {
            ...state,
            session: confirmFinding(state.session, button.dataset.confirm),
            notice: null,
          };
        } catch (error) {
          state = { ...state, notice: messageOf(error) };
        }
        render();
      });
    });
    root.querySelectorAll<HTMLButtonElement>("[data-correct]").forEach((button) => {
      button.addEventListener("click", () => {
        if (state.kind !== "review" || !button.dataset.correct) {
          return;
        }
        const select = button.parentElement?.querySelector("select");
        const status = select?.value ?? "";
        if (!isCheckStatus(status)) {
          return;
        }
        const finding = state.session.findings.find(
          (item) => item.id === button.dataset.correct,
        );
        if (!finding) {
          return;
        }
        try {
          state = {
            ...state,
            session: correctFinding(state.session, finding.id, {
              status,
              evidenceCitation: citationForCorrection(finding, status),
            }),
            notice: null,
          };
        } catch (error) {
          state = { ...state, notice: messageOf(error) };
        }
        render();
      });
    });
    root.querySelector("#to-export")?.addEventListener("click", () => {
      if (state.kind !== "review") {
        return;
      }
      try {
        exportRows(state.session);
      } catch (error) {
        state = { ...state, notice: messageOf(error) };
        render();
        return;
      }
      state = {
        kind: "export",
        rules: state.rules,
        submission: state.submission,
        session: state.session,
      };
      render();
    });
    root.querySelector("#download-csv")?.addEventListener("click", () => {
      if (state.kind !== "export") {
        return;
      }
      download("grantcheck.csv", toCsv(exportRows(state.session)), "text/csv");
    });
    root.querySelector("#download-xlsx")?.addEventListener("click", () => {
      if (state.kind !== "export") {
        return;
      }
      download(
        "grantcheck.xlsx",
        toXlsx(exportRows(state.session)),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
    });
  };

  const runUpload = async (): Promise<void> => {
    if (rulesFile === null || submissionFile === null) {
      state = { kind: "error", message: "Nahrajte oba PDF soubory." };
      render();
      return;
    }
    state = { kind: "loading", message: "Čtu nahrané PDF a hledám podmínky." };
    render();
    try {
      const rules = await extractPdf(rulesFile, "rules");
      const submission = await extractPdf(submissionFile, "submission");
      state = reviewState(rules, submission);
    } catch (error) {
      state = { kind: "error", message: messageOf(error) };
    }
    render();
  };

  const runDemo = async (pack: DemoPack): Promise<void> => {
    state = { kind: "loading", message: `Načítám demo ${pack.title}.` };
    render();
    try {
      const rules = await loadDemoPdf(pack.rulesPath, pack.rulesFileName, "rules");
      const submission = await loadDemoPdf(
        pack.submissionPath,
        pack.submissionFileName,
        "submission",
      );
      state = reviewState(rules, submission);
    } catch (error) {
      state = { kind: "error", message: messageOf(error) };
    }
    render();
  };

  render();
}

function reviewState(
  rules: SourceDocument,
  submission: SourceDocument,
): AppState {
  const drafts = evaluatePair(rules, submission);
  if (drafts.length === 0) {
    return {
      kind: "error",
      message: "V dokumentu s podmínkami se nenašla žádná podmínka.",
    };
  }
  return {
    kind: "review",
    rules,
    submission,
    session: createReviewSession(drafts),
    selectedId: drafts[0]?.id ?? null,
    notice: null,
  };
}

function view(state: AppState): string {
  return `
    <div class="shell">
      <header>
        <h1>GrantCheck</h1>
        <p>Nahrajte dokument s podmínkami a dokument s podáním. Aplikace navrhne stav každé podmínky, ukáže citaci a počká na vaše potvrzení.</p>
      </header>
      ${body(state)}
    </div>
  `;
}

function body(state: AppState): string {
  switch (state.kind) {
    case "empty":
      return emptyView();
    case "loading":
      return `<section class="panel"><p>${escapeHtml(state.message)}</p></section>`;
    case "error":
      return `
        <section class="panel">
          <p class="error">${escapeHtml(state.message)}</p>
          <div class="actions"><button id="reset" class="secondary">Zpět na začátek</button></div>
        </section>
      `;
    case "review":
      return reviewView(state);
    case "export":
      return exportView(state);
    default: {
      const exhaustive: never = state;
      return exhaustive;
    }
  }
}

function emptyView(): string {
  return `
    <section class="panel">
      <div class="grid two">
        <label class="file">Dokument s podmínkami
          <input id="rules-file" type="file" accept="application/pdf,.pdf" />
        </label>
        <label class="file">Dokument s podáním
          <input id="submission-file" type="file" accept="application/pdf,.pdf" />
        </label>
      </div>
      <div class="actions">
        <button id="run-upload">Zkontrolovat nahrané PDF</button>
      </div>
    </section>
    <section class="panel">
      <h2>Připravená dema</h2>
      <div class="demo-list">
        ${DEMO_PACKS.map(
          (pack) => `
            <button class="secondary" data-demo="${pack.id}">
              ${escapeHtml(pack.title)}
            </button>
          `,
        ).join("")}
      </div>
      <p class="muted">${DEMO_PACKS.map((pack) => escapeHtml(pack.summary)).join(" ")}</p>
    </section>
  `;
}

function reviewView(state: Extract<AppState, { kind: "review" }>): string {
  const selected = state.session.findings.find((finding) => finding.id === state.selectedId);
  const reviewed = reviewedCount(state.session);
  const total = state.session.findings.length;

  return `
    <section class="panel">
      <p>${escapeHtml(state.rules.name)} × ${escapeHtml(state.submission.name)}</p>
      <p>Revidováno ${reviewed} z ${total}. Export se odemkne po potvrzení nebo opravě každého řádku.</p>
      ${state.notice ? `<p class="error">${escapeHtml(state.notice)}</p>` : ""}
      <div class="toolbar">
        <button id="to-export" ${reviewed === total ? "" : "disabled"}>Přejít k exportu</button>
        <button id="reset" class="secondary">Nová kontrola</button>
      </div>
      ${findingsTable(state.session.findings)}
      ${findingsCards(state.session.findings)}
    </section>
    ${selected ? detailView(selected) : ""}
  `;
}

function findingsTable(findings: Finding[]): string {
  return `
    <table>
      <thead>
        <tr><th>Podmínka</th><th>Návrh</th><th>Revize</th><th></th></tr>
      </thead>
      <tbody>
        ${findings.map((finding) => rowHtml(finding, "table")).join("")}
      </tbody>
    </table>
  `;
}

function findingsCards(findings: Finding[]): string {
  return `<div class="cards">${findings
    .map((finding) => `<article class="card">${rowHtml(finding, "card")}</article>`)
    .join("")}</div>`;
}

function rowHtml(finding: Finding, layout: "table" | "card"): string {
  const reviewLabel =
    finding.review.kind === "pending"
      ? "čeká na revizi"
      : finding.review.kind === "confirmed"
        ? `potvrzeno: ${finding.review.status}`
        : `opraveno: ${finding.review.status}`;

  const controls = `
    <div class="actions">
      <button data-confirm="${finding.id}">Potvrdit</button>
      <select id="correct-${finding.id}">
        ${CHECK_STATUSES.map(
          (status) =>
            `<option value="${status}" ${status === finding.proposedStatus ? "selected" : ""}>${status}</option>`,
        ).join("")}
      </select>
      <button class="secondary" data-correct="${finding.id}">Opravit</button>
      <button class="secondary" data-open="${finding.id}">Citace</button>
    </div>
  `;

  if (layout === "card") {
    return `
      <p>${escapeHtml(finding.conditionText)}</p>
      <p>${statusBadge(finding.proposedStatus)}</p>
      <p class="muted">${escapeHtml(reviewLabel)}</p>
      ${controls}
    `;
  }

  return `
    <tr>
      <td>${escapeHtml(finding.conditionText)}</td>
      <td>${statusBadge(finding.proposedStatus)}</td>
      <td>${escapeHtml(reviewLabel)}</td>
      <td>${controls}</td>
    </tr>
  `;
}

function detailView(finding: Finding): string {
  return `
    <section class="panel">
      <h2>Citace</h2>
      <p>${escapeHtml(finding.conditionText)}</p>
      ${citationBlock("Podmínka", finding.conditionCitation)}
      ${
        finding.evidenceCitation
          ? citationBlock("Podání", finding.evidenceCitation)
          : `<p class="muted">V podání se nenašla použitelná věta.</p>`
      }
      <div class="actions"><button id="close-detail" class="secondary">Zavřít citaci</button></div>
    </section>
  `;
}

function citationBlock(label: string, citation: Citation): string {
  return `
    <div class="citation">
      <p><strong>${escapeHtml(label)}</strong></p>
      <p>Dokument: ${escapeHtml(citation.documentName)}</p>
      <p>Strana ${citation.page}, odstavec ${citation.paragraph}</p>
      <p>${escapeHtml(citation.sentence)}</p>
    </div>
  `;
}

function exportView(state: Extract<AppState, { kind: "export" }>): string {
  const rows = exportRows(state.session);
  return `
    <section class="panel">
      <h2>Export</h2>
      <p>Všechny řádky prošly revizí. Počet: ${rows.length}. Stáhněte CSV nebo XLSX.</p>
      <div class="actions">
        <button id="download-csv">Stáhnout CSV</button>
        <button id="download-xlsx">Stáhnout XLSX</button>
        <button id="reset" class="secondary">Nová kontrola</button>
      </div>
      <table>
        <thead><tr><th>Podmínka</th><th>Stav</th><th>Citace</th></tr></thead>
        <tbody>
          ${rows
            .map(
              (row) => `
                <tr>
                  <td>${escapeHtml(row.condition)}</td>
                  <td>${statusBadge(row.status)}</td>
                  <td>${escapeHtml(row.documentName)}, s. ${row.page}: ${escapeHtml(row.sentence)}</td>
                </tr>
              `,
            )
            .join("")}
        </tbody>
      </table>
    </section>
  `;
}

function statusBadge(status: CheckStatus): string {
  const klass =
    status === "splněno"
      ? "splneno"
      : status === "částečně"
        ? "castecne"
        : status === "chybí"
          ? "chybi"
          : "nejasne";
  return `<span class="status ${klass}">${status}</span>`;
}

function citationForCorrection(finding: Finding, status: CheckStatus): Citation | null {
  if (status === "splněno") {
    return finding.evidenceCitation;
  }
  return finding.evidenceCitation;
}

function fileFrom(event: Event): File | null {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.files === null) {
    return null;
  }
  return input.files[0] ?? null;
}

function download(fileName: string, data: string | Uint8Array, type: string): void {
  const blob = new Blob([data instanceof Uint8Array ? new Uint8Array(data) : data], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Kontrola selhala.";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
