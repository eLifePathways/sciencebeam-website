import { ConvertError, convert } from "./convert";
import {
  ERROR_MESSAGES,
  SECONDS_BEFORE_SLOW_NOTE,
  SLOW_NOTE,
  STATUS_TEXT,
  formatSeconds,
  type DemoErrorKind,
} from "./messages";
import { looksLikePdf } from "./pdf";

type State =
  | { name: "choose" }
  | { name: "uploading" | "converting"; startedAt: number }
  | { name: "error"; kind: DemoErrorKind }
  | { name: "done" };

function required<T extends Element>(root: Element, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`The demo is missing ${selector}`);
  }
  return element;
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

  async function start(file: File) {
    if (!(await looksLikePdf(file))) {
      setState({ name: "error", kind: "not-pdf" });
      return;
    }
    const startedAt = Date.now();
    const thisRequest = new AbortController();
    request = thisRequest;
    setState({ name: "uploading", startedAt });
    try {
      await convert({
        url: convertUrl,
        file,
        signal: thisRequest.signal,
        onUploaded: () => setState({ name: "converting", startedAt }),
      });
      setState({ name: "done" });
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

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) {
      void start(file);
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
