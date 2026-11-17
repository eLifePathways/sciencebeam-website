import { ConvertError, convert } from "./convert";
import {
  ERROR_MESSAGES,
  SECONDS_BEFORE_SLOW_NOTE,
  SLOW_NOTE,
  STATUS_TEXT,
  formatSeconds,
  type DemoErrorKind,
} from "./messages";
import { required } from "./dom";
import { looksLikePdf } from "./pdf";
import { readResult } from "./result";
import { setUpResultView } from "./result-view";

type State =
  | { name: "choose" }
  | { name: "loading-example" }
  | { name: "uploading" | "converting"; startedAt: number }
  | { name: "error"; kind: DemoErrorKind }
  | { name: "done" };

function archiveFilename(file: File): string {
  return `${file.name.replace(/\.pdf$/i, "")}.jats.zip`;
}

export function setUpDemo(root: HTMLElement): void {
  const convertUrl = `${root.dataset.parserUrl}/convert?profile=recommended`;
  const choose = required<HTMLElement>(root, "[data-demo-choose]");
  const fileInput = required<HTMLInputElement>(root, 'input[type="file"]');
  const status = required<HTMLElement>(root, "[data-demo-status]");
  const statusLabel = required<HTMLElement>(root, "[data-demo-status-label]");
  const statusDetail = required<HTMLElement>(root, "[data-demo-status-detail]");
  const statusAction = required<HTMLButtonElement>(
    root,
    "[data-demo-status-action]",
  );
  const announcer = required<HTMLElement>(root, "[data-demo-announce]");
  const alertRegion = required<HTMLElement>(root, "[data-demo-alert]");
  const resultView = setUpResultView(
    required<HTMLElement>(root, "[data-demo-result]"),
  );

  let state: State = { name: "choose" };
  let request: AbortController | null = null;
  let ticker: number | undefined;

  // Emptying first makes a repeated message count as a change
  function say(region: HTMLElement, message: string) {
    region.textContent = "";
    window.setTimeout(() => {
      region.textContent = message;
    }, 100);
  }

  function showElapsed() {
    if (state.name !== "uploading" && state.name !== "converting") {
      return;
    }
    const seconds = Math.round((Date.now() - state.startedAt) / 1000);
    const isSlow =
      state.name === "converting" && seconds >= SECONDS_BEFORE_SLOW_NOTE;
    statusDetail.textContent =
      formatSeconds(seconds) + (isSlow ? ` ${SLOW_NOTE}` : "");
  }

  function render() {
    window.clearInterval(ticker);
    choose.hidden = state.name !== "choose";
    status.hidden = state.name === "choose";
    status.classList.toggle("demo-status--error", state.name === "error");
    if (state.name !== "error") {
      alertRegion.textContent = "";
    }
    if (state.name !== "done") {
      resultView.clear();
    }

    if (state.name === "choose") {
      fileInput.value = "";
      fileInput.focus();
      return;
    }

    const text = STATUS_TEXT[state.name];
    statusLabel.textContent = text.label;
    statusAction.textContent = text.action;
    switch (state.name) {
      case "uploading":
      case "converting":
        showElapsed();
        ticker = window.setInterval(showElapsed, 1000);
        say(announcer, STATUS_TEXT[state.name].announce);
        break;
      case "loading-example":
        statusDetail.textContent = "";
        say(announcer, STATUS_TEXT[state.name].announce);
        break;
      case "error":
        statusDetail.textContent = ERROR_MESSAGES[state.kind];
        say(alertRegion, `${text.label} ${statusDetail.textContent}`);
        break;
      case "done":
        statusDetail.textContent = STATUS_TEXT.done.detail;
        say(announcer, `${text.label} ${statusDetail.textContent}`);
        break;
    }
    // Converting follows uploading, whose Cancel already has the focus
    if (state.name !== "converting") {
      statusAction.focus();
    }
  }

  function setState(next: State) {
    state = next;
    render();
  }

  async function showArchive(
    first: State,
    getArchive: (signal: AbortSignal) => Promise<Blob>,
    filename: string,
    exampleKey?: string,
  ) {
    const thisRequest = new AbortController();
    request = thisRequest;
    setState(first);
    try {
      const archive = await getArchive(thisRequest.signal);
      const result = await readResult(archive);
      if (thisRequest.signal.aborted) {
        result.release();
        return;
      }
      setState({ name: "done" });
      resultView.show(result, archive, filename, exampleKey);
    } catch (error) {
      if (thisRequest.signal.aborted) {
        return;
      }
      const kind = error instanceof ConvertError ? error.kind : "unknown";
      setState({ name: "error", kind });
    } finally {
      if (request === thisRequest) {
        request = null;
      }
    }
  }

  async function convertFile(file: File) {
    if (!(await looksLikePdf(file))) {
      setState({ name: "error", kind: "not-pdf" });
      return;
    }
    const startedAt = Date.now();
    await showArchive(
      { name: "uploading", startedAt },
      (signal) =>
        convert({
          url: convertUrl,
          file,
          signal,
          onUploaded: () => setState({ name: "converting", startedAt }),
        }),
      archiveFilename(file),
    );
  }

  async function showExample(button: HTMLElement) {
    const { example: key, exampleUrl } = button.dataset;
    if (!key || !exampleUrl) {
      return;
    }
    await showArchive(
      { name: "loading-example" },
      async (signal) => {
        const response = await fetch(exampleUrl, { signal });
        if (!response.ok) {
          throw new Error(`The example answered ${response.status}`);
        }
        return response.blob();
      },
      `${key}.jats.zip`,
      key,
    );
  }

  for (const button of root.querySelectorAll<HTMLElement>("[data-example]")) {
    button.addEventListener("click", () => void showExample(button));
  }

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) {
      void convertFile(file);
    }
  });

  statusAction.addEventListener("click", () => {
    if (request) {
      request.abort();
      say(announcer, "Cancelled");
    }
    setState({ name: "choose" });
  });
}
