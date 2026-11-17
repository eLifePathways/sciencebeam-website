import { required } from "./dom";
import type { Result } from "./result";

type View = "html" | "tags" | "jats";

export interface ResultView {
  show(
    result: Result,
    archive: Blob,
    filename: string,
    exampleKey?: string,
  ): void;
  clear(): void;
}

export function setUpResultView(root: HTMLElement): ResultView {
  const tabs = Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'));
  const reading = required<HTMLElement>(root, "[data-demo-reading]");
  const xml = required<HTMLElement>(root, "[data-demo-xml]");
  const xmlPanel = xml.closest<HTMLElement>('[role="tabpanel"]')!;
  const download = required<HTMLAnchorElement>(root, "[data-demo-download]");
  const credits = Array.from(
    root.querySelectorAll<HTMLElement>("[data-example-credit]"),
  );

  let shown: { result: Result; archiveUrl: string } | null = null;

  function select(tab: HTMLElement) {
    const view = tab.dataset.view as View;
    for (const other of tabs) {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      other.tabIndex = selected ? 0 : -1;
    }
    reading.hidden = view === "jats";
    xmlPanel.hidden = view !== "jats";
    reading.classList.toggle("jats-labelled", view === "tags");
    // HTML and Tags are the same article, labelled or not
    if (view !== "jats") {
      reading.setAttribute("aria-labelledby", tab.id);
    }
  }

  function selectByKey(event: KeyboardEvent) {
    const index = tabs.indexOf(event.target as HTMLElement);
    const nextIndex = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (nextIndex === undefined) {
      return;
    }
    event.preventDefault();
    const next = tabs[(nextIndex + tabs.length) % tabs.length];
    select(next);
    next.focus();
  }

  for (const tab of tabs) {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", selectByKey);
  }

  function clear() {
    root.hidden = true;
    if (shown) {
      shown.result.release();
      URL.revokeObjectURL(shown.archiveUrl);
      shown = null;
    }
    reading.replaceChildren();
    xml.textContent = "";
  }

  return {
    show(result, archive, filename, exampleKey) {
      clear();
      for (const credit of credits) {
        credit.hidden = credit.dataset.exampleCredit !== exampleKey;
      }
      shown = { result, archiveUrl: URL.createObjectURL(archive) };
      reading.replaceChildren(result.article);
      xml.textContent = result.xml;
      download.href = shown.archiveUrl;
      download.download = filename;
      root.hidden = false;
    },
    clear,
  };
}
